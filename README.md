# TaskForge — Todo App with Admin & User Login

A dark, sleek full-stack Todo application with role-based authentication.

- **Backend:** FastAPI + MongoDB + JWT (bcrypt)
- **Frontend:** React + Shadcn UI + Tailwind
- **Auth:** Email/password with JWT bearer tokens
- **Roles:** `user` (manages own todos) and `admin` (manages users + all todos)

---

## Demo Credentials

| Role  | Email                  | Password   |
|-------|------------------------|------------|
| Admin | `admin@todoapp.com`    | `Admin@123` |
| User  | Register a new account | —          |

The admin user is auto-seeded on backend startup from `.env`.

---

## Local Development (Emergent)

Backend, frontend, and MongoDB are managed by supervisor. Hot reload is enabled.

### Backend environment (`/app/backend/.env`)
```
MONGO_URL="mongodb://localhost:27017"
DB_NAME="test_database"
CORS_ORIGINS="*"
JWT_SECRET="<long-random-hex>"
ADMIN_EMAIL="admin@todoapp.com"
ADMIN_PASSWORD="Admin@123"
```

### Frontend environment (`/app/frontend/.env`)
```
REACT_APP_BACKEND_URL=https://<your-app>.preview.emergentagent.com
```

---

## Deploying to Railway

Railway can host the **backend**, **frontend**, and **MongoDB** as three separate services in one project.

### 1. Push to GitHub
```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin git@github.com:<you>/taskforge.git
git push -u origin main
```

### 2. Create a Railway project
- Go to https://railway.app → **New Project** → **Deploy from GitHub repo**.

### 3. Add MongoDB
- In the project, click **+ New** → **Database** → **Add MongoDB**.
- Railway gives you a `MONGO_URL` (Variables tab). Copy it.

### 4. Deploy the backend
- **+ New** → **GitHub Repo** → select your repo.
- Under **Settings → Service Source**, set **Root Directory** to `/backend`.
- Railway will auto-detect the Dockerfile at `backend/Dockerfile`.
- Under **Variables**, add:
  ```
  MONGO_URL=<paste the value from the MongoDB service>
  DB_NAME=taskforge
  JWT_SECRET=<generate: python -c "import secrets; print(secrets.token_hex(32))">
  ADMIN_EMAIL=admin@todoapp.com
  ADMIN_PASSWORD=<strong-password>
  CORS_ORIGINS=https://<your-frontend-domain>.up.railway.app
  ```
- Under **Settings → Networking**, click **Generate Domain**. Note the URL (e.g. `https://taskforge-backend.up.railway.app`).

### 5. Deploy the frontend
- **+ New** → **GitHub Repo** → same repo.
- Set **Root Directory** to `/frontend`.
- Under **Variables**, add:
  ```
  REACT_APP_BACKEND_URL=https://taskforge-backend.up.railway.app
  ```
- Under **Settings → Build**, set the **Build Arg**:
  ```
  REACT_APP_BACKEND_URL=https://taskforge-backend.up.railway.app
  ```
  (Build args bake the URL into the static React build.)
- **Generate Domain** to expose the frontend.

### 6. Re-deploy backend with frontend domain in CORS
- Go back to backend → Variables → update `CORS_ORIGINS` with the frontend domain. Save (auto-redeploys).

### 7. Done
Visit the frontend domain. Log in with the seeded admin credentials.

---

## API Reference

| Method | Path                          | Auth      | Description |
|--------|-------------------------------|-----------|-------------|
| POST   | `/api/auth/register`          | —         | Create account |
| POST   | `/api/auth/login`             | —         | Login, returns JWT |
| GET    | `/api/auth/me`                | Bearer    | Current user |
| POST   | `/api/auth/logout`            | Bearer    | Logout |
| GET    | `/api/todos`                  | Bearer    | List my todos |
| POST   | `/api/todos`                  | Bearer    | Create todo |
| PUT    | `/api/todos/{id}`             | Bearer    | Update my todo |
| DELETE | `/api/todos/{id}`             | Bearer    | Delete my todo |
| GET    | `/api/admin/users`            | Admin     | List all users |
| PUT    | `/api/admin/users/{id}`       | Admin     | Update user (name/role/password) |
| DELETE | `/api/admin/users/{id}`       | Admin     | Delete user + their todos |
| GET    | `/api/admin/todos`            | Admin     | List all todos |
| PUT    | `/api/admin/todos/{id}`       | Admin     | Update any todo |
| DELETE | `/api/admin/todos/{id}`       | Admin     | Delete any todo |
| GET    | `/api/admin/stats`            | Admin     | Aggregate stats |

---

## Tech Notes

- Passwords are hashed with **bcrypt**.
- JWTs (HS256) include `sub`, `email`, `role`, and a 24h `exp`.
- Tokens are stored in `localStorage` and sent via `Authorization: Bearer ...`.
- MongoDB indexes: unique on `users.email`, `users.id`, `todos.id`; index on `todos.user_id`.
- The admin account is **idempotently seeded** on every startup: created if missing, password resynced from env.
