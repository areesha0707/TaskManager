import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { formatApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

const HERO = "https://images.unsplash.com/photo-1526289034009-0240ddb68ce3?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjAzMzN8MHwxfHNlYXJjaHwxfHxkYXJrJTIwYWJzdHJhY3QlMjBzbGVlayUyMGdlb21ldHJpY3xlbnwwfHx8fDE3Nzg4NjE0MDF8MA&ixlib=rb-4.1.0&q=85";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }
    setLoading(true);
    try {
      const u = await register(name.trim(), email.trim().toLowerCase(), password);
      toast.success(`Account created. Welcome, ${u.name}.`);
      navigate(u.role === "admin" ? "/admin" : "/dashboard", { replace: true });
    } catch (err) {
      const msg = formatApiError(err.response?.data?.detail) || err.message || "Sign-up failed";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-white grid grid-cols-1 lg:grid-cols-2">
      <div className="hidden lg:block relative overflow-hidden border-r border-white/10">
        <img src={HERO} alt="" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-br from-black/95 via-black/70 to-black/40" />
        <div className="relative z-10 h-full flex flex-col justify-between p-12">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-md bg-white text-black flex items-center justify-center font-display font-black">T</div>
            <span className="font-display font-black tracking-tight text-lg">TASKFORGE</span>
          </div>
          <div className="max-w-md">
            <div className="text-xs uppercase tracking-[0.3em] text-zinc-400 mb-4">Start in seconds</div>
            <h1 className="font-display font-black text-4xl lg:text-6xl tracking-tight leading-[1.05]">
              Build the habit.<br />
              <span className="text-zinc-500">Ship the work.</span>
            </h1>
          </div>
          <div className="text-[10px] uppercase tracking-[0.3em] text-zinc-600">© Taskforge / 2026</div>
        </div>
      </div>

      <div className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <div className="w-8 h-8 rounded-md bg-white text-black flex items-center justify-center font-display font-black">T</div>
            <span className="font-display font-black tracking-tight">TASKFORGE</span>
          </div>
          <div className="text-xs uppercase tracking-[0.3em] text-zinc-500 mb-4">Create account</div>
          <h2 className="font-display font-black text-3xl sm:text-4xl tracking-tight">Join the workspace</h2>
          <p className="text-zinc-500 mt-3">A free account, ready in seconds.</p>

          <form onSubmit={onSubmit} className="mt-10 space-y-5">
            <div className="space-y-2">
              <Label htmlFor="name" className="text-xs uppercase tracking-[0.2em] text-zinc-500">Name</Label>
              <Input
                id="name"
                data-testid="register-name-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jane Doe"
                required
                className="bg-[#0A0A0A] border-white/10 text-white h-11 focus-visible:ring-1 focus-visible:ring-white focus-visible:border-white"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email" className="text-xs uppercase tracking-[0.2em] text-zinc-500">Email</Label>
              <Input
                id="email"
                data-testid="register-email-input"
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
                data-testid="register-password-input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 6 characters"
                required
                className="bg-[#0A0A0A] border-white/10 text-white h-11 focus-visible:ring-1 focus-visible:ring-white focus-visible:border-white"
              />
            </div>

            {error && (
              <div data-testid="register-error-message" className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-md px-3 py-2">
                {error}
              </div>
            )}

            <Button
              type="submit"
              data-testid="register-submit-button"
              disabled={loading}
              className="w-full h-11 bg-white text-black hover:bg-zinc-200 font-medium"
            >
              {loading ? "Creating account…" : "Create account"}
            </Button>
          </form>

          <div className="mt-8 text-sm text-zinc-500">
            Already have an account?{" "}
            <Link to="/login" data-testid="goto-login-link" className="text-white underline-offset-4 hover:underline">
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
