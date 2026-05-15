import React, { useEffect, useMemo, useState } from "react";
import api, { formatApiError } from "@/lib/api";
import AppShell from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Trash2, Search } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

export default function AdminTodos() {
  const [todos, setTodos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/admin/todos");
      setTodos(data);
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || "Failed to load todos");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => {
    return todos.filter(t => {
      if (statusFilter !== "all" && t.status !== statusFilter) return false;
      if (!query) return true;
      const q = query.toLowerCase();
      return (
        (t.title || "").toLowerCase().includes(q) ||
        (t.user_email || "").toLowerCase().includes(q)
      );
    });
  }, [todos, query, statusFilter]);

  const updateStatus = async (todo, status) => {
    try {
      await api.put(`/admin/todos/${todo.id}`, { status });
      setTodos(prev => prev.map(t => t.id === todo.id ? { ...t, status } : t));
      toast.success("Todo updated");
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || "Update failed");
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

  return (
    <AppShell>
      <div className="space-y-10" data-testid="admin-todos-page">
        <header>
          <div className="text-xs uppercase tracking-[0.25em] text-zinc-500">Global Todos</div>
          <h1 className="font-display font-black text-4xl sm:text-5xl tracking-tight mt-2">All Todos</h1>
          <p className="text-zinc-500 mt-2 text-sm">View and manage todos across every user.</p>
        </header>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              data-testid="admin-todos-search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by title or user email"
              className="pl-10 bg-[#0A0A0A] border-white/10 text-white h-11 focus-visible:ring-1 focus-visible:ring-white"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger data-testid="admin-todos-status-filter" className="w-full sm:w-48 bg-[#0A0A0A] border-white/10 text-white h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-[#141414] border-white/10 text-white">
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Table */}
        <div className="overflow-hidden border border-white/10 rounded-md">
          <table className="w-full text-sm" data-testid="admin-todos-table">
            <thead>
              <tr className="border-b border-white/10 bg-white/[0.02]">
                <th className="px-6 py-4 text-left text-[10px] uppercase tracking-[0.25em] text-zinc-500 font-medium">Title</th>
                <th className="px-6 py-4 text-left text-[10px] uppercase tracking-[0.25em] text-zinc-500 font-medium">Owner</th>
                <th className="px-6 py-4 text-left text-[10px] uppercase tracking-[0.25em] text-zinc-500 font-medium">Status</th>
                <th className="px-6 py-4 text-left text-[10px] uppercase tracking-[0.25em] text-zinc-500 font-medium">Due</th>
                <th className="px-6 py-4 text-left text-[10px] uppercase tracking-[0.25em] text-zinc-500 font-medium">Created</th>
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
                    <Select value={t.status} onValueChange={(v) => updateStatus(t, v)}>
                      <SelectTrigger data-testid={`admin-todo-status-${t.id}`} className="h-8 w-32 bg-[#0A0A0A] border-white/10 text-white text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-[#141414] border-white/10 text-white">
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="completed">Completed</SelectItem>
                      </SelectContent>
                    </Select>
                  </td>
                  <td className="px-6 py-4 text-zinc-500 text-xs">
                    {t.due_date ? format(new Date(t.due_date), "MMM dd, yyyy") : "—"}
                  </td>
                  <td className="px-6 py-4 text-zinc-500 text-xs">
                    {t.created_at ? format(new Date(t.created_at), "MMM dd, yyyy") : "—"}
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
