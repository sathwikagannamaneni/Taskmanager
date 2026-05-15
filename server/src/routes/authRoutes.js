import express from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { User } from "../models/User.js";
import { authenticate } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { signToken } from "../utils/tokens.js";

const router = express.Router();

const signupSchema = z
  .object({
    name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
    email: z.string().trim().email("Enter a valid email").toLowerCase(),
    password: z.string().min(6, "Password must be at least 6 characters").max(128),
    role: z.enum(["admin", "member"]).optional()
  })
  .strict();

const loginSchema = z
  .object({
    email: z.string().trim().email("Enter a valid email").toLowerCase(),
    password: z.string().min(1, "Password is required")
  })
  .strict();

router.post(
  "/signup",
  validateBody(signupSchema),
  asyncHandler(async (req, res) => {
    const { name, email, password, role = "member" } = req.body;
    const existingUser = await User.findOne({ email });

    if (existingUser) {
      throw new AppError("Email already exists", 409);
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ name, email, passwordHash, role });
    const token = signToken(user);

    res.status(201).json({ user, token });
  })
);

router.post(
  "/login",
  validateBody(loginSchema),
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select("+passwordHash");

    if (!user) {
      throw new AppError("Invalid email or password", 401);
    }

    const isValid = await bcrypt.compare(password, user.passwordHash);

    if (!isValid) {
      throw new AppError("Invalid email or password", 401);
    }

    const token = signToken(user);
    res.json({ user, token });
  })
);

router.get(
  "/me",
  authenticate,
  asyncHandler(async (req, res) => {
    res.json({ user: req.user });
  })
);

export default router;
