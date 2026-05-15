import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import path from "path";
import { fileURLToPath } from "url";
import { connectDB } from "./config/db.js";
import { Project } from "./models/Project.js";
import { Task } from "./models/Task.js";
import { User } from "./models/User.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, "../.env") });

const upsertUser = async ({ name, email, password, role }) => {
  const existing = await User.findOne({ email });

  if (existing) {
    return existing;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  return User.create({ name, email, passwordHash, role });
};

const run = async () => {
  await connectDB();

  const admin = await upsertUser({
    name: "Demo Admin",
    email: "admin@example.com",
    password: "Admin123",
    role: "admin"
  });

  const member = await upsertUser({
    name: "Demo Member",
    email: "member@example.com",
    password: "Member123",
    role: "member"
  });

  let project = await Project.findOne({ name: "Launch Plan" });

  if (!project) {
    project = await Project.create({
      name: "Launch Plan",
      description: "Coordinate release tasks and track launch readiness.",
      owner: admin._id,
      members: [member._id]
    });
  }

  const taskCount = await Task.countDocuments({ project: project._id });

  if (taskCount === 0) {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);

    const nextWeek = new Date();
    nextWeek.setDate(nextWeek.getDate() + 7);

    await Task.create([
      {
        title: "Prepare landing copy",
        description: "Write concise product messaging for the first release.",
        project: project._id,
        assignedTo: member._id,
        createdBy: admin._id,
        status: "in-progress",
        priority: "high",
        dueDate: tomorrow
      },
      {
        title: "QA task workflow",
        description: "Check member status updates and dashboard counts.",
        project: project._id,
        assignedTo: member._id,
        createdBy: admin._id,
        status: "todo",
        priority: "medium",
        dueDate: nextWeek
      }
    ]);
  }

  console.log("Seed complete");
  console.log("Admin: admin@example.com / Admin123");
  console.log("Member: member@example.com / Member123");
  process.exit(0);
};

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
