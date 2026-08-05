"use client";

import { useState } from "react";
import { apiFetch, ApiError } from "@/lib/api/client";
import { setTokens } from "@/lib/auth";

export default function AdminLoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const login = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await apiFetch<{ accessToken: string; refreshToken: string }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      setTokens(res.accessToken, res.refreshToken);
      window.location.href = "/admin/dashboard";
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-background flex items-center justify-center">
      <div className="max-w-sm w-full bg-card rounded-xl shadow-soft p-8">
        <h1 className="text-2xl font-bold text-espresso mb-6">Вход в панель</h1>
        {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4">{error}</div>}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground mb-1">Email</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)}
              className="w-full px-3 py-2 border border-input rounded-lg" placeholder="admin@demo.uz" />
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground mb-1">Пароль</label>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)}
              className="w-full px-3 py-2 border border-input rounded-lg" />
          </div>
          <button onClick={login} disabled={loading || !email || !password}
            className="w-full bg-brand-terracotta text-white py-3 rounded-lg hover:bg-brand-terracotta-dark disabled:opacity-50">
            {loading ? "Вход..." : "Войти"}
          </button>
        </div>
      </div>
    </main>
  );
}
