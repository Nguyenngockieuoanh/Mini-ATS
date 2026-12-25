const express = require('express');
const mongoose = require('mongoose');
const Job = require('../models/Job');
const { Application } = require('../models/Application');
const { requireAuth, requireRole } = require('../middleware/auth');
const escapeRegex = require('../utils/escapeRegex');

const router = express.Router();

const DEFAULT_DEPARTMENTS = [
  'Engineering',
  'Human Resources',
  'Marketing',
  'Sales',
  'Design',
  'Product',
  'Finance',
  'Operations'
];

const ALLOWED_JOB_FIELDS = [
  'title',
  'department',
  'location',
  'vacancies',
  'level',
  'employmentType',
  'salaryRange',
  'description',
  'requirements',
  'status',
  'deadline'
];

function pickJobFields(body) {
  const payload = {};
  for (const field of ALLOWED_JOB_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(body, field)) {
      if (field === 'deadline') {
        payload.deadline = body.deadline || null;
      } else if (field === 'vacancies') {
        const parsed = Number(body.vacancies);
        payload.vacancies = Number.isInteger(parsed) && parsed >= 1 ? parsed : 1;
      } else {
        payload[field] = body[field];
      }
    }
  }
  return payload;
}

// Public: distinct departments list (merged with defaults)
router.get('/departments', async (_req, res, next) => {
  try {
    const dbDepts = await Job.distinct('department');
    const merged = Array.from(
      new Set([...DEFAULT_DEPARTMENTS, ...dbDepts.filter(Boolean)])
    ).sort((a, b) => a.localeCompare(b, 'vi'));
    return res.json(merged);
  } catch (err) {
    return next(err);
  }
});

// Public: list open jobs with optional filters & sorting
router.get('/', async (req, res, next) => {
  try {
    const { q, department, level, employmentType, sort } = req.query;
    const filter = { status: 'open' };

    if (department && department !== 'all') {
      filter.department = String(department).trim();
    }
    if (level && level !== 'all') {
      filter.level = String(level).trim();
    }
    if (employmentType && employmentType !== 'all') {
      filter.employmentType = String(employmentType).trim();
    }
    if (q && String(q).trim()) {
      const regex = new RegExp(escapeRegex(String(q).trim()), 'i');
      filter.$or = [
        { title: regex },
        { description: regex },
        { department: regex },
        { location: regex }
      ];
    }

    let sortOption = { createdAt: -1 };
    if (sort === 'deadline') {
      sortOption = { deadline: 1, createdAt: -1 };
    } else if (sort === 'title') {
      sortOption = { title: 1 };
    }

    const jobs = await Job.find(filter).sort(sortOption);
    return res.json(jobs);
  } catch (err) {
    return next(err);
  }
});

// HR: list all jobs regardless of status, with application counts
router.get('/admin/all', requireAuth, requireRole('hr'), async (req, res, next) => {
  try {
    const { status, department, q } = req.query;
    const filter = {};

    if (status && status !== 'all' && ['open', 'closed'].includes(status)) {
      filter.status = status;
    }
    if (department && department !== 'all') {
      filter.department = String(department).trim();
    }
    if (q && String(q).trim()) {
      const regex = new RegExp(escapeRegex(String(q).trim()), 'i');
      filter.$or = [{ title: regex }, { department: regex }, { location: regex }];
    }

    const [jobs, counts] = await Promise.all([
      Job.find(filter).sort({ createdAt: -1 }).lean(),
      Application.aggregate([
        { $group: { _id: '$jobId', count: { $sum: 1 } } }
      ])
    ]);

    const countMap = new Map(counts.map((item) => [String(item._id), item.count]));
    const result = jobs.map((job) => ({
      ...job,
      applicationCount: countMap.get(String(job._id)) || 0
    }));

    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

// Public: single job detail
router.get('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Không tìm thấy tin tuyển dụng' });
    }
    const job = await Job.findById(req.params.id);
    if (!job) {
      return res.status(404).json({ message: 'Không tìm thấy tin tuyển dụng' });
    }
    return res.json(job);
  } catch (err) {
    return next(err);
  }
});

// HR: create job
router.post('/', requireAuth, requireRole('hr'), async (req, res, next) => {
  try {
    const payload = pickJobFields(req.body);
    if (!payload.title || !payload.department || !payload.description || !payload.requirements) {
      return res.status(400).json({ message: 'Vui lòng điền đầy đủ thông tin bắt buộc' });
    }

    const job = await Job.create({
      ...payload,
      deadline: payload.deadline || undefined,
      createdBy: req.user.id
    });

    return res.status(201).json(job);
  } catch (err) {
    return next(err);
  }
});

// HR: update job
router.patch('/:id', requireAuth, requireRole('hr'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Không tìm thấy tin tuyển dụng' });
    }

    const payload = pickJobFields(req.body);
    const job = await Job.findByIdAndUpdate(req.params.id, payload, {
      new: true,
      runValidators: true
    });
    if (!job) {
      return res.status(404).json({ message: 'Không tìm thấy tin tuyển dụng' });
    }
    return res.json(job);
  } catch (err) {
    return next(err);
  }
});

// HR: delete job
router.delete('/:id', requireAuth, requireRole('hr'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Không tìm thấy tin tuyển dụng' });
    }

    const applicationCount = await Application.countDocuments({ jobId: req.params.id });
    if (applicationCount > 0) {
      return res.status(409).json({
        message: `Không thể xóa tin này vì đã có ${applicationCount} hồ sơ ứng tuyển. Vui lòng đóng tin thay vì xóa.`
      });
    }

    const job = await Job.findByIdAndDelete(req.params.id);
    if (!job) {
      return res.status(404).json({ message: 'Không tìm thấy tin tuyển dụng' });
    }
    return res.json({ message: 'Đã xóa tin tuyển dụng' });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
