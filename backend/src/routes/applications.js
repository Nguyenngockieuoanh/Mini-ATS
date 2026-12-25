const express = require('express');
const path = require('path');
const mongoose = require('mongoose');
const Job = require('../models/Job');
const { Application, STAGES, DEFAULT_ONBOARDING_TASKS } = require('../models/Application');
const { requireAuth, optionalAuth, requireRole } = require('../middleware/auth');
const { UPLOAD_DIR, uploadCv, removeFileQuietly, isPdfSignature } = require('../middleware/upload');
const escapeRegex = require('../utils/escapeRegex');
const { isValidEmail, isDeadlinePassed } = require('../utils/validation');
const { buildCsv } = require('../utils/csv');
const {
  sendApplicationReceivedEmail,
  sendStageChangedEmail,
  sendInterviewScheduledEmail
} = require('../utils/mailer');

const router = express.Router();

const STAGE_LABELS = {
  applied: 'Mới nộp',
  interview: 'Phỏng vấn',
  offer: 'Đề nghị nhận việc',
  hired: 'Đã nhận việc',
  rejected: 'Từ chối'
};

function buildApplicationFilter(query = {}) {
  const { jobId, stage, q } = query;
  const filter = {};

  if (jobId && jobId !== 'all') {
    if (!mongoose.isValidObjectId(jobId)) {
      return null;
    }
    filter.jobId = jobId;
  }

  if (stage && stage !== 'all' && STAGES.includes(stage)) {
    filter.currentStage = stage;
  }

  if (q && String(q).trim()) {
    const regex = new RegExp(escapeRegex(String(q).trim()), 'i');
    filter.$or = [
      { trackingCode: regex },
      { 'candidate.fullName': regex },
      { 'candidate.email': regex },
      { 'candidate.phone': regex }
    ];
  }

  return filter;
}

