const express = require('express');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const User = require('../models/User');
const { Application } = require('../models/Application');
const { requireAuth, requireRole } = require('../middleware/auth');
const escapeRegex = require('../utils/escapeRegex');

const router = express.Router();

// All routes require HR role
router.use(requireAuth, requireRole('hr'));

function serializeCandidate(user, extra = {}) {
  return {
    _id: user._id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone || '',
    role: user.role,
    isActive: user.isActive !== false,
    note: user.note || '',
    lastLoginAt: user.lastLoginAt || null,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    ...extra
  };
}

// HR: list all candidate accounts with linked application stats
router.get('/candidates', async (req, res, next) => {
  try {
    const { q, status } = req.query;
    const filter = { role: 'candidate' };

    if (status === 'active') {
      filter.isActive = { $ne: false };
    } else if (status === 'locked') {
      filter.isActive = false;
    }

    if (q && String(q).trim()) {
      const regex = new RegExp(escapeRegex(String(q).trim()), 'i');
      filter.$or = [{ fullName: regex }, { email: regex }, { phone: regex }];
    }

    const [candidates, allCandidatesCount, lockedCount, applications] = await Promise.all([
      User.find(filter).select('-passwordHash').sort({ createdAt: -1 }).lean(),
      User.countDocuments({ role: 'candidate' }),
      User.countDocuments({ role: 'candidate', isActive: false }),
      Application.find()
        .select('applicantId candidate.email currentStage createdAt')
        .sort({ createdAt: -1 })
        .lean()
    ]);

    // Map applications to candidate by applicantId OR matching lowercase email
    const appsByUserId = new Map();
    const appsByEmail = new Map();
    for (const app of applications) {
      if (app.applicantId) {
        const key = String(app.applicantId);
        if (!appsByUserId.has(key)) appsByUserId.set(key, []);
        appsByUserId.get(key).push(app);
      }
      const emailKey = String(app.candidate?.email || '').toLowerCase().trim();
      if (emailKey) {
        if (!appsByEmail.has(emailKey)) appsByEmail.set(emailKey, []);
        appsByEmail.get(emailKey).push(app);
      }
    }

    let withApplications = 0;
    const items = candidates.map((user) => {
      const byId = appsByUserId.get(String(user._id)) || [];
      const byMail = appsByEmail.get(String(user.email || '').toLowerCase().trim()) || [];
      const mergedMap = new Map();
      for (const app of [...byId, ...byMail]) {
        mergedMap.set(String(app._id), app);
      }
      const linked = Array.from(mergedMap.values()).sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
      );

      if (linked.length > 0) withApplications += 1;

      return serializeCandidate(user, {
        applicationCount: linked.length,
        latestStage: linked[0]?.currentStage || null,
        lastApplicationAt: linked[0]?.createdAt || null
      });
    });

    return res.json({
      items,
      stats: {
        total: allCandidatesCount,
        active: allCandidatesCount - lockedCount,
        locked: lockedCount,
        withApplications
      }
    });
  } catch (err) {
    return next(err);
  }
});

// HR: single candidate account detail + linked applications
router.get('/candidates/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Không tìm thấy tài khoản ứng viên' });
    }

    const user = await User.findOne({ _id: req.params.id, role: 'candidate' })
      .select('-passwordHash')
      .lean();
    if (!user) {
      return res.status(404).json({ message: 'Không tìm thấy tài khoản ứng viên' });
    }

    const email = String(user.email || '').toLowerCase().trim();
    const applications = await Application.find({
      $or: [{ applicantId: user._id }, { 'candidate.email': email }]
    })
      .populate('jobId', 'title department level status')
      .sort({ createdAt: -1 })
      .lean();

    return res.json({
      candidate: serializeCandidate(user, { applicationCount: applications.length }),
      applications
    });
  } catch (err) {
    return next(err);
  }
});

// HR: update candidate info / note / active status
router.patch('/candidates/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Không tìm thấy tài khoản ứng viên' });
    }

    const updates = {};
    if (Object.prototype.hasOwnProperty.call(req.body, 'fullName')) {
      const cleanName = String(req.body.fullName || '').trim();
      if (!cleanName) {
        return res.status(400).json({ message: 'Họ và tên không được để trống' });
      }
      updates.fullName = cleanName;
    }
    if (Object.prototype.hasOwnProperty.call(req.body, 'phone')) {
      updates.phone = String(req.body.phone || '').trim();
    }
    if (Object.prototype.hasOwnProperty.call(req.body, 'note')) {
      updates.note = String(req.body.note || '').trim();
    }
    if (Object.prototype.hasOwnProperty.call(req.body, 'isActive')) {
      updates.isActive = Boolean(req.body.isActive);
    }

    const user = await User.findOneAndUpdate(
      { _id: req.params.id, role: 'candidate' },
      updates,
      { new: true, runValidators: true }
    ).select('-passwordHash');

    if (!user) {
      return res.status(404).json({ message: 'Không tìm thấy tài khoản ứng viên' });
    }

    return res.json(serializeCandidate(user));
  } catch (err) {
    return next(err);
  }
});

// HR: lock / unlock candidate account
router.patch('/candidates/:id/status', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Không tìm thấy tài khoản ứng viên' });
    }

    if (typeof req.body.isActive !== 'boolean') {
      return res.status(400).json({ message: 'Trạng thái không hợp lệ' });
    }

    const user = await User.findOneAndUpdate(
      { _id: req.params.id, role: 'candidate' },
      { isActive: req.body.isActive },
      { new: true }
    ).select('-passwordHash');

    if (!user) {
      return res.status(404).json({ message: 'Không tìm thấy tài khoản ứng viên' });
    }

    return res.json(serializeCandidate(user));
  } catch (err) {
    return next(err);
  }
});

// HR: reset candidate password
router.post('/candidates/:id/reset-password', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Không tìm thấy tài khoản ứng viên' });
    }

    const newPassword = String(req.body.newPassword || '');
    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'Mật khẩu mới phải có ít nhất 6 ký tự' });
    }

    const user = await User.findOne({ _id: req.params.id, role: 'candidate' });
    if (!user) {
      return res.status(404).json({ message: 'Không tìm thấy tài khoản ứng viên' });
    }

    user.passwordHash = await bcrypt.hash(newPassword, 10);
    await user.save();

    return res.json({ message: 'Đã đặt lại mật khẩu cho tài khoản ứng viên' });
  } catch (err) {
    return next(err);
  }
});

// HR: delete candidate account (preserve application records by unlinking applicantId)
router.delete('/candidates/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Không tìm thấy tài khoản ứng viên' });
    }

    const user = await User.findOneAndDelete({ _id: req.params.id, role: 'candidate' });
    if (!user) {
      return res.status(404).json({ message: 'Không tìm thấy tài khoản ứng viên' });
    }

    await Application.updateMany(
      { applicantId: user._id },
      { $set: { applicantId: null } }
    );

    return res.json({ message: 'Đã xóa tài khoản ứng viên (các hồ sơ đã nộp vẫn được lưu giữ)' });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
