import express from "express";
import { Project } from "../models/Project.js";
import { User } from "../models/User.js";
import { authenticate, requireRoles } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = express.Router();

router.get(
  "/",
  authenticate,
  requireRoles("admin"),
  asyncHandler(async (_req, res) => {
    const users = await User.find().sort({ name: 1 }).select("name email role createdAt");
    res.json({ users });
  })
);

router.get(
  "/team",
  authenticate,
  asyncHandler(async (req, res) => {
    if (req.user.role === "admin") {
      const users = await User.find().sort({ name: 1 }).select("name email role createdAt");
      res.json({ users });
      return;
    }

    const projects = await Project.find({ members: req.user._id }).select("owner members");
    const userIds = new Set([req.user._id.toString()]);

    projects.forEach((project) => {
      userIds.add(project.owner.toString());
      project.members.forEach((memberId) => userIds.add(memberId.toString()));
    });

    const users = await User.find({ _id: { $in: [...userIds] } })
      .sort({ name: 1 })
      .select("name email role createdAt");

    res.json({ users });
  })
);

export default router;
