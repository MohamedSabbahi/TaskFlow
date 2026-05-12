/**
 * ─── Dashboard Controller ───────────────────────────────
 * Aggregation pipeline for dashboard statistics.
 */
const mongoose = require('mongoose');
const Project  = require('../models/Project');
const Task     = require('../models/Task');

/**
 * GET /api/dashboard
 * Returns aggregated stats for the current user.
 */
const getDashboard = async (req, res) => {
  try {
    const userId = req.user._id;
    const now    = new Date();

    // 1. Active projects (creator or member, status = actif)
    const activeProjects = await Project.countDocuments({
      status: 'actif',
      $or: [{ creator: userId }, { members: userId }],
    });

    // 2. Tasks assigned to user
    const assignedTasks = await Task.countDocuments({ assignedTo: userId });

    // 3. Completed tasks assigned to user
    const completedTasks = await Task.countDocuments({
      assignedTo: userId,
      status: 'terminé',
    });

    // 4. Overdue tasks (deadline passed + not completed)
    const overdueTasks = await Task.countDocuments({
      assignedTo: userId,
      status: { $ne: 'terminé' },
      deadline: { $lt: now, $ne: null },
    });

    // 5. Ongoing tasks sorted by priority desc then deadline asc
    const priorityOrder = { haute: 3, moyenne: 2, basse: 1 };

    const ongoingTasks = await Task.aggregate([
      {
        $match: {
          assignedTo: userId,
          status: { $ne: 'terminé' },
        },
      },
      {
        $addFields: {
          priorityOrder: {
            $switch: {
              branches: [
                { case: { $eq: ['$priority', 'haute'] }, then: 3 },
                { case: { $eq: ['$priority', 'moyenne'] }, then: 2 },
                { case: { $eq: ['$priority', 'basse'] }, then: 1 },
              ],
              default: 0,
            },
          },
        },
      },
      { $sort: { priorityOrder: -1, deadline: 1 } },
      { $limit: 20 },
      {
        $lookup: {
          from: 'projects',
          localField: 'project',
          foreignField: '_id',
          as: 'projectInfo',
        },
      },
      { $unwind: { path: '$projectInfo', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          title: 1,
          description: 1,
          priority: 1,
          status: 1,
          deadline: 1,
          createdAt: 1,
          'projectInfo.title': 1,
          'projectInfo._id': 1,
        },
      },
    ]);

    // 6. Task distribution by status (for charts)
    const tasksByStatus = await Task.aggregate([
      { $match: { assignedTo: userId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    // 7. Task distribution by priority
    const tasksByPriority = await Task.aggregate([
      { $match: { assignedTo: userId } },
      { $group: { _id: '$priority', count: { $sum: 1 } } },
    ]);

    res.json({
      activeProjects,
      assignedTasks,
      completedTasks,
      overdueTasks,
      ongoingTasks,
      tasksByStatus,
      tasksByPriority,
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

module.exports = { getDashboard };
