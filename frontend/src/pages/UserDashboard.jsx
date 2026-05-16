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
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { Plus, Pencil, Trash2, CalendarDays, Inbox, User as UserIcon } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

const emptyForm = { title: "", description: "", status: "pending", due_date: "" };

export default function UserDashboard() {
  const [tab, setTab] = useState("mine");
  const [myTodos, setMyTodos] = useState([]);
  const [assignedTodos, setAssignedTodos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all"); // all | pending | in-progress | completed
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const [mine, assigned] = await Promise.all([
        api.get("/todos"),
        api.get("/todos/assigned"),
      ]);
      setMyTodos(mine.data);
      setAssignedTodos(assigned.data);
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || "Failed to load todos");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const stats = useMemo(() => ({
    total: myTodos.length,
    pending: myTodos.filter(t => t.status === "pending").length,
    completed: myTodos.filter(t => t.status === "completed").length,
  }), [myTodos]);

  const filteredMine = useMemo(() => {
    if (filter === "all") return myTodos;
    return myTodos.filter(t => t.status === filter);
  }, [myTodos, filter]);

  const filteredAssigned = useMemo(() => {
    if (filter === "all") return assignedTodos;
    return assignedTodos.filter(t => t.status === filter);
  }, [assignedTodos, filter]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setDialogOpen(true);
  };

  const openEdit = (todo) => {
    setEditing(todo);
    setForm({
      title: todo.title || "",
      description: todo.description || "",
      status: todo.status || "pending",
      due_date: todo.due_date || "",
    });
    setDialogOpen(true);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      toast.error("Title is required");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        status: form.status,
        due_date: form.due_date || null,
      };
      if (editing) {
        await api.put(`/todos/${editing.id}`, payload);
        toast.success("Todo updated");
      } else {
        await api.post("/todos", payload);
        toast.success("Todo created");
      }
      setDialogOpen(false);
      await load();
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (todo) => {
    const newStatus = todo.status === "completed" ? "pending" : "completed";
    try {
      await api.put(`/todos/${todo.id}`, { status: newStatus });
      setMyTodos(prev => prev.map(t => t.id === todo.id ? { ...t, status: newStatus } : t));
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || "Update failed");
    }
  };

  const updateAssignedStatus = async (todo, status) => {
    try {
      await api.put(`/todos/assigned/${todo.id}`, { status });
      setAssignedTodos(prev => prev.map(t => t.id === todo.id ? { ...t, status } : t));
      toast.success("Status updated");
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || "Status update failed");
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/todos/${deleteTarget.id}`);
      toast.success("Todo deleted");
      setDeleteTarget(null);
      await load();
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || "Delete failed");
    }
  };

  return (
    <AppShell>
      <div className="space-y-10" data-testid="user-dashboard">
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="text-xs uppercase tracking-[0.25em] text-zinc-500">Workspace</div>
            <h1 className="font-display font-black text-4xl sm:text-5xl tracking-tight mt-2">My Todos</h1>
            <p className="text-zinc-500 mt-2 text-sm">Capture, organize, and finish — one task at a time.</p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button
                data-testid="create-todo-button"
                onClick={openCreate}
                className="bg-white text-black hover:bg-zinc-200 font-medium h-11"
              >
                <Plus className="w-4 h-4 mr-2" />
                New Todo
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-[#141414] border-white/10 text-white">
              <DialogHeader>
                <DialogTitle className="font-display font-black text-2xl tracking-tight">
                  {editing ? "Edit Todo" : "Create Todo"}
                </DialogTitle>
                <DialogDescription className="text-zinc-500 text-sm">
                  {editing ? "Update the details of your task." : "Add a new task to your workspace."}
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={submit} className="space-y-4 mt-2">
                <div className="space-y-2">
                  <Label className="text-xs uppercase tracking-[0.2em] text-zinc-500">Title</Label>
                  <Input
                    data-testid="todo-title-input"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="What needs to be done?"
                    required
                    className="bg-[#0A0A0A] border-white/10 text-white h-11 focus-visible:ring-1 focus-visible:ring-white focus-visible:border-white"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs uppercase tracking-[0.2em] text-zinc-500">Description</Label>
                  <Textarea
                    data-testid="todo-description-input"
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="Optional details"
                    rows={4}
                    className="bg-[#0A0A0A] border-white/10 text-white focus-visible:ring-1 focus-visible:ring-white focus-visible:border-white"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-xs uppercase tracking-[0.2em] text-zinc-500">Due Date</Label>
                    <Input
                      data-testid="todo-duedate-input"
                      type="date"
                      value={form.due_date || ""}
                      onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                      className="bg-[#0A0A0A] border-white/10 text-white h-11 focus-visible:ring-1 focus-visible:ring-white focus-visible:border-white"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs uppercase tracking-[0.2em] text-zinc-500">Status</Label>
                    <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                      <SelectTrigger data-testid="todo-status-select" className="bg-[#0A0A0A] border-white/10 text-white h-11">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-[#141414] border-white/10 text-white">
                        {TODO_STATUSES.map(s => (
                          <SelectItem key={s} value={s}>{s}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <DialogFooter className="pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setDialogOpen(false)}
                    className="bg-transparent border-white/10 text-white hover:bg-white/5 hover:text-white"
                    data-testid="todo-cancel-button"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={saving}
                    className="bg-white text-black hover:bg-zinc-200 font-medium"
                    data-testid="todo-save-button"
                  >
                    {saving ? "Saving…" : editing ? "Save Changes" : "Create Todo"}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </header>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { label: "Total", value: stats.total, key: "all" },
            { label: "Pending", value: stats.pending, key: "pending" },
            { label: "Completed", value: stats.completed, key: "completed" },
          ].map((s) => (
            <button
              key={s.key}
              data-testid={`stat-${s.key}`}
              onClick={() => setFilter(s.key)}
              className={`text-left p-6 rounded-md border transition-all ${
                filter === s.key
                  ? "border-white bg-white/5"
                  : "border-white/10 bg-[#141414] hover:border-white/20"
              }`}
            >
              <div className="text-xs uppercase tracking-[0.25em] text-zinc-500">{s.label}</div>
              <div className="font-display font-black text-5xl tracking-tight mt-3">{s.value}</div>
            </button>
          ))}
        </div>

        <Tabs value={tab} onValueChange={setTab} className="w-full" data-testid="todos-tabs">
          <TabsList className="bg-[#141414] border border-white/10 p-1 h-auto">
            <TabsTrigger
              value="mine"
              data-testid="tab-mine"
              className="data-[state=active]:bg-white data-[state=active]:text-black text-zinc-400 px-4 py-2 text-sm"
            >
              <UserIcon className="w-3.5 h-3.5 mr-2" />
              My Todos
              <span className="ml-2 text-xs opacity-60">{myTodos.length}</span>
            </TabsTrigger>
            <TabsTrigger
              value="assigned"
              data-testid="tab-assigned"
              className="data-[state=active]:bg-white data-[state=active]:text-black text-zinc-400 px-4 py-2 text-sm"
            >
              <Inbox className="w-3.5 h-3.5 mr-2" />
              Assigned to Me
              <span className="ml-2 text-xs opacity-60">{assignedTodos.length}</span>
            </TabsTrigger>
          </TabsList>

          {/* MINE */}
          <TabsContent value="mine" className="mt-6 space-y-3" data-testid="todos-list">
            {loading ? (
              <div className="text-zinc-500 text-sm uppercase tracking-[0.2em]">Loading…</div>
            ) : filteredMine.length === 0 ? (
              <div className="border border-white/10 border-dashed rounded-md p-12 text-center">
                <div className="text-zinc-500 uppercase tracking-[0.25em] text-xs">Nothing here yet</div>
                <h3 className="font-display font-black text-2xl tracking-tight mt-3">Create your first todo</h3>
                <p className="text-zinc-500 mt-2 text-sm">Click "New Todo" to get started.</p>
              </div>
            ) : (
              filteredMine.map((todo) => (
                <div
                  key={todo.id}
                  data-testid={`todo-card-${todo.id}`}
                  className="group flex items-start gap-4 p-5 rounded-md border border-white/10 bg-[#141414] hover:border-white/20 transition-all"
                >
                  <Checkbox
                    data-testid={`todo-toggle-${todo.id}`}
                    checked={todo.status === "completed"}
                    onCheckedChange={() => toggleStatus(todo)}
                    className="mt-1"
                  />
                  <div className="flex-1 min-w-0">
                    <div className={`font-medium text-base ${todo.status === "completed" ? "line-through text-zinc-500" : "text-white"}`}>
                      {todo.title}
                    </div>
                    {todo.description && (
                      <div className="text-sm text-zinc-400 mt-1 leading-relaxed">{todo.description}</div>
                    )}
                    <div className="flex items-center gap-4 mt-3 flex-wrap">
                      <StatusBadge status={todo.status} />
                      {todo.due_date && (
                        <span className="text-xs text-zinc-500 flex items-center gap-1.5">
                          <CalendarDays className="w-3.5 h-3.5" />
                          {format(new Date(todo.due_date), "MMM dd, yyyy")}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 opacity-60 group-hover:opacity-100 transition-opacity">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => openEdit(todo)}
                      data-testid={`todo-edit-${todo.id}`}
                      className="text-zinc-400 hover:text-white hover:bg-white/5"
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setDeleteTarget(todo)}
                      data-testid={`todo-delete-${todo.id}`}
                      className="text-zinc-400 hover:text-red-400 hover:bg-red-500/10"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </TabsContent>

          {/* ASSIGNED */}
          <TabsContent value="assigned" className="mt-6 space-y-3" data-testid="assigned-todos-list">
            {loading ? (
              <div className="text-zinc-500 text-sm uppercase tracking-[0.2em]">Loading…</div>
            ) : filteredAssigned.length === 0 ? (
              <div className="border border-white/10 border-dashed rounded-md p-12 text-center">
                <Inbox className="w-6 h-6 text-zinc-600 mx-auto" />
                <div className="text-zinc-500 uppercase tracking-[0.25em] text-xs mt-4">Inbox zero</div>
                <h3 className="font-display font-black text-2xl tracking-tight mt-3">No tasks assigned yet</h3>
                <p className="text-zinc-500 mt-2 text-sm">When an admin assigns you a task, it will appear here.</p>
              </div>
            ) : (
              filteredAssigned.map((todo) => (
                <div
                  key={todo.id}
                  data-testid={`assigned-card-${todo.id}`}
                  className="p-5 rounded-md border border-white/10 bg-[#141414] hover:border-white/20 transition-all"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="text-[10px] uppercase tracking-[0.25em] text-blue-400 mb-1">
                        Assigned by admin
                      </div>
                      <div className="font-medium text-base text-white">{todo.title}</div>
                      {todo.description && (
                        <div className="text-sm text-zinc-400 mt-1 leading-relaxed">{todo.description}</div>
                      )}
                      <div className="flex items-center gap-4 mt-3 flex-wrap">
                        <StatusBadge status={todo.status} />
                        {todo.due_date && (
                          <span className="text-xs text-zinc-500 flex items-center gap-1.5">
                            <CalendarDays className="w-3.5 h-3.5" />
                            Due {format(new Date(todo.due_date), "MMM dd, yyyy")}
                          </span>
                        )}
                        {todo.assigned_at && (
                          <span className="text-xs text-zinc-600">
                            Assigned {format(new Date(todo.assigned_at), "MMM dd")}
                          </span>
                        )}
                      </div>
                    </div>
                    <Select
                      value={todo.status}
                      onValueChange={(v) => updateAssignedStatus(todo, v)}
                    >
                      <SelectTrigger
                        data-testid={`assigned-status-${todo.id}`}
                        className="w-36 bg-[#0A0A0A] border-white/10 text-white h-9 text-xs"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-[#141414] border-white/10 text-white">
                        {TODO_STATUSES.map(s => (
                          <SelectItem key={s} value={s}>{s}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              ))
            )}
          </TabsContent>
        </Tabs>
      </div>

      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent className="bg-[#141414] border-white/10 text-white">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display font-black tracking-tight">Delete this todo?</AlertDialogTitle>
            <AlertDialogDescription className="text-zinc-400">
              This action cannot be undone. "{deleteTarget?.title}" will be permanently removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-transparent border-white/10 text-white hover:bg-white/5 hover:text-white" data-testid="delete-cancel-button">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-red-500 text-white hover:bg-red-600"
              data-testid="delete-confirm-button"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppShell>
  );
}
