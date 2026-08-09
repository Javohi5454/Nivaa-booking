"use client";

import { useState, useEffect, useCallback } from "react";
import { CalendarDays, XCircle, Gauge, Wallet, Flame, RefreshCw } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api/client";
import { isAuthenticated } from "@/lib/auth";
import { AdminShell } from "@/src/components/admin/AdminShell";

interface DashboardData {
  bookingsToday: number;
  cancellationsToday: number;
  occupancyRate: number;
  averageCheck: number;
  heatMap: { tableId: string; bookingCount: number }[];
}

const inputClass =
  "h-10 rounded-xl border border-input bg-card px-3 text-sm outline-none ring-offset-background focus-visible:ring-2 focus-visible:ring-ring";

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [from, setFrom] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().slice(0, 10);
  });
  const [to, setTo] = useState(() => new Date().toISOString().slice(0, 10));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDashboard = useCallback(async () => {
    if (!isAuthenticated()) {
      setError("Необходимо авторизоваться — войдите в панель.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const result = await apiFetch<DashboardData>("/analytics/dashboard", {
        params: { from: `${from}T00:00:00Z`, to: `${to}T23:59:59Z` },
      });
      setData(result);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Не удалось загрузить дашборд");
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    void fetchDashboard();
  }, [fetchDashboard]);

  const kpis = [
    { label: "Бронирований сегодня", value: data ? String(data.bookingsToday) : "—", icon: CalendarDays, tone: "text-brand-terracotta" },
    { label: "Отмен сегодня", value: data ? String(data.cancellationsToday) : "—", icon: XCircle, tone: "text-destructive" },
    { label: "Загрузка зала", value: data ? `${data.occupancyRate}%` : "—", icon: Gauge, tone: "text-brand-gold" },
    { label: "Средний чек", value: data ? `${data.averageCheck.toLocaleString("ru-RU")} сум` : "—", icon: Wallet, tone: "text-brand-espresso" },
  ];

  return (
    <AdminShell>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-[31px] font-semibold leading-[1.1] text-espresso">Дашборд</h1>
          <p className="mt-1 text-sm text-muted-foreground">Сводка по бронированиям за выбранный период</p>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">От</label>
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={inputClass} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">До</label>
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={inputClass} />
          </div>
          <button
            onClick={() => void fetchDashboard()}
            disabled={loading}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-brand-terracotta px-4 text-sm font-semibold text-cream transition-colors hover:bg-brand-terracotta-dark disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <RefreshCw className="h-4 w-4" /> {loading ? "Загрузка..." : "Обновить"}
          </button>
        </div>
      </div>

      {error && (
        <div className="mt-6 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive" role="alert">
          {error}
        </div>
      )}

      {loading && !data ? (
        <div className="mt-8 space-y-6">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-32 animate-pulse rounded-2xl border border-border/60 bg-card" />
            ))}
          </div>
          <div className="h-64 animate-pulse rounded-2xl border border-border/60 bg-card" />
        </div>
      ) : null}

      {data && (
        <>
          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
            {kpis.map((k) => (
              <div key={k.label} className="rounded-2xl border border-border/70 bg-card p-6 shadow-soft">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <k.icon className={`h-4 w-4 ${k.tone}`} /> {k.label}
                </div>
                <div className="mt-3 font-serif text-[31px] font-semibold leading-none text-espresso">
                  {k.value}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 rounded-2xl border border-border/70 bg-card p-6 shadow-soft">
            <div className="flex items-center gap-2">
              <Flame className="h-4 w-4 text-brand-terracotta" />
              <h2 className="font-serif text-[20px] font-semibold leading-[1.2] text-espresso">
                Тепловая карта столов
              </h2>
            </div>
            {data.heatMap.length === 0 ? (
              <div className="mt-6 grid place-items-center rounded-xl border border-dashed border-border py-16 text-center">
                <Flame className="mb-3 h-8 w-8 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  Пока нет данных по столикам за выбранный период
                </p>
              </div>
            ) : (
              <div className="mt-6 grid grid-cols-4 gap-3 sm:grid-cols-6 md:grid-cols-8">
                {data.heatMap.map((item) => {
                  const heat = Math.min(item.bookingCount / 10, 1);
                  return (
                    <div
                      key={item.tableId}
                      className="rounded-xl border border-border/70 p-3 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      style={{
                        backgroundColor: `hsl(var(--primary) / ${
                          0.08 + heat * 0.85
                        })`,
                      }}
                    >
                      <div className="truncate text-sm font-medium text-espresso">
                        {item.tableId.slice(0, 6)}
                      </div>
                      <div className="text-xs text-espresso/70">{item.bookingCount} броней</div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </AdminShell>
  );
}
