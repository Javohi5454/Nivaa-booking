"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { CalendarDays, XCircle, Gauge, Wallet, Flame, RefreshCw, TrendingUp, MapPin } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api/client";
import { isAuthenticated } from "@/lib/auth";
import { AdminShell } from "@/src/components/admin/AdminShell";

interface DashboardData {
  bookingsToday: number;
  cancellationsToday: number;
  occupancyRate: number;
  averageCheck: number;
  heatMap: { tableId: string; label: string; bookingCount: number }[];
  series: { date: string; count: number }[];
}

function formatDay(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("ru-RU", { day: "2-digit", month: "short" });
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
                <div>
                  <Flame className="mb-3 h-8 w-8 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">
                    Пока нет данных по столикам за выбранный период
                  </p>
                  <Link
                    href="/admin/floor-plan"
                    className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-card px-5 text-sm font-semibold text-espresso transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <MapPin className="h-4 w-4" /> Открыть планировку
                  </Link>
                </div>
              </div>
            ) : (
              <>
                <div className="mt-6 grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
                  {data.heatMap.map((item) => {
                    const heat = Math.min(item.bookingCount / 10, 1);
                    return (
                      <div
                        key={item.tableId}
                        title={`${item.label} — ${item.bookingCount} броней`}
                        className="group relative rounded-xl border border-border/70 p-3 text-center transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        style={{
                          backgroundColor: `hsl(var(--primary) / ${
                            0.08 + heat * 0.6
                          })`,
                        }}
                      >
                        <div className="truncate text-sm font-medium text-espresso">
                          {item.label}
                        </div>
                        <div className="text-xs text-espresso/70">
                          {item.bookingCount} броней
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-5 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                  <span className="font-medium uppercase tracking-wide">Нагрузка</span>
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="h-3 w-6 rounded"
                      style={{ backgroundColor: "hsl(var(--primary) / 0.1)" }}
                    />
                    Низкая
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="h-3 w-6 rounded"
                      style={{ backgroundColor: "hsl(var(--primary) / 0.4)" }}
                    />
                    Средняя
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="h-3 w-6 rounded"
                      style={{ backgroundColor: "hsl(var(--primary) / 0.7)" }}
                    />
                    Высокая
                  </span>
                </div>
              </>
            )}
          </div>

          <div className="mt-8 rounded-2xl border border-border/70 bg-card p-6 shadow-soft">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-brand-terracotta" />
              <h2 className="font-serif text-[20px] font-semibold leading-[1.2] text-espresso">
                Динамика броней
              </h2>
            </div>
            {data.series.length === 0 ? (
              <div className="mt-6 grid place-items-center rounded-xl border border-dashed border-border py-16 text-center">
                <TrendingUp className="mb-3 h-8 w-8 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  Нет броней за выбранный период
                </p>
              </div>
            ) : (
              <div className="mt-6 flex h-48 items-end gap-1.5 sm:gap-2">
                {data.series.map((point) => {
                  const max = Math.max(...data.series.map((p) => p.count), 1);
                  const height = Math.max((point.count / max) * 100, 3);
                  return (
                    <div
                      key={point.date}
                      className="group flex flex-1 flex-col items-center gap-1.5"
                    >
                      <span className="text-xs font-medium text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100">
                        {point.count}
                      </span>
                      <div
                        title={`${formatDay(point.date)} — ${point.count} броней`}
                        className="w-full rounded-t-md bg-brand-terracotta/70 transition-colors hover:bg-brand-terracotta"
                        style={{ height: `${height}%` }}
                      />
                    </div>
                  );
                })}
              </div>
            )}
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
              {data.series.length > 0 &&
                (data.series.length <= 12
                  ? data.series.map((p) => (
                      <span key={p.date}>{formatDay(p.date)}</span>
                    ))
                  : [
                      data.series[0].date,
                      data.series[Math.floor(data.series.length / 2)].date,
                      data.series[data.series.length - 1].date,
                    ].map((d) => <span key={d}>{formatDay(d)}</span>))}
            </div>
          </div>
        </>
      )}
    </AdminShell>
  );
}
