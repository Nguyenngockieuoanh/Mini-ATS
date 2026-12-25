const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, default: '', trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['hr', 'candidate'], default: 'candidate' },
    isActive: { type: Boolean, default: true },
    lastLoginAt: { type: Date, default: null },
    note: { type: String, default: '', trim: true }
  },
  { timestamps: true }
);

userSchema.index({ role: 1, createdAt: -1 });

module.exports = mongoose.model('User', userSchema);
