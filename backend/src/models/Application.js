const mongoose = require('mongoose');

const STAGES = ['applied', 'interview', 'offer', 'hired', 'rejected'];

const DEFAULT_ONBOARDING_TASKS = [
  { title: 'Ký hợp đồng thử việc', isDone: false },
  { title: 'Cấp email công ty & tài khoản nội bộ', isDone: false },
  { title: 'Bàn giao thiết bị làm việc', isDone: false },
  { title: 'Giới thiệu đội ngũ & mentor hướng dẫn', isDone: false }
];

const onboardingTaskSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  isDone: { type: Boolean, default: false }
});

const stageHistorySchema = new mongoose.Schema(
  {
    stage: { type: String, enum: STAGES, required: true },
    note: { type: String, default: '' },
    changedAt: { type: Date, default: Date.now }
  },
  { _id: false }
);

const applicationSchema = new mongoose.Schema(
  {
    jobId: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true },
    applicantId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    trackingCode: { type: String, required: true, unique: true, index: true },
    candidate: {
      fullName: { type: String, required: true, trim: true },
      email: { type: String, required: true, lowercase: true, trim: true },
      phone: { type: String, required: true, trim: true },
      cvUrl: { type: String, required: true },
      note: { type: String, default: '' }
    },
    currentStage: { type: String, enum: STAGES, default: 'applied' },
    interview: {
      scheduledAt: { type: Date, default: null },
      locationOrLink: { type: String, default: '' },
      interviewerName: { type: String, default: '' },
      score: { type: Number, min: 0, max: 10, default: null },
      feedback: { type: String, default: '' }
    },
    onboardingTasks: { type: [onboardingTaskSchema], default: [] },
    stageHistory: { type: [stageHistorySchema], default: [] }
  },
  { timestamps: true }
);

const Application = mongoose.model('Application', applicationSchema);

module.exports = { Application, STAGES, DEFAULT_ONBOARDING_TASKS };