function formatDateTimeVi(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

async function generateTrackingCode() {
  const year = new Date().getFullYear();
  const prefix = `APP-${year}-`;
  const existing = await Application.find(
    { trackingCode: { $regex: `^${escapeRegex(prefix)}` } },
    { trackingCode: 1 }
  ).lean();

  let maxNum = 0;
  for (const item of existing) {
    const suffix = item.trackingCode.slice(prefix.length);
    const num = Number.parseInt(suffix, 10);
    if (!Number.isNaN(num) && num > maxNum) {
      maxNum = num;
    }
  }

  return `${prefix}${String(maxNum + 1).padStart(4, '0')}`;
}

function safelyRemoveCv(cvUrl) {
  if (!cvUrl || typeof cvUrl !== 'string') return;
  const fileName = path.basename(cvUrl);
  // Keep seed sample PDFs intact so demo records remain viewable
  if (!fileName || fileName.startsWith('cv-sample-')) return;
  const resolved = path.resolve(UPLOAD_DIR, fileName);
  if (resolved.startsWith(path.resolve(UPLOAD_DIR) + path.sep)) {
    removeFileQuietly(resolved);
  }
}

// Public (or logged-in candidate): submit application with CV PDF upload
router.post('/', optionalAuth, uploadCv.single('cv'), async (req, res, next) => {
  try {
    const { jobId, fullName, email, phone, note } = req.body;

    if (!req.file) {
      return res.status(400).json({ message: 'Vui lòng đính kèm file CV định dạng PDF' });
    }

    if (!isPdfSignature(req.file.path)) {
      removeFileQuietly(req.file.path);
      return res.status(400).json({ message: 'File tải lên không phải định dạng PDF hợp lệ' });
    }

    if (!jobId || !mongoose.isValidObjectId(jobId)) {
      removeFileQuietly(req.file.path);
      return res.status(400).json({ message: 'Vị trí tuyển dụng không hợp lệ' });
    }

    const cleanName = String(fullName || '').trim();
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanPhone = String(phone || '').trim();
    const cleanNote = String(note || '').trim();

    if (!cleanName || !cleanEmail || !cleanPhone) {
      removeFileQuietly(req.file.path);
      return res.status(400).json({ message: 'Vui lòng điền đầy đủ họ tên, email và số điện thoại' });
    }

    if (!isValidEmail(cleanEmail)) {
      removeFileQuietly(req.file.path);
      return res.status(400).json({ message: 'Địa chỉ email không hợp lệ' });
    }

    const job = await Job.findById(jobId);
    if (!job) {
      removeFileQuietly(req.file.path);
      return res.status(404).json({ message: 'Không tìm thấy tin tuyển dụng' });
    }
    if (job.status !== 'open') {
      removeFileQuietly(req.file.path);
      return res.status(400).json({ message: 'Tin tuyển dụng này đã đóng, không thể nộp hồ sơ' });
    }
    if (isDeadlinePassed(job.deadline)) {
      removeFileQuietly(req.file.path);
      return res.status(400).json({ message: 'Tin tuyển dụng này đã hết hạn nộp hồ sơ' });
    }

    // Prevent duplicate active application for the same job + email
    const duplicate = await Application.findOne({
      jobId: job._id,
      'candidate.email': cleanEmail,
      currentStage: { $ne: 'rejected' }
    }).lean();
    if (duplicate) {
      removeFileQuietly(req.file.path);
      return res.status(409).json({
        message: `Email này đã nộp hồ sơ cho vị trí "${job.title}" (mã tra cứu: ${duplicate.trackingCode}). Vui lòng kiểm tra trạng thái hồ sơ hiện tại.`
      });
    }

    const cvUrl = `/uploads/${req.file.filename}`;
    let application = null;

    for (let attempt = 0; attempt < 5; attempt += 1) {
      try {
        const trackingCode = await generateTrackingCode();
        application = await Application.create({
          jobId: job._id,
          applicantId: req.user?.id || null,
          trackingCode,
          candidate: {
            fullName: cleanName,
            email: cleanEmail,
            phone: cleanPhone,
            cvUrl,
            note: cleanNote
          },
          currentStage: 'applied',
          stageHistory: [
            {
              stage: 'applied',
              note: 'Ứng viên nộp hồ sơ trực tuyến',
              changedAt: new Date()
            }
          ]
        });
        break;
      } catch (err) {
        if (err.code === 11000 && attempt < 4) {
          continue;
        }
        throw err;
      }
    }

    const emailStatus = await sendApplicationReceivedEmail({
      to: application.candidate.email,
      fullName: application.candidate.fullName,
      jobTitle: job.title,
      trackingCode: application.trackingCode
    });

    return res.status(201).json({
      _id: application._id,
      trackingCode: application.trackingCode,
      currentStage: application.currentStage,
      jobTitle: job.title,
      candidate: {
        fullName: application.candidate.fullName,
        email: application.candidate.email
      },
      emailStatus,
      createdAt: application.createdAt
    });
  } catch (err) {
    removeFileQuietly(req.file?.path);
    return next(err);
  }
});

// Public: track application status by trackingCode + email
router.get('/track', async (req, res, next) => {
  try {
    const code = String(req.query.code || '').trim().toUpperCase();
    const email = String(req.query.email || '').trim().toLowerCase();

    if (!code || !email) {
      return res.status(400).json({ message: 'Vui lòng nhập đầy đủ mã tra cứu và email' });
    }

    const application = await Application.findOne({
      trackingCode: code,
      'candidate.email': email
    })
      .populate('jobId', 'title department location level employmentType salaryRange status')
      .lean();

    if (!application) {
      return res.status(404).json({
        message: 'Không tìm thấy hồ sơ khớp với mã tra cứu và email đã nhập'
      });
    }

    const interview =
      application.interview && (application.interview.scheduledAt || application.interview.locationOrLink)
        ? {
            scheduledAt: application.interview.scheduledAt,
            locationOrLink: application.interview.locationOrLink,
            interviewerName: application.interview.interviewerName
          }
        : null;

    return res.json({
      trackingCode: application.trackingCode,
      currentStage: application.currentStage,
      job: application.jobId || null,
      candidate: {
        fullName: application.candidate.fullName,
        email: application.candidate.email,
        phone: application.candidate.phone
      },
      interview,
      onboardingTasks: application.currentStage === 'hired' ? application.onboardingTasks : [],
      stageHistory: application.stageHistory,
      createdAt: application.createdAt,
      updatedAt: application.updatedAt
    });
  } catch (err) {
    return next(err);
  }
});

// Authenticated candidate: list own applications (linked by applicantId or email)
router.get('/mine', requireAuth, async (req, res, next) => {
  try {
    const email = String(req.user.email || '').trim().toLowerCase();
    const applications = await Application.find({
      $or: [{ applicantId: req.user.id }, { 'candidate.email': email }]
    })
      .populate('jobId', 'title department location level employmentType salaryRange status')
      .sort({ createdAt: -1 })
      .lean();

    const sanitized = applications.map((app) => ({
      _id: app._id,
      trackingCode: app.trackingCode,
      currentStage: app.currentStage,
      job: app.jobId || null,
      candidate: {
        fullName: app.candidate.fullName,
        email: app.candidate.email,
        phone: app.candidate.phone,
        cvUrl: app.candidate.cvUrl
      },
      interview:
        app.interview && (app.interview.scheduledAt || app.interview.locationOrLink)
          ? {
              scheduledAt: app.interview.scheduledAt,
              locationOrLink: app.interview.locationOrLink,
              interviewerName: app.interview.interviewerName
            }
          : null,
      onboardingTasks: app.currentStage === 'hired' ? app.onboardingTasks : [],
      createdAt: app.createdAt,
      updatedAt: app.updatedAt
    }));

    return res.json(sanitized);
  } catch (err) {
    return next(err);
  }
});

// HR: get stage count badges for current job/keyword filter
router.get('/stats', requireAuth, requireRole('hr'), async (req, res, next) => {
  try {
    const filter = buildApplicationFilter({ jobId: req.query.jobId, q: req.query.q });
    const emptyCounts = STAGES.reduce((acc, s) => ({ ...acc, [s]: 0 }), { all: 0 });
    if (filter === null) {
      return res.json(emptyCounts);
    }

    const matchStage = { ...filter };
    if (matchStage.jobId) {
      matchStage.jobId = new mongoose.Types.ObjectId(matchStage.jobId);
    }

    const agg = await Application.aggregate([
      { $match: matchStage },
      { $group: { _id: '$currentStage', count: { $sum: 1 } } }
    ]);

    let total = 0;
    for (const item of agg) {
      if (Object.prototype.hasOwnProperty.call(emptyCounts, item._id)) {
        emptyCounts[item._id] = item.count;
      }
      total += item.count;
    }
    emptyCounts.all = total;

    return res.json(emptyCounts);
  } catch (err) {
    return next(err);
  }
});

// HR: export filtered applications as UTF-8 BOM CSV
router.get('/export', requireAuth, requireRole('hr'), async (req, res, next) => {
  try {
    const filter = buildApplicationFilter(req.query);
    const applications =
      filter === null
        ? []
        : await Application.find(filter)
            .populate('jobId', 'title department')
            .sort({ createdAt: -1 })
            .lean();

    const headers = [
      'Mã tra cứu',
      'Họ và tên',
      'Email',
      'Số điện thoại',
      'Vị trí ứng tuyển',
      'Phòng ban',
      'Vòng hiện tại',
      'Lịch phỏng vấn',
      'Người phỏng vấn',
      'Điểm đánh giá',
      'Nhận xét nội bộ',
      'Onboarding hoàn thành',
      'Ngày nộp'
    ];

    const rows = applications.map((app) => {
      const tasks = app.onboardingTasks || [];
      const done = tasks.filter((t) => t.isDone).length;
      return [
        app.trackingCode,
        app.candidate?.fullName || '',
        app.candidate?.email || '',
        app.candidate?.phone || '',
        app.jobId?.title || 'Tin đã xóa',
        app.jobId?.department || '',
        STAGE_LABELS[app.currentStage] || app.currentStage,
        formatDateTimeVi(app.interview?.scheduledAt),
        app.interview?.interviewerName || '',
        app.interview?.score ?? '',
        app.interview?.feedback || '',
        tasks.length > 0 ? `${done}/${tasks.length}` : '',
        formatDateTimeVi(app.createdAt)
      ];
    });

    const csvContent = buildCsv(headers, rows);
    const stamp = new Date().toISOString().slice(0, 10);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="mini-ats-applications-${stamp}.csv"`);
    return res.send(csvContent);
  } catch (err) {
    return next(err);
  }
});

// HR: list applications with filters
router.get('/', requireAuth, requireRole('hr'), async (req, res, next) => {
  try {
    const filter = buildApplicationFilter(req.query);
    if (filter === null) {
      return res.json([]);
    }

    const applications = await Application.find(filter)
      .populate('jobId', 'title department location level status')
      .sort({ createdAt: -1 });

    return res.json(applications);
  } catch (err) {
    return next(err);
  }
});

// HR: get application detail
router.get('/:id', requireAuth, requireRole('hr'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Không tìm thấy hồ sơ ứng tuyển' });
    }

    const application = await Application.findById(req.params.id).populate(
      'jobId',
      'title department location level employmentType salaryRange status'
    );

    if (!application) {
      return res.status(404).json({ message: 'Không tìm thấy hồ sơ ứng tuyển' });
    }

    return res.json(application);
  } catch (err) {
    return next(err);
  }
});

// HR: update recruitment stage & auto-init onboarding checklist when hired
router.patch('/:id/stage', requireAuth, requireRole('hr'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Không tìm thấy hồ sơ ứng tuyển' });
    }

    const { stage, note, notifyCandidate = true } = req.body;
    if (!STAGES.includes(stage)) {
      return res.status(400).json({ message: 'Trạng thái hồ sơ không hợp lệ' });
    }

    const application = await Application.findById(req.params.id);
    if (!application) {
      return res.status(404).json({ message: 'Không tìm thấy hồ sơ ứng tuyển' });
    }

    const historyNote = String(note || '').trim() || `Chuyển sang vòng: ${STAGE_LABELS[stage]}`;
    application.currentStage = stage;
    application.stageHistory.push({
      stage,
      note: historyNote,
      changedAt: new Date()
    });

    if (stage === 'hired' && application.onboardingTasks.length === 0) {
      application.onboardingTasks = DEFAULT_ONBOARDING_TASKS.map((task) => ({
        title: task.title,
        isDone: false
      }));
    }

    await application.save();
    await application.populate('jobId', 'title department location level employmentType salaryRange status');

    let emailStatus = 'skipped';
    if (notifyCandidate !== false) {
      emailStatus = await sendStageChangedEmail({
        to: application.candidate.email,
        fullName: application.candidate.fullName,
        jobTitle: application.jobId?.title || 'Vị trí tuyển dụng',
        trackingCode: application.trackingCode,
        stageLabel: STAGE_LABELS[stage],
        note: String(note || '').trim()
      });
    }

    return res.json({ ...application.toObject(), emailStatus });
  } catch (err) {
    return next(err);
  }
});

// HR: save interview schedule, score & feedback
router.patch('/:id/interview', requireAuth, requireRole('hr'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Không tìm thấy hồ sơ ứng tuyển' });
    }

    const {
      scheduledAt,
      locationOrLink,
      interviewerName,
      score,
      feedback,
      notifyCandidate = true
    } = req.body;

    const application = await Application.findById(req.params.id);
    if (!application) {
      return res.status(404).json({ message: 'Không tìm thấy hồ sơ ứng tuyển' });
    }

    let parsedScore = null;
    if (score !== undefined && score !== null && score !== '') {
      parsedScore = Number(score);
      if (Number.isNaN(parsedScore) || parsedScore < 0 || parsedScore > 10) {
        return res.status(400).json({ message: 'Điểm đánh giá phải nằm trong khoảng từ 0 đến 10' });
      }
    }

    let parsedDate = null;
    if (scheduledAt) {
      const date = new Date(scheduledAt);
      if (Number.isNaN(date.getTime())) {
        return res.status(400).json({ message: 'Thời gian phỏng vấn không hợp lệ' });
      }
      parsedDate = date;
    }

    application.interview = {
      scheduledAt: parsedDate,
      locationOrLink: String(locationOrLink || '').trim(),
      interviewerName: String(interviewerName || '').trim(),
      score: parsedScore,
      feedback: String(feedback || '').trim()
    };

    await application.save();
    await application.populate('jobId', 'title department location level employmentType salaryRange status');

    let emailStatus = 'skipped';
    if (notifyCandidate !== false && parsedDate) {
      emailStatus = await sendInterviewScheduledEmail({
        to: application.candidate.email,
        fullName: application.candidate.fullName,
        jobTitle: application.jobId?.title || 'Vị trí tuyển dụng',
        trackingCode: application.trackingCode,
        scheduledAt: parsedDate,
        locationOrLink: application.interview.locationOrLink,
        interviewerName: application.interview.interviewerName
      });
    }

    return res.json({ ...application.toObject(), emailStatus });
  } catch (err) {
    return next(err);
  }
});

// HR: add custom onboarding task
router.post('/:id/onboarding', requireAuth, requireRole('hr'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Không tìm thấy hồ sơ ứng tuyển' });
    }

    const title = String(req.body.title || '').trim();
    if (!title) {
      return res.status(400).json({ message: 'Vui lòng nhập nội dung đầu việc onboarding' });
    }

    const application = await Application.findById(req.params.id);
    if (!application) {
      return res.status(404).json({ message: 'Không tìm thấy hồ sơ ứng tuyển' });
    }

    application.onboardingTasks.push({ title, isDone: false });
    await application.save();
    await application.populate('jobId', 'title department location level employmentType salaryRange status');

    return res.status(201).json(application);
  } catch (err) {
    return next(err);
  }
});

// HR: toggle onboarding task completion
router.patch('/:id/onboarding/:taskId', requireAuth, requireRole('hr'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id) || !mongoose.isValidObjectId(req.params.taskId)) {
      return res.status(404).json({ message: 'Không tìm thấy hồ sơ hoặc đầu việc onboarding' });
    }

    const application = await Application.findById(req.params.id);
    if (!application) {
      return res.status(404).json({ message: 'Không tìm thấy hồ sơ ứng tuyển' });
    }

    const task = application.onboardingTasks.id(req.params.taskId);
    if (!task) {
      return res.status(404).json({ message: 'Không tìm thấy đầu việc onboarding' });
    }

    task.isDone = typeof req.body.isDone === 'boolean' ? req.body.isDone : !task.isDone;
    await application.save();
    await application.populate('jobId', 'title department location level employmentType salaryRange status');

    return res.json(application);
  } catch (err) {
    return next(err);
  }
});

// HR: delete onboarding task
router.delete('/:id/onboarding/:taskId', requireAuth, requireRole('hr'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id) || !mongoose.isValidObjectId(req.params.taskId)) {
      return res.status(404).json({ message: 'Không tìm thấy hồ sơ hoặc đầu việc onboarding' });
    }

    const application = await Application.findById(req.params.id);
    if (!application) {
      return res.status(404).json({ message: 'Không tìm thấy hồ sơ ứng tuyển' });
    }

    const task = application.onboardingTasks.id(req.params.taskId);
    if (!task) {
      return res.status(404).json({ message: 'Không tìm thấy đầu việc onboarding' });
    }

    task.deleteOne();
    await application.save();
    await application.populate('jobId', 'title department location level employmentType salaryRange status');

    return res.json(application);
  } catch (err) {
    return next(err);
  }
});

// HR: delete application (and non-sample CV file)
router.delete('/:id', requireAuth, requireRole('hr'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Không tìm thấy hồ sơ ứng tuyển' });
    }

    const application = await Application.findByIdAndDelete(req.params.id);
    if (!application) {
      return res.status(404).json({ message: 'Không tìm thấy hồ sơ ứng tuyển' });
    }

    safelyRemoveCv(application.candidate?.cvUrl);
    return res.json({ message: 'Đã xóa hồ sơ ứng tuyển' });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
