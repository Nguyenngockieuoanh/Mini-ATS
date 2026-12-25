const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { requireAuth } = require('../middleware/auth');
const { isValidEmail } = require('../utils/validation');

const router = express.Router();

function serializeUser(user) {
  return {
    id: user._id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone || '',
    role: user.role,
    isActive: user.isActive !== false,
    lastLoginAt: user.lastLoginAt || null,
    createdAt: user.createdAt
  };
}

function signToken(user) {
  return jwt.sign(
    { id: user._id, email: user.email, fullName: user.fullName, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
}

// Public: candidate registration (always assigns role='candidate')
router.post('/register', async (req, res, next) => {
  try {
    const fullName = String(req.body.fullName || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const phone = String(req.body.phone || '').trim();
    const password = String(req.body.password || '');

    if (!fullName || !email || !password) {
      return res.status(400).json({ message: 'Vui lòng điền đầy đủ họ tên, email và mật khẩu' });
    }

    if (!isValidEmail(email)) {
      return res.status(400).json({ message: 'Địa chỉ email không hợp lệ' });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: 'Mật khẩu phải có ít nhất 6 ký tự' });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ message: 'Email này đã được đăng ký tài khoản' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      fullName,
      email,
      phone,
      passwordHash,
      role: 'candidate',
      isActive: true,
      lastLoginAt: new Date()
    });

    const token = signToken(user);
    return res.status(201).json({
      token,
      user: serializeUser(user)
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'Email này đã được đăng ký tài khoản' });
    }
    return next(err);
  }
});

// Public: login for both candidate and HR
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ message: 'Vui lòng nhập email và mật khẩu' });
    }

    const user = await User.findOne({ email: String(email).toLowerCase().trim() });
    if (!user) {
      return res.status(401).json({ message: 'Email hoặc mật khẩu không đúng' });
    }

    const matched = await bcrypt.compare(password, user.passwordHash);
    if (!matched) {
      return res.status(401).json({ message: 'Email hoặc mật khẩu không đúng' });
    }

    if (user.isActive === false) {
      return res.status(403).json({
        message: 'Tài khoản của bạn đã bị tạm khóa. Vui lòng liên hệ bộ phận HR.'
      });
    }

    user.lastLoginAt = new Date();
    await user.save();

    const token = signToken(user);
    return res.json({
      token,
      user: serializeUser(user)
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select('-passwordHash');
    if (!user) {
      return res.status(401).json({ message: 'Tài khoản không tồn tại' });
    }
    return res.json({ user: serializeUser(user) });
  } catch (err) {
    return next(err);
  }
});

// Authenticated: update own profile (name & phone only)
router.patch('/profile', requireAuth, async (req, res, next) => {
  try {
    const fullName = String(req.body.fullName || '').trim();
    const phone = String(req.body.phone || '').trim();

    if (!fullName) {
      return res.status(400).json({ message: 'Họ và tên không được để trống' });
    }

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { fullName, phone },
      { new: true, runValidators: true }
    ).select('-passwordHash');

    if (!user) {
      return res.status(404).json({ message: 'Tài khoản không tồn tại' });
    }

    return res.json({
      message: 'Cập nhật thông tin thành công',
      token: signToken(user),
      user: serializeUser(user)
    });
  } catch (err) {
    return next(err);
  }
});

// Authenticated: change password
router.patch('/password', requireAuth, async (req, res, next) => {
  try {
    const currentPassword = String(req.body.currentPassword || '');
    const newPassword = String(req.body.newPassword || '');

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Vui lòng nhập đầy đủ mật khẩu hiện tại và mật khẩu mới' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'Mật khẩu mới phải có ít nhất 6 ký tự' });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({ message: 'Mật khẩu mới phải khác mật khẩu hiện tại' });
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'Tài khoản không tồn tại' });
    }

    const matched = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!matched) {
      return res.status(401).json({ message: 'Mật khẩu hiện tại không đúng' });
    }

    user.passwordHash = await bcrypt.hash(newPassword, 10);
    await user.save();

    return res.json({ message: 'Đổi mật khẩu thành công' });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
