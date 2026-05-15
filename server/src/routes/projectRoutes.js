import express from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { Project } from "../models/Project.js";
import { Task } from "../models/Task.js";
import { User } from "../models/User.js";
import { authenticate, requireRoles } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = express.Router();

const objectIdSchema = z
  .string()
  .refine((value) => mongoose.Types.ObjectId.isValid(value), "Invalid id");

const createProjectSchema = z
  .object({
    name: z.string().trim().min(2, "Project name must be at least 2 characters").max(120),
    description: z.string().trim().max(1000).optional().default(""),
    memberIds: z.array(objectIdSchema).optional().default([])
  })
  .strict();

const updateProjectSchema = createProjectSchema.partial().strict();

const membersSchema = z
  .object({
    memberIds: z.array(objectIdSchema).default([])
  })
  .strict();

const projectPopulate = [
  { path: "owner", select: "name email role" },
  { path: "members", select: "name email role" }
];

const uniqueIds = (ids) => [...new Set((ids || []).map((id) => id.toString()))];

const ensureUsersExist = async (ids) => {
  const distinctIds = uniqueIds(ids);
  const count = await User.countDocuments({ _id: { $in: distinctIds } });

  if (count !== distinctIds.length) {
    throw new AppError("One or more selected users do not exist", 400);
  }

  return distinctIds;
};

const canAccessProject = (project, user) => {
  if (user.role === "admin") {
    return true;
  }

  return project.members.some((member) => member._id?.toString?.() === user._id.toString() || member.toString() === user._id.toString());
};

router.get(
  "/",
  authenticate,
  asyncHandler(async (req, res) => {
    const query = req.user.role === "admin" ? {} : { members: req.user._id };
    const projects = await Project.find(query).sort({ createdAt: -1 }).populate(projectPopulate);

    res.json({ projects });
  })
);

router.post(
  "/",
  authenticate,
  requireRoles("admin"),
  validateBody(createProjectSchema),
  asyncHandler(async (req, res) => {
    const { name, description, memberIds } = req.body;
    const members = await ensureUsersExist(memberIds);

    const project = await Project.create({
      name,
      description,
      owner: req.user._id,
      members
    });

    const populatedProject = await Project.findById(project._id).populate(projectPopulate);
    res.status(201).json({ project: populatedProject });
  })
);

router.get(
  "/:id",
  authenticate,
  asyncHandler(async (req, res) => {
    const project = await Project.findById(req.params.id).populate(projectPopulate);

    if (!project) {
      throw new AppError("Project not found", 404);
    }

    if (!canAccessProject(project, req.user)) {
      throw new AppError("You do not have access to this project", 403);
    }

    res.json({ project });
  })
);

router.patch(
  "/:id",
  authenticate,
  requireRoles("admin"),
  validateBody(updateProjectSchema),
  asyncHandler(async (req, res) => {
    const project = await Project.findById(req.params.id);

    if (!project) {
      throw new AppError("Project not found", 404);
    }

    if (req.body.memberIds) {
      project.members = await ensureUsersExist(req.body.memberIds);
    }

    if (req.body.name !== undefined) {
      project.name = req.body.name;
    }

    if (req.body.description !== undefined) {
      project.description = req.body.description;
    }

    await project.save();
    const populatedProject = await Project.findById(project._id).populate(projectPopulate);

    res.json({ project: populatedProject });
  })
);

router.patch(
  "/:id/members",
  authenticate,
  requireRoles("admin"),
  validateBody(membersSchema),
  asyncHandler(async (req, res) => {
    const project = await Project.findById(req.params.id);

    if (!project) {
      throw new AppError("Project not found", 404);
    }

    project.members = await ensureUsersExist(req.body.memberIds);
    await project.save();

    const populatedProject = await Project.findById(project._id).populate(projectPopulate);
    res.json({ project: populatedProject });
  })
);

router.delete(
  "/:id",
  authenticate,
  requireRoles("admin"),
  asyncHandler(async (req, res) => {
    const project = await Project.findById(req.params.id);

    if (!project) {
      throw new AppError("Project not found", 404);
    }

    await Task.deleteMany({ project: project._id });
    await project.deleteOne();

    res.status(204).send();
  })
);

export default router;
