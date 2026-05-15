import React, { useEffect, useState } from "react";
import api, { formatApiError } from "@/lib/api";
import AppShell from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Pencil, Trash2, ShieldCheck, User as UserIcon } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { format } from "date-fns";

export default function AdminUsers() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: "", role: "user", password: "" });
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/admin/users");
      setUsers(data);
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || "Failed to load users");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const openEdit = (u) => {
    setEditing(u);
    setForm({ name: u.name, role: u.role, password: "" });
  };

  const submitEdit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { name: form.name.trim(), role: form.role };
      if (form.password) payload.password = form.password;
      await api.put(`/admin/users/${editing.id}`, payload);
      toast.success("User updated");
      setEditing(null);
      await load();
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || "Update failed");
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    try {
      await api.delete(`/admin/users/${deleteTarget.id}`);
      toast.success("User deleted");
      setDeleteTarget(null);
      await load();
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || "Delete failed");
    }
  };

  return (
    <AppShell>
      <div className="space-y-10" data-testid="admin-users-page">
        <header>
          <div className="text-xs uppercase tracking-[0.25em] text-zinc-500">User Management</div>
          <h1 className="font-display font-black text-4xl sm:text-5xl tracking-tight mt-2">Users</h1>
          <p className="text-zinc-500 mt-2 text-sm">Manage roles, reset passwords, and remove accounts.</p>
        </header>

        <div className="overflow-hidden border border-white/10 rounded-md">
          <table className="w-full text-sm" data-testid="users-table">
            <thead>
              <tr className="border-b border-white/10 bg-white/[0.02]">
                <th className="px-6 py-4 text-left text-[10px] uppercase tracking-[0.25em] text-zinc-500 font-medium">User</th>
                <th className="px-6 py-4 text-left text-[10px] uppercase tracking-[0.25em] text-zinc-500 font-medium">Email</th>
                <th className="px-6 py-4 text-left text-[10px] uppercase tracking-[0.25em] text-zinc-500 font-medium">Role</th>
                <th className="px-6 py-4 text-left text-[10px] uppercase tracking-[0.25em] text-zinc-500 font-medium">Joined</th>
                <th className="px-6 py-4 text-right text-[10px] uppercase tracking-[0.25em] text-zinc-500 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr><td colSpan={5} className="px-6 py-12 text-center text-zinc-500 uppercase tracking-[0.25em] text-xs">Loading…</td></tr>
              )}
              {!loading && users.length === 0 && (
                <tr><td colSpan={5} className="px-6 py-12 text-center text-zinc-500">No users found.</td></tr>
              )}
              {!loading && users.map((u) => (
                <tr key={u.id} data-testid={`user-row-${u.id}`} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors">
                  <td className="px-6 py-4 font-medium text-white">{u.name}</td>
                  <td className="px-6 py-4 text-zinc-400">{u.email}</td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.25em] px-2 py-1 rounded-sm ${
                      u.role === "admin"
                        ? "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                        : "bg-white/5 text-zinc-400 border border-white/10"
                    }`}>
                      {u.role === "admin" ? <ShieldCheck className="w-3 h-3" /> : <UserIcon className="w-3 h-3" />}
                      {u.role}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-zinc-500 text-xs">
                    {u.created_at ? format(new Date(u.created_at), "MMM dd, yyyy") : "—"}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => openEdit(u)}
                      data-testid={`edit-user-${u.id}`}
                      className="text-zinc-400 hover:text-white hover:bg-white/5"
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                    {u.id !== me?.id && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setDeleteTarget(u)}
                        data-testid={`delete-user-${u.id}`}
                        className="text-zinc-400 hover:text-red-400 hover:bg-red-500/10"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="bg-[#141414] border-white/10 text-white">
          <DialogHeader>
            <DialogTitle className="font-display font-black text-2xl tracking-tight">Edit User</DialogTitle>
          </DialogHeader>
          {editing && (
            <form onSubmit={submitEdit} className="space-y-4 mt-2">
              <div className="space-y-2">
                <Label className="text-xs uppercase tracking-[0.2em] text-zinc-500">Email (read-only)</Label>
                <Input value={editing.email} disabled className="bg-[#0A0A0A] border-white/10 text-zinc-500 h-11" />
              </div>
              <div className="space-y-2">
                <Label className="text-xs uppercase tracking-[0.2em] text-zinc-500">Name</Label>
                <Input
                  data-testid="edit-user-name-input"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="bg-[#0A0A0A] border-white/10 text-white h-11 focus-visible:ring-1 focus-visible:ring-white"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-xs uppercase tracking-[0.2em] text-zinc-500">Role</Label>
                <Select value={form.role} onValueChange={(v) => setForm({ ...form, role: v })}>
                  <SelectTrigger data-testid="edit-user-role-select" className="bg-[#0A0A0A] border-white/10 text-white h-11">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-[#141414] border-white/10 text-white">
                    <SelectItem value="user">User</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="text-xs uppercase tracking-[0.2em] text-zinc-500">New Password (optional)</Label>
                <Input
                  data-testid="edit-user-password-input"
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Leave blank to keep current"
                  className="bg-[#0A0A0A] border-white/10 text-white h-11 focus-visible:ring-1 focus-visible:ring-white"
                />
              </div>
              <DialogFooter className="pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditing(null)}
                  className="bg-transparent border-white/10 text-white hover:bg-white/5 hover:text-white"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={saving}
                  data-testid="edit-user-save-button"
                  className="bg-white text-black hover:bg-zinc-200 font-medium"
                >
                  {saving ? "Saving…" : "Save Changes"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent className="bg-[#141414] border-white/10 text-white">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display font-black tracking-tight">Delete user?</AlertDialogTitle>
            <AlertDialogDescription className="text-zinc-400">
              {deleteTarget?.email} and all their todos will be permanently deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-transparent border-white/10 text-white hover:bg-white/5 hover:text-white">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-red-500 text-white hover:bg-red-600" data-testid="delete-user-confirm">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppShell>
  );
}
