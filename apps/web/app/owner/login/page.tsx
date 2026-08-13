"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ApiError, apiFetch } from "@/lib/api/client";
import { clearTokens, setTokens } from "@/lib/auth";
import { BrandMark } from "@/src/components/site/BrandMark";

interface OwnerMe {
  restaurantId: string;
  restaurantName: string;
  role: "OWNER" | "ADMIN";
}

const inputClass =
  "h-11 w-full rounded-xl border border-input bg-card px-3 text-sm outline-none ring-offset-background placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring";

export default function OwnerLoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [shake, setShake] = useState(0);
  const reduce = useReducedMotion();

  const login = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await apiFetch<{ accessToken: string; refreshToken: string }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      setTokens(res.accessToken, res.refreshToken);
      await apiFetch<OwnerMe>("/owner/me");
      window.location.href = "/owner";
    } catch (err) {
      clearTokens();
      const accessDenied = err instanceof ApiError && err.status === 403;
      setError(
        accessDenied
          ? "У этого аккаунта нет доступа к панели ресторана."
          : "Неверный email или пароль — проверьте данные или обратитесь к администратору."
      );
      setShake((value) => value + 1);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-background">
      <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-brand-copper/20 blur-3xl" />
      <div className="pointer-events-none absolute -left-28 bottom-0 h-80 w-80 rounded-full bg-brand-violet/20 blur-3xl" />
      <header className="relative z-10 border-b border-border/60 bg-card/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <BrandMark />
          <Link
            href="/"
            className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            На сайт
          </Link>
        </div>
      </header>
      <main className="relative z-10 mx-auto flex w-full max-w-md flex-1 items-center px-4 py-12">
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 16 }}
          animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0 }}
          transition={reduce ? { duration: 0.15 } : { duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          className="w-full"
        >
          <motion.div
            animate={reduce || shake === 0 ? undefined : { x: [0, -6, 6, -4, 4, 0] }}
            transition={{ duration: 0.3 }}
            className="w-full rounded-2xl border border-border/70 bg-card p-8 shadow-soft"
          >
            <h1 className="font-serif text-[25px] font-semibold leading-[1.2] text-brand-ink">
              Вход для владельца
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Управление бронями и операционной сводкой ресторана
            </p>
            {error && (
              <div
                className="mt-4 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
                role="alert"
              >
                {error}
              </div>
            )}
            <form
              className="mt-6 space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                void login();
              }}
            >
              <div>
                <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-foreground">
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  enterKeyHint="next"
                  className={inputClass}
                  placeholder="owner@restaurant.local"
                />
              </div>
              <div>
                <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-foreground">
                  Пароль
                </label>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  enterKeyHint="go"
                  className={inputClass}
                  placeholder="••••••••"
                />
              </div>
              <button
                type="submit"
                disabled={loading || !email || !password}
                className="w-full rounded-xl bg-brand-copper py-3 text-sm font-semibold text-brand-shell shadow-soft transition-colors hover:bg-brand-copper-dark disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {loading ? "Входим..." : "Войти"}
              </button>
            </form>
          </motion.div>
        </motion.div>
      </main>
    </div>
  );
}
