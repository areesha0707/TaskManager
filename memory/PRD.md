# TaskForge — Todo App with Admin & User Login

## Original Problem Statement
> Create a TO-DO app with admin and user login along with database connection. Need to deploy the app to Railway.

## User Choices
- Auth: JWT-based custom auth (email/password)
- Admin: Manage all users + view/manage all todos (CRUD)
- Todo fields: Basic (title, description, status, due_date)
- Theme: Dark, bold & sleek

## Architecture
- **Backend:** FastAPI + Motor (Async MongoDB) + PyJWT + bcrypt
- **Frontend:** React 19 + React Router 7 + Shadcn UI + Tailwind + axios
- **Auth:** Bearer token in `Authorization` header, JWT (HS256, 24h exp)
- **DB:** MongoDB with unique indexes on email/id

## Implemented (2026-02-15)
- JWT auth: register, login, me, logout
- Idempotent admin seed on startup with role-reconciliation
- Todo CRUD scoped to user (`/api/todos`)
- Admin endpoints: `/api/admin/users` (CRUD), `/api/admin/todos`, `/api/admin/stats`
- Role-based protected routes
- Dark split-screen Login/Register with Cabinet Grotesk display font
- User dashboard with stat tiles, filtering, dialog-based CRUD
- Admin Overview, Users table, All-Todos table with status select
- Toast notifications via sonner
- Railway deployment: backend & frontend Dockerfiles, nginx config, README guide
- `data-testid` on all interactive elements

## Updated (2026-02-16) — Assign & Track Tasks
- New statuses: pending | in-progress | completed
- `POST /api/admin/todos` — admin creates & assigns task to a user
- `PUT /api/admin/todos/{id}` accepts `assigned_to` (reassign or unassign)
- `GET /api/todos/assigned` — list todos assigned to me
- `PUT /api/todos/assigned/{id}` — assignee updates status only
- UserDashboard: Tabs `My Todos` | `Assigned to Me` (per-row status select)
- AdminTodos: `Create & Assign` dialog + assignee column with reassign dropdown
- Status badges color-coded (amber / blue / emerald)
- Admin-created assigned tasks owned by admin (do not pollute user's "My Todos")

## Personas
- **Anonymous Visitor** → Register/Login
- **User** → Manages own todos
- **Admin** → Manages every user & todo, sees aggregate stats

## Verified Working
- Admin seed (`admin@todoapp.com` / `Admin@123`)
- Backend pytest: 14/14 passing
- End-to-end auth + dashboards (testing agent iteration 1)

## Prioritized Backlog (P0/P1/P2)
- P1: Refresh-token rotation + per-token revocation list
- P1: Search/sort & pagination for admin tables
- P1: Email verification on registration (Resend integration)
- P2: Tags/priorities/reminders for todos
- P2: Shared todos / team workspaces
- P2: Audit log for admin actions
- P2: CSV export for admin
- P2: User profile page (change own password)

## Next Tasks
- Deploy to Railway (user-side); push repo + connect MongoDB, backend, frontend services
- Stretch: Add forgot/reset password flow
