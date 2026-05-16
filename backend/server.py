from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

import os
import uuid
import logging
import bcrypt
import jwt
from datetime import datetime, timezone, timedelta
from typing import List, Optional

from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, EmailStr, ConfigDict


# ---------- DB ----------
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# ---------- Auth helpers ----------
JWT_ALGORITHM = "HS256"
ACCESS_EXP_MIN = 60 * 24  # 1 day for convenience


def hash_password(p: str) -> str:
    return bcrypt.hashpw(p.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(p: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(p.encode("utf-8"), hashed.encode("utf-8"))
    except Exception:
        return False


def create_access_token(user_id: str, email: str, role: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "role": role,
        "exp": datetime.now(timezone.utc) + timedelta(minutes=ACCESS_EXP_MIN),
        "type": "access",
    }
    return jwt.encode(payload, os.environ["JWT_SECRET"], algorithm=JWT_ALGORITHM)


security = HTTPBearer(auto_error=False)


async def get_current_user(
    request: Request,
    creds: Optional[HTTPAuthorizationCredentials] = Depends(security),
) -> dict:
    token = None
    if creds and creds.scheme.lower() == "bearer":
        token = creds.credentials
    if not token:
        token = request.cookies.get("access_token")
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, os.environ["JWT_SECRET"], algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0, "password_hash": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")


async def require_admin(user: dict = Depends(get_current_user)) -> dict:
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return user


# ---------- Models ----------
class RegisterReq(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)


class LoginReq(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    name: str
    email: EmailStr
    role: str
    created_at: str


class AuthResponse(BaseModel):
    user: UserOut
    access_token: str
    token_type: str = "bearer"


class TodoCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: Optional[str] = Field(default="", max_length=2000)
    status: str = Field(default="pending")  # pending | in-progress | completed
    due_date: Optional[str] = None  # ISO date string


class TodoUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None
    due_date: Optional[str] = None
    assigned_to: Optional[str] = None  # user id (admin-only via admin route)


class TodoOut(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    user_email: Optional[str] = None
    title: str
    description: str = ""
    status: str = "pending"
    due_date: Optional[str] = None
    assigned_to: Optional[str] = None
    assigned_to_email: Optional[str] = None
    assigned_to_name: Optional[str] = None
    assigned_by: Optional[str] = None
    assigned_at: Optional[str] = None
    created_at: str
    updated_at: str


class AdminTodoCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: Optional[str] = Field(default="", max_length=2000)
    status: str = Field(default="pending")
    due_date: Optional[str] = None
    assigned_to: str  # required: user id to assign


class AssignedStatusUpdate(BaseModel):
    status: str


class AdminUserUpdate(BaseModel):
    name: Optional[str] = None
    role: Optional[str] = None  # user | admin
    password: Optional[str] = None


# ---------- App ----------
VALID_STATUSES = ("pending", "in-progress", "completed")

app = FastAPI(title="TodoApp API")
api_router = APIRouter(prefix="/api")
auth_router = APIRouter(prefix="/api/auth", tags=["auth"])
todos_router = APIRouter(prefix="/api/todos", tags=["todos"])
admin_router = APIRouter(prefix="/api/admin", tags=["admin"])


@api_router.get("/")
async def root():
    return {"status": "ok", "service": "todoapp-api"}


@api_router.get("/health")
async def health():
    return {"status": "healthy"}


# ---------- Auth endpoints ----------
@auth_router.post("/register", response_model=AuthResponse)
async def register(payload: RegisterReq):
    email = payload.email.lower().strip()
    existing = await db.users.find_one({"email": email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")

    user_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    doc = {
        "id": user_id,
        "name": payload.name.strip(),
        "email": email,
        "password_hash": hash_password(payload.password),
        "role": "user",
        "created_at": now,
    }
    await db.users.insert_one(doc)
    token = create_access_token(user_id, email, "user")
    user_out = {k: v for k, v in doc.items() if k != "password_hash"}
    return {"user": user_out, "access_token": token, "token_type": "bearer"}


@auth_router.post("/login", response_model=AuthResponse)
async def login(payload: LoginReq):
    email = payload.email.lower().strip()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(payload.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = create_access_token(user["id"], user["email"], user["role"])
    user_out = {k: v for k, v in user.items() if k not in ("password_hash", "_id")}
    return {"user": user_out, "access_token": token, "token_type": "bearer"}


@auth_router.get("/me", response_model=UserOut)
async def me(user: dict = Depends(get_current_user)):
    return user


@auth_router.post("/logout")
async def logout():
    return {"status": "logged_out"}


# ---------- Todos (user) ----------
@todos_router.get("", response_model=List[TodoOut])
async def list_my_todos(user: dict = Depends(get_current_user)):
    cursor = db.todos.find({"user_id": user["id"]}, {"_id": 0}).sort("created_at", -1)
    return await cursor.to_list(length=1000)


@todos_router.post("", response_model=TodoOut, status_code=201)
async def create_todo(payload: TodoCreate, user: dict = Depends(get_current_user)):
    if payload.status not in VALID_STATUSES:
        raise HTTPException(status_code=400, detail="Invalid status")
    now = datetime.now(timezone.utc).isoformat()
    doc = {
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "user_email": user["email"],
        "title": payload.title.strip(),
        "description": (payload.description or "").strip(),
        "status": payload.status,
        "due_date": payload.due_date,
        "assigned_to": None,
        "assigned_to_email": None,
        "assigned_to_name": None,
        "assigned_by": None,
        "assigned_at": None,
        "created_at": now,
        "updated_at": now,
    }
    await db.todos.insert_one(doc)
    doc.pop("_id", None)
    return doc


@todos_router.put("/{todo_id}", response_model=TodoOut)
async def update_todo(todo_id: str, payload: TodoUpdate, user: dict = Depends(get_current_user)):
    existing = await db.todos.find_one({"id": todo_id, "user_id": user["id"]}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Todo not found")
    updates = {k: v for k, v in payload.model_dump(exclude_none=True).items()}
    # owners cannot change assignment via this endpoint
    updates.pop("assigned_to", None)
    if "status" in updates and updates["status"] not in VALID_STATUSES:
        raise HTTPException(status_code=400, detail="Invalid status")
    updates["updated_at"] = datetime.now(timezone.utc).isoformat()
    await db.todos.update_one({"id": todo_id}, {"$set": updates})
    updated = await db.todos.find_one({"id": todo_id}, {"_id": 0})
    return updated


@todos_router.delete("/{todo_id}")
async def delete_todo(todo_id: str, user: dict = Depends(get_current_user)):
    res = await db.todos.delete_one({"id": todo_id, "user_id": user["id"]})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Todo not found")
    return {"status": "deleted"}


# ---------- Assigned to me ----------
@todos_router.get("/assigned", response_model=List[TodoOut])
async def list_assigned_to_me(user: dict = Depends(get_current_user)):
    cursor = db.todos.find({"assigned_to": user["id"]}, {"_id": 0}).sort("created_at", -1)
    return await cursor.to_list(length=1000)


@todos_router.put("/assigned/{todo_id}", response_model=TodoOut)
async def update_assigned_status(
    todo_id: str, payload: AssignedStatusUpdate, user: dict = Depends(get_current_user)
):
    existing = await db.todos.find_one({"id": todo_id, "assigned_to": user["id"]}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Assigned todo not found")
    if payload.status not in VALID_STATUSES:
        raise HTTPException(status_code=400, detail="Invalid status")
    await db.todos.update_one(
        {"id": todo_id},
        {"$set": {"status": payload.status, "updated_at": datetime.now(timezone.utc).isoformat()}},
    )
    return await db.todos.find_one({"id": todo_id}, {"_id": 0})


# ---------- Admin ----------
@admin_router.get("/users", response_model=List[UserOut])
async def admin_list_users(_: dict = Depends(require_admin)):
    return await db.users.find({}, {"_id": 0, "password_hash": 0}).sort("created_at", -1).to_list(length=1000)


@admin_router.put("/users/{user_id}", response_model=UserOut)
async def admin_update_user(user_id: str, payload: AdminUserUpdate, _: dict = Depends(require_admin)):
    existing = await db.users.find_one({"id": user_id})
    if not existing:
        raise HTTPException(status_code=404, detail="User not found")
    updates = {}
    if payload.name is not None:
        updates["name"] = payload.name.strip()
    if payload.role is not None:
        if payload.role not in ("user", "admin"):
            raise HTTPException(status_code=400, detail="Invalid role")
        updates["role"] = payload.role
    if payload.password:
        updates["password_hash"] = hash_password(payload.password)
    if updates:
        await db.users.update_one({"id": user_id}, {"$set": updates})
    user = await db.users.find_one({"id": user_id}, {"_id": 0, "password_hash": 0})
    return user


@admin_router.delete("/users/{user_id}")
async def admin_delete_user(user_id: str, admin: dict = Depends(require_admin)):
    if user_id == admin["id"]:
        raise HTTPException(status_code=400, detail="Cannot delete yourself")
    target = await db.users.find_one({"id": user_id})
    if not target:
        raise HTTPException(status_code=404, detail="User not found")
    await db.users.delete_one({"id": user_id})
    await db.todos.delete_many({"user_id": user_id})
    return {"status": "deleted"}


@admin_router.get("/todos", response_model=List[TodoOut])
async def admin_list_todos(_: dict = Depends(require_admin)):
    return await db.todos.find({}, {"_id": 0}).sort("created_at", -1).to_list(length=2000)


@admin_router.post("/todos", response_model=TodoOut, status_code=201)
async def admin_create_todo(payload: AdminTodoCreate, admin: dict = Depends(require_admin)):
    assignee = await db.users.find_one({"id": payload.assigned_to}, {"_id": 0, "password_hash": 0})
    if not assignee:
        raise HTTPException(status_code=404, detail="Assignee not found")
    if payload.status not in VALID_STATUSES:
        raise HTTPException(status_code=400, detail="Invalid status")
    now = datetime.now(timezone.utc).isoformat()
    doc = {
        "id": str(uuid.uuid4()),
        "user_id": admin["id"],
        "user_email": admin["email"],
        "title": payload.title.strip(),
        "description": (payload.description or "").strip(),
        "status": payload.status,
        "due_date": payload.due_date,
        "assigned_to": assignee["id"],
        "assigned_to_email": assignee["email"],
        "assigned_to_name": assignee["name"],
        "assigned_by": admin["id"],
        "assigned_at": now,
        "created_at": now,
        "updated_at": now,
    }
    await db.todos.insert_one(doc)
    doc.pop("_id", None)
    return doc


@admin_router.put("/todos/{todo_id}", response_model=TodoOut)
async def admin_update_todo(todo_id: str, payload: TodoUpdate, admin: dict = Depends(require_admin)):
    existing = await db.todos.find_one({"id": todo_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="Todo not found")
    updates = {k: v for k, v in payload.model_dump(exclude_none=True).items()}
    if "status" in updates and updates["status"] not in VALID_STATUSES:
        raise HTTPException(status_code=400, detail="Invalid status")
    if "assigned_to" in updates:
        new_assignee_id = updates["assigned_to"]
        if new_assignee_id in (None, ""):
            updates["assigned_to"] = None
            updates["assigned_to_email"] = None
            updates["assigned_to_name"] = None
            updates["assigned_by"] = None
            updates["assigned_at"] = None
        else:
            assignee = await db.users.find_one(
                {"id": new_assignee_id}, {"_id": 0, "password_hash": 0}
            )
            if not assignee:
                raise HTTPException(status_code=404, detail="Assignee not found")
            updates["assigned_to"] = assignee["id"]
            updates["assigned_to_email"] = assignee["email"]
            updates["assigned_to_name"] = assignee["name"]
            updates["assigned_by"] = admin["id"]
            updates["assigned_at"] = datetime.now(timezone.utc).isoformat()
    updates["updated_at"] = datetime.now(timezone.utc).isoformat()
    await db.todos.update_one({"id": todo_id}, {"$set": updates})
    return await db.todos.find_one({"id": todo_id}, {"_id": 0})


@admin_router.delete("/todos/{todo_id}")
async def admin_delete_todo(todo_id: str, _: dict = Depends(require_admin)):
    res = await db.todos.delete_one({"id": todo_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Todo not found")
    return {"status": "deleted"}


@admin_router.get("/stats")
async def admin_stats(_: dict = Depends(require_admin)):
    total_users = await db.users.count_documents({})
    total_todos = await db.todos.count_documents({})
    pending = await db.todos.count_documents({"status": "pending"})
    completed = await db.todos.count_documents({"status": "completed"})
    return {
        "total_users": total_users,
        "total_todos": total_todos,
        "pending_todos": pending,
        "completed_todos": completed,
    }


# Mount routers
app.include_router(api_router)
app.include_router(auth_router)
app.include_router(todos_router)
app.include_router(admin_router)


# ---------- CORS ----------
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------- Logging ----------
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)


# ---------- Startup ----------
@app.on_event("startup")
async def startup_event():
    # Indexes
    try:
        await db.users.create_index("email", unique=True)
        await db.users.create_index("id", unique=True)
        await db.todos.create_index("id", unique=True)
        await db.todos.create_index("user_id")
    except Exception as e:
        logger.warning(f"Index creation issue: {e}")

    # Seed admin
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@todoapp.com").lower().strip()
    admin_password = os.environ.get("ADMIN_PASSWORD", "Admin@123")
    existing = await db.users.find_one({"email": admin_email})
    if not existing:
        await db.users.insert_one({
            "id": str(uuid.uuid4()),
            "name": "Admin",
            "email": admin_email,
            "password_hash": hash_password(admin_password),
            "role": "admin",
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
        logger.info(f"Admin seeded: {admin_email}")
    else:
        updates = {}
        if not verify_password(admin_password, existing["password_hash"]):
            updates["password_hash"] = hash_password(admin_password)
        if existing.get("role") != "admin":
            updates["role"] = "admin"
        if updates:
            await db.users.update_one({"email": admin_email}, {"$set": updates})
            logger.info(f"Admin record reconciled: {list(updates.keys())}")


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
