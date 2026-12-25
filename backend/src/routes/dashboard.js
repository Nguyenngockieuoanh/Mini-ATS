const express = require('express');
const Job = require('../models/Job');
const User = require('../models/User');
const { Application, STAGES } = require('../models/Application');
const { requireAuth, requireRole } = require('../middleware/auth');
const { isEmailConfigured } = require('../utils/mailer');

const router = express.Router();

router.get('/summary', requireAuth, requireRole('hr'), async (_req, res, next) => {
  try {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [
      jobStatusAgg,
      stageAgg,
      appsByJobAgg,
      onboardingAgg,
      recentApplications,
      upcomingInterviews,
      upcomingInterviewsCount,
      totalCandidates
    ] = await Promise.all([
      Job.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Application.aggregate([{ $group: { _id: '$currentStage', count: { $sum: 1 } } }]),
      Application.aggregate([
        { $group: { _id: '$jobId', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 8 },
        {
          $lookup: {
            from: 'jobs',
            localField: '_id',
            foreignField: '_id',
            as: 'job'
          }
        },
        { $unwind: { path: '$job', preserveNullAndEmptyArrays: true } },
        {
          $project: {
            _id: 1,
            count: 1,
            title: { $ifNull: ['$job.title', 'Tin đã xóa'] },
            department: { $ifNull: ['$job.department', '—'] },
            status: { $ifNull: ['$job.status', 'closed'] }
          }
        }
      ]),
      Application.aggregate([
        { $match: { currentStage: 'hired' } },
        { $unwind: { path: '$onboardingTasks', preserveNullAndEmptyArrays: false } },
        {
          $group: {
            _id: null,
            totalTasks: { $sum: 1 },
            doneTasks: {
              $sum: { $cond: ['$onboardingTasks.isDone', 1, 0] }
            }
          }
        }
      ]),
      Application.find()
        .populate('jobId', 'title department')
        .sort({ createdAt: -1 })
        .limit(6)
        .lean(),
      Application.find({
        currentStage: { $nin: ['rejected', 'hired'] },
        'interview.scheduledAt': { $gte: startOfToday }
      })
        .populate('jobId', 'title department')
        .sort({ 'interview.scheduledAt': 1 })
        .limit(5)
        .lean(),
      Application.countDocuments({
        currentStage: { $nin: ['rejected', 'hired'] },
        'interview.scheduledAt': { $gte: startOfToday }
      }),
      User.countDocuments({ role: 'candidate' })
    ]);

    const openJobs = jobStatusAgg.find((i) => i._id === 'open')?.count || 0;
    const closedJobs = jobStatusAgg.find((i) => i._id === 'closed')?.count || 0;

    const stageCounts = STAGES.reduce((acc, stage) => {
      acc[stage] = 0;
      return acc;
    }, {});
    let totalApplications = 0;
    for (const item of stageAgg) {
      if (Object.prototype.hasOwnProperty.call(stageCounts, item._id)) {
        stageCounts[item._id] = item.count;
      }
      totalApplications += item.count;
    }

    const activePipelineCount =
      (stageCounts.applied || 0) + (stageCounts.interview || 0) + (stageCounts.offer || 0);
    const hireRate =
      totalApplications > 0 ? Math.round(((stageCounts.hired || 0) / totalApplications) * 100) : 0;

    const onboardingStats = onboardingAgg[0]
      ? { totalTasks: onboardingAgg[0].totalTasks, doneTasks: onboardingAgg[0].doneTasks }
      : { totalTasks: 0, doneTasks: 0 };

    return res.json({
      totalJobs: openJobs + closedJobs,
      openJobs,
      closedJobs,
      totalApplications,
      totalCandidates,
      activePipelineCount,
      hireRate,
      upcomingInterviewsCount,
      stageCounts,
      applicationsByJob: appsByJobAgg,
      onboardingStats,
      recentApplications,
      upcomingInterviews,
      emailEnabled: isEmailConfigured()
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
