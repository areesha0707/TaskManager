import React, { useEffect, useMemo, useState } from "react";
import api, { formatApiError } from "@/lib/api";
import AppShell from "@/components/AppShell";
import StatusBadge, { TODO_STATUSES } from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Trash2, Search, Plus, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

const emptyAssign = { title: "", description: "", status: "pending", due_date: "", assigned_to: "" };

export default function AdminTodos() {
  const [todos, setTodos] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [assignOpen, setAssignOpen] = useState(false);
  const [form, setForm] = useState(emptyAssign);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [todosResp, usersResp] = await Promise.all([
        api.get("/admin/todos"),
        api.get("/admin/users"),
      ]);
      setTodos(todosResp.data);
      setUsers(usersResp.data);
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || "Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const userById = useMemo(() => {
    const m = {};
    users.forEach(u => { m[u.id] = u; });
    return m;
  }, [users]);

  const filtered = useMemo(() => {
    return todos.filter(t => {
      if (statusFilter !== "all" && t.status !== statusFilter) return false;
      if (!query) return true;
      const q = query.toLowerCase();
      return (
        (t.title || "").toLowerCase().includes(q) ||
        (t.user_email || "").toLowerCase().includes(q) ||
        (t.assigned_to_email || "").toLowerCase().includes(q)
      );
    });
  }, [todos, query, statusFilter]);

  const updateStatus = async (todo, status) => {
    try {
      await api.put(`/admin/todos/${todo.id}`, { status });
      setTodos(prev => prev.map(t => t.id === todo.id ? { ...t, status } : t));
      toast.success("Status updated");
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || "Update failed");
    }
  };

  const reassign = async (todo, newUserId) => {
    try {
      const { data } = await api.put(`/admin/todos/${todo.id}`, { assigned_to: newUserId });
      setTodos(prev => prev.map(t => t.id === todo.id ? data : t));
      toast.success("Task reassigned");
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || "Reassign failed");
    }
  };

  const confirmDelete = async () => {
    try {
      await api.delete(`/admin/todos/${deleteTarget.id}`);
      toast.success("Todo deleted");
      setDeleteTarget(null);
      await load();
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || "Delete failed");
    }
  };

  const openAssign = () => {
    setForm(emptyAssign);
    setAssignOpen(true);
  };

  const submitAssign = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.assigned_to) {
      toast.error("Title and assignee are required");
      return;
    }
    setSaving(true);
    try {
      await api.post("/admin/todos", {
        title: form.title.trim(),
        description: form.description.trim(),
        status: form.status,
        due_date: form.due_date || null,
        assigned_to: form.assigned_to,
      });
      toast.success("Task assigned");
      setAssignOpen(false);
      await load();
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || "Assign failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-10" data-testid="admin-todos-page">
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="text-xs uppercase tracking-[0.25em] text-zinc-500">Global Todos</div>
            <h1 className="font-display font-black text-4xl sm:text-5xl tracking-tight mt-2">All Todos</h1>
            <p className="text-zinc-500 mt-2 text-sm">View, assign, and manage todos across every user.</p>
          </div>
          <Dialog open={assignOpen} onOpenChange={setAssignOpen}>
            <DialogTrigger asChild>
              <Button
                data-testid="assign-todo-button"
                onClick={openAssign}
                className="bg-white text-black hover:bg-zinc-200 font-medium h-11"
              >
                <UserPlus className="w-4 h-4 mr-2" />
                Create &amp; Assign
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-[#141414] border-white/10 text-white">
              <DialogHeader>
                <DialogTitle className="font-display font-black text-2xl tracking-tight">Assign New Task</DialogTitle>
                <DialogDescription className="text-zinc-500 text-sm">
                  Create a task and assign it to a user. They'll see it under "Assigned to Me".
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={submitAssign} className="space-y-4 mt-2">
                <div className="space-y-2">
                  <Label className="text-xs uppercase tracking-[0.2em] text-zinc-500">Title</Label>
                  <Input
                    data-testid="assign-title-input"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="e.g. Update Q1 report"
                    required
                    className="bg-[#0A0A0A] border-white/10 text-white h-11 focus-visible:ring-1 focus-visible:ring-white"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs uppercase tracking-[0.2em] text-zinc-500">Description</Label>
                  <Textarea
                    data-testid="assign-description-input"
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="Optional details"
                    rows={3}
                    className="bg-[#0A0A0A] border-white/10 text-white focus-visible:ring-1 focus-visible:ring-white"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs uppercase tracking-[0.2em] text-zinc-500">Assign To</Label>
                  <Select
                    value={form.assigned_to}
                    onValueChange={(v) => setForm({ ...form, assigned_to: v })}
                  >
                    <SelectTrigger data-testid="assign-user-select" className="bg-[#0A0A0A] border-white/10 text-white h-11">
                      <SelectValue placeholder="Choose a user" />
                    </SelectTrigger>
                    <SelectContent className="bg-[#141414] border-white/10 text-white max-h-72">
                      {users.map(u => (
                        <SelectItem key={u.id} value={u.id} data-testid={`assignee-option-${u.id}`}>
                          {u.name} — {u.email}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-xs uppercase tracking-[0.2em] text-zinc-500">Due Date</Label>
                    <Input
                      data-testid="assign-duedate-input"
                      type="date"
                      value={form.due_date}
                      onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                      className="bg-[#0A0A0A] border-white/10 text-white h-11 focus-visible:ring-1 focus-visible:ring-white"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs uppercase tracking-[0.2em] text-zinc-500">Initial Status</Label>
                    <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                      <SelectTrigger data-testid="assign-status-select" className="bg-[#0A0A0A] border-white/10 text-white h-11">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-[#141414] border-white/10 text-white">
                        {TODO_STATUSES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <DialogFooter className="pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setAssignOpen(false)}
                    className="bg-transparent border-white/10 text-white hover:bg-white/5 hover:text-white"
                    data-testid="assign-cancel-button"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={saving}
                    data-testid="assign-submit-button"
                    className="bg-white text-black hover:bg-zinc-200 font-medium"
                  >
                    {saving ? "Assigning…" : "Assign Task"}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </header>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              data-testid="admin-todos-search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by title, owner, or assignee"
              className="pl-10 bg-[#0A0A0A] border-white/10 text-white h-11 focus-visible:ring-1 focus-visible:ring-white"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger data-testid="admin-todos-status-filter" className="w-full sm:w-48 bg-[#0A0A0A] border-white/10 text-white h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-[#141414] border-white/10 text-white">
              <SelectItem value="all">All statuses</SelectItem>
              {TODO_STATUSES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        {/* Table */}
        <div className="overflow-x-auto border border-white/10 rounded-md">
          <table className="w-full text-sm min-w-[900px]" data-testid="admin-todos-table">
            <thead>
              <tr className="border-b border-white/10 bg-white/[0.02]">
                <th className="px-6 py-4 text-left text-[10px] uppercase tracking-[0.25em] text-zinc-500 font-medium">Title</th>
                <th className="px-6 py-4 text-left text-[10px] uppercase tracking-[0.25em] text-zinc-500 font-medium">Owner</th>
                <th className="px-6 py-4 text-left text-[10px] uppercase tracking-[0.25em] text-zinc-500 font-medium">Assignee</th>
                <th className="px-6 py-4 text-left text-[10px] uppercase tracking-[0.25em] text-zinc-500 font-medium">Status</th>
                <th className="px-6 py-4 text-left text-[10px] uppercase tracking-[0.25em] text-zinc-500 font-medium">Due</th>
                <th className="px-6 py-4 text-right text-[10px] uppercase tracking-[0.25em] text-zinc-500 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr><td colSpan={6} className="px-6 py-12 text-center text-zinc-500 uppercase tracking-[0.25em] text-xs">Loading…</td></tr>
              )}
              {!loading && filtered.length === 0 && (
                <tr><td colSpan={6} className="px-6 py-12 text-center text-zinc-500">No todos found.</td></tr>
              )}
              {!loading && filtered.map((t) => (
                <tr key={t.id} data-testid={`admin-todo-row-${t.id}`} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors">
                  <td className="px-6 py-4">
                    <div className="font-medium text-white truncate max-w-xs">{t.title}</div>
                    {t.description && <div className="text-xs text-zinc-500 truncate max-w-xs mt-0.5">{t.description}</div>}
                  </td>
                  <td className="px-6 py-4 text-zinc-400 text-xs">{t.user_email || t.user_id}</td>
                  <td className="px-6 py-4">
                    <Select
                      value={t.assigned_to || ""}
                      onValueChange={(v) => reassign(t, v)}
                    >
                      <SelectTrigger
                        data-testid={`reassign-${t.id}`}
                        className="h-8 w-44 bg-[#0A0A0A] border-white/10 text-white text-xs"
                      >
                        <SelectValue placeholder="— Unassigned —" />
                      </SelectTrigger>
                      <SelectContent className="bg-[#141414] border-white/10 text-white max-h-64">
                        {users.map(u => (
                          <SelectItem key={u.id} value={u.id}>{u.email}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {t.assigned_to && !userById[t.assigned_to] && (
                      <div className="text-[10px] text-zinc-600 mt-1">{t.assigned_to_email}</div>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <Select value={t.status} onValueChange={(v) => updateStatus(t, v)}>
                      <SelectTrigger data-testid={`admin-todo-status-${t.id}`} className="h-8 w-32 bg-[#0A0A0A] border-white/10 text-white text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-[#141414] border-white/10 text-white">
                        {TODO_STATUSES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </td>
                  <td className="px-6 py-4 text-zinc-500 text-xs">
                    {t.due_date ? format(new Date(t.due_date), "MMM dd, yyyy") : "—"}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setDeleteTarget(t)}
                      data-testid={`admin-delete-todo-${t.id}`}
                      className="text-zinc-400 hover:text-red-400 hover:bg-red-500/10"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent className="bg-[#141414] border-white/10 text-white">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display font-black tracking-tight">Delete this todo?</AlertDialogTitle>
            <AlertDialogDescription className="text-zinc-400">
              "{deleteTarget?.title}" (owned by {deleteTarget?.user_email}) will be permanently deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-transparent border-white/10 text-white hover:bg-white/5 hover:text-white">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-red-500 text-white hover:bg-red-600" data-testid="admin-delete-todo-confirm">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppShell>
  );
}
