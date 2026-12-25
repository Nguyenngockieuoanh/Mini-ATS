const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    department: { type: String, required: true, trim: true },
    location: { type: String, default: 'TP. Hồ Chí Minh', trim: true },
    vacancies: { type: Number, min: 1, default: 1 },
    level: {
      type: String,
      enum: ['Intern', 'Fresher', 'Junior', 'Middle', 'Senior'],
      default: 'Junior'
    },
    employmentType: {
      type: String,
      enum: ['Full-time', 'Part-time', 'Intern'],
      default: 'Full-time'
    },
    salaryRange: { type: String, default: 'Thỏa thuận', trim: true },
    description: { type: String, required: true },
    requirements: { type: String, required: true },
    status: { type: String, enum: ['open', 'closed'], default: 'open' },
    deadline: { type: Date },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  },
  { timestamps: true }
);

jobSchema.index({ status: 1, createdAt: -1 });
jobSchema.index({ department: 1 });

module.exports = mongoose.model('Job', jobSchema);
