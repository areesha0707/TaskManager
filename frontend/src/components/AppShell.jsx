import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { LogOut, CheckSquare, Users, ListTodo, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AppShell({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const isAdmin = user?.role === "admin";

  const navItems = isAdmin
    ? [
        { to: "/admin", label: "Overview", icon: ShieldCheck, end: true },
        { to: "/admin/users", label: "Users", icon: Users },
        { to: "/admin/todos", label: "All Todos", icon: ListTodo },
      ]
    : [{ to: "/dashboard", label: "My Todos", icon: CheckSquare, end: true }];

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-white flex">
      {/* Sidebar */}
      <aside className="hidden md:flex w-64 flex-col border-r border-white/10 bg-[#0A0A0A] sticky top-0 h-screen">
        <div className="px-6 py-7 border-b border-white/10">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-md bg-white text-black flex items-center justify-center font-display font-black">T</div>
            <div>
              <div className="font-display font-black text-lg leading-none">TASKFORGE</div>
              <div className="text-[10px] uppercase tracking-[0.25em] text-zinc-500 mt-1">
                {isAdmin ? "Admin Console" : "Workspace"}
              </div>
            </div>
          </div>
        </div>
        <nav className="flex-1 px-3 py-6 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              data-testid={`nav-${item.label.toLowerCase().replace(/\s+/g, "-")}`}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-md text-sm transition-all ${
                  isActive
                    ? "bg-white text-black font-medium"
                    : "text-zinc-400 hover:text-white hover:bg-white/5"
                }`
              }
            >
              <item.icon className="w-4 h-4" />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="px-3 py-4 border-t border-white/10">
          <div className="px-3 py-2">
            <div className="text-xs text-zinc-500 uppercase tracking-[0.2em]">Signed in</div>
            <div className="text-sm text-white mt-1 truncate" data-testid="signed-in-email">{user?.email}</div>
            <div className="text-[10px] text-zinc-500 mt-0.5 uppercase tracking-widest">{user?.role}</div>
          </div>
          <Button
            data-testid="logout-button"
            onClick={handleLogout}
            variant="outline"
            className="w-full mt-2 bg-transparent border-white/10 text-white hover:bg-white/5 hover:text-white"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>
      </aside>

      {/* Mobile topbar */}
      <div className="md:hidden fixed top-0 inset-x-0 z-40 bg-black/70 backdrop-blur-xl border-b border-white/10 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-md bg-white text-black flex items-center justify-center font-display font-black text-sm">T</div>
          <span className="font-display font-black tracking-tight">TASKFORGE</span>
        </div>
        <Button
          data-testid="logout-button-mobile"
          onClick={handleLogout}
          variant="ghost"
          size="sm"
          className="text-zinc-300 hover:bg-white/5"
        >
          <LogOut className="w-4 h-4" />
        </Button>
      </div>

      {/* Main */}
      <main className="flex-1 min-w-0 pt-16 md:pt-0">
        {/* Mobile nav scroller */}
        <div className="md:hidden px-4 py-3 border-b border-white/10 flex gap-2 overflow-x-auto">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex items-center gap-2 px-3 py-1.5 rounded-md text-xs whitespace-nowrap ${
                  isActive ? "bg-white text-black" : "bg-white/5 text-zinc-300"
                }`
              }
            >
              <item.icon className="w-3.5 h-3.5" />
              {item.label}
            </NavLink>
          ))}
        </div>
        <div className="p-6 md:p-10 max-w-7xl mx-auto">{children}</div>
      </main>
    </div>
  );
}
