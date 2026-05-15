# Team Task Manager

A full-stack team task manager with authentication, project membership, task assignment, status tracking, dashboard metrics, and role-based access control.

## Stack

- Frontend: React + Vite
- Backend: Node.js + Express
- Database: MongoDB with Mongoose
- Auth: JWT + bcrypt password hashing
- Deployment target: Railway

## Features

- Signup and login
- Admin and Member roles
- Admins can create projects, manage project members, create tasks, assign tasks, and delete projects/tasks
- Members can view assigned projects/tasks and update their own task status
- Dashboard with project count, task count, completion progress, due-soon tasks, and overdue tasks
- REST API with validation and MongoDB relationships

## Local Setup

Install dependencies:

```bash
npm install
```

Create `server/.env` from `server/.env.example`:

```env
PORT=5000
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/team-task-manager
JWT_SECRET=replace-this-with-a-long-random-secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
NODE_ENV=development
```

Run the app:

```bash
npm run dev
```

Frontend: `http://localhost:5173`

Backend health check: `http://localhost:5000/api/health`

Optional seed data:

```bash
npm run seed
```

Seed logins:

- Admin: `admin@example.com` / `Admin123`
- Member: `member@example.com` / `Member123`

## Railway Deployment

1. Push this project to GitHub.
2. Create a new Railway project from the GitHub repository.
3. Add these Railway environment variables:

```env
MONGODB_URI=your_mongodb_atlas_connection_string
JWT_SECRET=your_long_random_secret
JWT_EXPIRES_IN=7d
NODE_ENV=production
```

4. Railway will use `railway.json`:
   - Build: `npm install && npm run build`
   - Start: `npm start`

The Express server serves the built React app in production, so one Railway service is enough.

## API Overview

Auth:

- `POST /api/auth/signup`
- `POST /api/auth/login`
- `GET /api/auth/me`

Users:

- `GET /api/users/team`
- `GET /api/users` admin only

Projects:

- `GET /api/projects`
- `POST /api/projects` admin only
- `GET /api/projects/:id`
- `PATCH /api/projects/:id` admin only
- `PATCH /api/projects/:id/members` admin only
- `DELETE /api/projects/:id` admin only

Tasks:

- `GET /api/tasks`
- `POST /api/tasks` admin only
- `GET /api/tasks/:id`
- `PATCH /api/tasks/:id`
- `DELETE /api/tasks/:id` admin only

Dashboard:

- `GET /api/dashboard/summary`

## Submission

- Live Application URL: add Railway URL here
- GitHub Repository Link: https://github.com/sathwikagannamaneni/TaskManager
- Demo video: record a 2-5 minute walkthrough covering signup/login, admin project/task creation, member status update, and dashboard changes
