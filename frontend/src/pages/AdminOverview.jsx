import React, { useEffect, useState } from "react";
import api, { formatApiError } from "@/lib/api";
import AppShell from "@/components/AppShell";
import { toast } from "sonner";
import { Users, ListTodo, Clock, CheckCircle2 } from "lucide-react";

export default function AdminOverview() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get("/admin/stats");
        setStats(data);
      } catch (err) {
        toast.error(formatApiError(err.response?.data?.detail) || "Failed to load stats");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const cards = [
    { label: "Total Users", value: stats?.total_users ?? "—", icon: Users, key: "total_users" },
    { label: "Total Todos", value: stats?.total_todos ?? "—", icon: ListTodo, key: "total_todos" },
    { label: "Pending", value: stats?.pending_todos ?? "—", icon: Clock, key: "pending_todos" },
    { label: "Completed", value: stats?.completed_todos ?? "—", icon: CheckCircle2, key: "completed_todos" },
  ];

  return (
    <AppShell>
      <div className="space-y-10" data-testid="admin-overview">
        <header>
          <div className="text-xs uppercase tracking-[0.25em] text-zinc-500">Admin Console</div>
          <h1 className="font-display font-black text-4xl sm:text-5xl tracking-tight mt-2">Overview</h1>
          <p className="text-zinc-500 mt-2 text-sm">High-level metrics across the entire workspace.</p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {cards.map((c) => (
            <div
              key={c.key}
              data-testid={`stat-${c.key}`}
              className="p-6 rounded-md border border-white/10 bg-[#141414] hover:border-white/20 transition-all"
            >
              <div className="flex items-center justify-between">
                <div className="text-xs uppercase tracking-[0.25em] text-zinc-500">{c.label}</div>
                <c.icon className="w-4 h-4 text-zinc-600" />
              </div>
              <div className="font-display font-black text-5xl tracking-tight mt-4">
                {loading ? "…" : c.value}
              </div>
            </div>
          ))}
        </div>

        <div className="p-8 rounded-md border border-white/10 bg-gradient-to-br from-[#141414] to-[#0A0A0A]">
          <div className="text-xs uppercase tracking-[0.25em] text-zinc-500">Admin Tools</div>
          <h2 className="font-display font-black text-3xl tracking-tight mt-3">Manage users and todos</h2>
          <p className="text-zinc-500 mt-2 max-w-xl">
            Use the sidebar to access user management (CRUD) and global todo oversight. Admins can edit any todo and reassign roles.
          </p>
        </div>
      </div>
    </AppShell>
  );
}
