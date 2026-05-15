import express from "express";
import { Project } from "../models/Project.js";
import { Task } from "../models/Task.js";
import { User } from "../models/User.js";
import { authenticate } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = express.Router();

router.get(
  "/summary",
  authenticate,
  asyncHandler(async (req, res) => {
    const now = new Date();
    const nextWeek = new Date(now);
    nextWeek.setDate(now.getDate() + 7);

    const taskQuery = req.user.role === "admin" ? {} : { assignedTo: req.user._id };
    const projectQuery = req.user.role === "admin" ? {} : { members: req.user._id };
    const overdueQuery = {
      ...taskQuery,
      dueDate: { $lt: now },
      status: { $ne: "done" }
    };

    const [
      projectCount,
      totalTasks,
      todoTasks,
      inProgressTasks,
      doneTasks,
      overdueTasks,
      totalUsers,
      dueSoonTasks,
      overdueList
    ] = await Promise.all([
      Project.countDocuments(projectQuery),
      Task.countDocuments(taskQuery),
      Task.countDocuments({ ...taskQuery, status: "todo" }),
      Task.countDocuments({ ...taskQuery, status: "in-progress" }),
      Task.countDocuments({ ...taskQuery, status: "done" }),
      Task.countDocuments(overdueQuery),
      req.user.role === "admin" ? User.countDocuments() : User.countDocuments({ role: "member" }),
      Task.find({
        ...taskQuery,
        dueDate: { $gte: now, $lte: nextWeek },
        status: { $ne: "done" }
      })
        .sort({ dueDate: 1 })
        .limit(5)
        .populate("project", "name")
        .populate("assignedTo", "name email"),
      Task.find(overdueQuery)
        .sort({ dueDate: 1 })
        .limit(5)
        .populate("project", "name")
        .populate("assignedTo", "name email")
    ]);

    res.json({
      summary: {
        projectCount,
        totalTasks,
        totalUsers,
        overdueTasks,
        status: {
          todo: todoTasks,
          inProgress: inProgressTasks,
          done: doneTasks
        },
        dueSoonTasks,
        overdueList
      }
    });
  })
);

export default router;
