import os, uuid, requests, pytest

BASE = os.environ.get("REACT_APP_BACKEND_URL", "https://todo-user-admin.preview.emergentagent.com").rstrip("/")
ADMIN = {"email": "admin@todoapp.com", "password": "Admin@123"}


@pytest.fixture(scope="module")
def admin_token():
    r = requests.post(f"{BASE}/api/auth/login", json=ADMIN)
    assert r.status_code == 200, r.text
    data = r.json()
    assert data["user"]["role"] == "admin"
    return data["access_token"]


@pytest.fixture(scope="module")
def new_user():
    email = f"test_user_{uuid.uuid4().hex[:8]}@todoapp.com"
    password = "User@123"
    r = requests.post(f"{BASE}/api/auth/register", json={"name": "Test User", "email": email, "password": password})
    assert r.status_code == 200, r.text
    data = r.json()
    assert data["user"]["role"] == "user"
    return {"email": email, "password": password, "token": data["access_token"], "id": data["user"]["id"]}


def auth(t): return {"Authorization": f"Bearer {t}"}


# Health
def test_health():
    assert requests.get(f"{BASE}/api/health").status_code == 200


# Auth
def test_me_no_token():
    assert requests.get(f"{BASE}/api/auth/me").status_code == 401


def test_me_with_token(new_user):
    r = requests.get(f"{BASE}/api/auth/me", headers=auth(new_user["token"]))
    assert r.status_code == 200
    assert r.json()["email"] == new_user["email"]


def test_login_user(new_user):
    r = requests.post(f"{BASE}/api/auth/login", json={"email": new_user["email"], "password": new_user["password"]})
    assert r.status_code == 200
    assert r.json()["user"]["role"] == "user"


def test_login_invalid():
    r = requests.post(f"{BASE}/api/auth/login", json={"email": "nope@x.com", "password": "wrong"})
    assert r.status_code == 401


def test_register_duplicate(new_user):
    r = requests.post(f"{BASE}/api/auth/register", json={"name": "X", "email": new_user["email"], "password": "Abc123"})
    assert r.status_code == 400


# Todos CRUD
def test_todo_crud_and_persistence(new_user):
    t = new_user["token"]
    # Create
    r = requests.post(f"{BASE}/api/todos", json={"title": "TEST todo", "description": "d", "status": "pending"}, headers=auth(t))
    assert r.status_code == 201
    todo = r.json()
    assert todo["title"] == "TEST todo"
    assert todo["user_id"] == new_user["id"]
    tid = todo["id"]
    # List
    r = requests.get(f"{BASE}/api/todos", headers=auth(t))
    assert r.status_code == 200
    assert any(x["id"] == tid for x in r.json())
    # Update
    r = requests.put(f"{BASE}/api/todos/{tid}", json={"status": "completed", "title": "updated"}, headers=auth(t))
    assert r.status_code == 200
    assert r.json()["status"] == "completed"
    assert r.json()["title"] == "updated"
    # Verify persistence
    r = requests.get(f"{BASE}/api/todos", headers=auth(t))
    found = [x for x in r.json() if x["id"] == tid][0]
    assert found["status"] == "completed"
    # Delete
    assert requests.delete(f"{BASE}/api/todos/{tid}", headers=auth(t)).status_code == 200
    r = requests.put(f"{BASE}/api/todos/{tid}", json={"title": "x"}, headers=auth(t))
    assert r.status_code == 404


def test_todo_user_isolation(new_user, admin_token):
    # Admin creates own todo, regular user can't access via user route
    r = requests.post(f"{BASE}/api/todos", json={"title": "TEST admin todo"}, headers=auth(admin_token))
    assert r.status_code == 201
    admin_todo_id = r.json()["id"]
    # user cannot update admin's todo through user endpoint
    r = requests.put(f"{BASE}/api/todos/{admin_todo_id}", json={"title": "hack"}, headers=auth(new_user["token"]))
    assert r.status_code == 404
    r = requests.delete(f"{BASE}/api/todos/{admin_todo_id}", headers=auth(new_user["token"]))
    assert r.status_code == 404
    # cleanup
    requests.delete(f"{BASE}/api/admin/todos/{admin_todo_id}", headers=auth(admin_token))


# Admin
def test_admin_forbidden_for_user(new_user):
    assert requests.get(f"{BASE}/api/admin/users", headers=auth(new_user["token"])).status_code == 403


def test_admin_list_users(admin_token):
    r = requests.get(f"{BASE}/api/admin/users", headers=auth(admin_token))
    assert r.status_code == 200
    assert isinstance(r.json(), list)
    assert any(u["role"] == "admin" for u in r.json())


def test_admin_stats(admin_token):
    r = requests.get(f"{BASE}/api/admin/stats", headers=auth(admin_token))
    assert r.status_code == 200
    d = r.json()
    for k in ["total_users", "total_todos", "pending_todos", "completed_todos"]:
        assert k in d and isinstance(d[k], int)


def test_admin_user_update_and_delete(admin_token):
    # Create a throwaway user
    email = f"TEST_del_{uuid.uuid4().hex[:6]}@x.com"
    r = requests.post(f"{BASE}/api/auth/register", json={"name": "Del", "email": email, "password": "Abc123"})
    uid = r.json()["user"]["id"]
    # Update
    r = requests.put(f"{BASE}/api/admin/users/{uid}", json={"name": "Renamed", "role": "admin"}, headers=auth(admin_token))
    assert r.status_code == 200 and r.json()["name"] == "Renamed" and r.json()["role"] == "admin"
    # Delete
    assert requests.delete(f"{BASE}/api/admin/users/{uid}", headers=auth(admin_token)).status_code == 200
    # Verify gone
    users = requests.get(f"{BASE}/api/admin/users", headers=auth(admin_token)).json()
    assert not any(u["id"] == uid for u in users)


def test_admin_cannot_delete_self(admin_token):
    me = requests.get(f"{BASE}/api/auth/me", headers=auth(admin_token)).json()
    r = requests.delete(f"{BASE}/api/admin/users/{me['id']}", headers=auth(admin_token))
    assert r.status_code == 400


def test_admin_list_todos(admin_token):
    r = requests.get(f"{BASE}/api/admin/todos", headers=auth(admin_token))
    assert r.status_code == 200
    assert isinstance(r.json(), list)
