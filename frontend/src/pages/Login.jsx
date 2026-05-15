import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { formatApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

const HERO = "https://images.unsplash.com/photo-1526289034009-0240ddb68ce3?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzMzN8MHwxfHNlYXJjaHwxfHxkYXJrJTIwYWJzdHJhY3QlMjBzbGVlayUyMGdlb21ldHJpY3xlbnwwfHx8fDE3Nzg4NjE0MDF8MA&ixlib=rb-4.1.0&q=85";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const u = await login(email.trim().toLowerCase(), password);
      toast.success(`Welcome back, ${u.name}`);
      const dest = u.role === "admin" ? "/admin" : (location.state?.from?.pathname || "/dashboard");
      navigate(dest, { replace: true });
    } catch (err) {
      const msg = formatApiError(err.response?.data?.detail) || err.message || "Login failed";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-white grid grid-cols-1 lg:grid-cols-2">
      {/* Hero */}
      <div className="hidden lg:block relative overflow-hidden border-r border-white/10">
        <img src={HERO} alt="" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-br from-black/95 via-black/70 to-black/40" />
        <div className="relative z-10 h-full flex flex-col justify-between p-12">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-md bg-white text-black flex items-center justify-center font-display font-black">T</div>
            <span className="font-display font-black tracking-tight text-lg">TASKFORGE</span>
          </div>
          <div className="max-w-md">
            <div className="text-xs uppercase tracking-[0.3em] text-zinc-400 mb-4">No-fluff productivity</div>
            <h1 className="font-display font-black text-4xl lg:text-6xl tracking-tight leading-[1.05]">
              Less noise.<br />
              <span className="text-zinc-500">More done.</span>
            </h1>
            <p className="text-zinc-400 mt-6 leading-relaxed max-w-sm">
              A sharp, dark-mode todo workspace with role-based admin controls. Built for teams that prefer signal over decoration.
            </p>
          </div>
          <div className="text-[10px] uppercase tracking-[0.3em] text-zinc-600">© Taskforge / 2026</div>
        </div>
      </div>

      {/* Form */}
      <div className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <div className="w-8 h-8 rounded-md bg-white text-black flex items-center justify-center font-display font-black">T</div>
            <span className="font-display font-black tracking-tight">TASKFORGE</span>
          </div>
          <div className="text-xs uppercase tracking-[0.3em] text-zinc-500 mb-4">Welcome back</div>
          <h2 className="font-display font-black text-3xl sm:text-4xl tracking-tight">Sign in to your account</h2>
          <p className="text-zinc-500 mt-3">Use your email and password to continue.</p>

          <form onSubmit={onSubmit} className="mt-10 space-y-5">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-xs uppercase tracking-[0.2em] text-zinc-500">Email</Label>
              <Input
                id="email"
                data-testid="login-email-input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                className="bg-[#0A0A0A] border-white/10 text-white h-11 focus-visible:ring-1 focus-visible:ring-white focus-visible:border-white"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="text-xs uppercase tracking-[0.2em] text-zinc-500">Password</Label>
              <Input
                id="password"
                data-testid="login-password-input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="bg-[#0A0A0A] border-white/10 text-white h-11 focus-visible:ring-1 focus-visible:ring-white focus-visible:border-white"
              />
            </div>

            {error && (
              <div data-testid="login-error-message" className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-md px-3 py-2">
                {error}
              </div>
            )}

            <Button
              type="submit"
              data-testid="login-submit-button"
              disabled={loading}
              className="w-full h-11 bg-white text-black hover:bg-zinc-200 font-medium"
            >
              {loading ? "Signing in…" : "Sign in"}
            </Button>
          </form>

          <div className="mt-8 text-sm text-zinc-500">
            Don't have an account?{" "}
            <Link to="/register" data-testid="goto-register-link" className="text-white underline-offset-4 hover:underline">
              Create one
            </Link>
          </div>

          <div className="mt-10 p-4 rounded-md border border-white/10 bg-white/[0.02]">
            <div className="text-[10px] uppercase tracking-[0.25em] text-zinc-500 mb-2">Admin demo</div>
            <div className="text-xs text-zinc-400 font-mono">admin@todoapp.com / Admin@123</div>
          </div>
        </div>
      </div>
    </div>
  );
}
