const jwt = require('jsonwebtoken');
const User = require('../models/User');

function extractToken(req) {
  const authHeader = req.headers.authorization || '';
  return authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
}

async function requireAuth(req, res, next) {
  const token = extractToken(req);

  if (!token) {
    return res.status(401).json({ message: 'Vui lòng đăng nhập để tiếp tục' });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const dbUser = await User.findById(payload.id).select('isActive role email fullName').lean();
    if (!dbUser) {
      return res.status(401).json({ message: 'Tài khoản không tồn tại hoặc đã bị xóa' });
    }
    if (dbUser.isActive === false) {
      return res.status(403).json({ message: 'Tài khoản của bạn đã bị tạm khóa. Vui lòng liên hệ HR.' });
    }

    req.user = {
      id: String(dbUser._id),
      email: dbUser.email,
      fullName: dbUser.fullName,
      role: dbUser.role
    };
    return next();
  } catch (err) {
    return res.status(401).json({ message: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn' });
  }
}

async function optionalAuth(req, _res, next) {
  const token = extractToken(req);
  if (!token) {
    return next();
  }
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const dbUser = await User.findById(payload.id).select('isActive role email fullName').lean();
    if (dbUser && dbUser.isActive !== false) {
      req.user = {
        id: String(dbUser._id),
        email: dbUser.email,
        fullName: dbUser.fullName,
        role: dbUser.role
      };
    } else {
      req.user = undefined;
    }
  } catch {
    req.user = undefined;
  }
  return next();
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Bạn không có quyền truy cập chức năng này' });
    }
    return next();
  };
}

module.exports = requireAuth;
module.exports.requireAuth = requireAuth;
module.exports.optionalAuth = optionalAuth;
module.exports.requireRole = requireRole;
