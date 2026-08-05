"use client";

import { useState, useEffect, useCallback } from "react";
import { apiFetch, ApiError } from "@/lib/api/client";
import { isAuthenticated } from "@/lib/auth";

interface DashboardData {
  bookingsToday: number;
  cancellationsToday: number;
  occupancyRate: number;
  averageCheck: number;
  heatMap: { tableId: string; bookingCount: number }[];
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [from, setFrom] = useState(() => {
    const d = new Date(); d.setDate(d.getDate() - 30);
    return d.toISOString().slice(0, 10);
  });
  const [to, setTo] = useState(() => new Date().toISOString().slice(0, 10));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchDashboard = useCallback(async () => {
    if (!isAuthenticated()) {
      setError("Необходимо авторизоваться. Добавьте токен в localStorage (nivaa_access_token)");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const result = await apiFetch<DashboardData>("/analytics/dashboard", {
        params: { from: `${from}T00:00:00Z`, to: `${to}T23:59:59Z` }
      });
      setData(result);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => { fetchDashboard(); }, [fetchDashboard]);

  return (
    <main className="min-h-screen bg-background">
      <div className="max-w-6xl mx-auto px-4 py-12">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold text-espresso">Дашборд</h1>
          <div className="flex items-center gap-4">
            <div>
              <label className="block text-xs text-muted-foreground">От</label>
              <input type="date" value={from} onChange={e => setFrom(e.target.value)}
                className="px-3 py-1.5 border border-input rounded-lg text-sm" />
            </div>
            <div>
              <label className="block text-xs text-muted-foreground">До</label>
              <input type="date" value={to} onChange={e => setTo(e.target.value)}
                className="px-3 py-1.5 border border-input rounded-lg text-sm" />
            </div>
            <button onClick={fetchDashboard} disabled={loading}
              className="bg-brand-terracotta text-white px-4 py-2 rounded-lg text-sm hover:bg-brand-terracotta-dark disabled:opacity-50 mt-4">
              {loading ? "..." : "Обновить"}
            </button>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">{error}</div>
        )}

        {data && (
          <>
            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
              <div className="bg-card rounded-xl shadow-soft p-6">
                <div className="text-sm text-muted-foreground mb-1">Бронирований сегодня</div>
                <div className="text-3xl font-bold text-espresso">{data.bookingsToday}</div>
              </div>
              <div className="bg-card rounded-xl shadow-soft p-6">
                <div className="text-sm text-muted-foreground mb-1">Отмен сегодня</div>
                <div className="text-3xl font-bold text-red-600">{data.cancellationsToday}</div>
              </div>
              <div className="bg-card rounded-xl shadow-soft p-6">
                <div className="text-sm text-muted-foreground mb-1">Загрузка</div>
                <div className="text-3xl font-bold text-espresso">{data.occupancyRate}%</div>
              </div>
              <div className="bg-card rounded-xl shadow-soft p-6">
                <div className="text-sm text-muted-foreground mb-1">Средний чек</div>
                <div className="text-3xl font-bold text-espresso">{data.averageCheck.toLocaleString()} сум</div>
              </div>
            </div>

            {/* Heat Map */}
            <div className="bg-card rounded-xl shadow-soft p-6">
              <h2 className="text-lg font-semibold mb-4">Тепловая карта столов</h2>
              {data.heatMap.length === 0 ? (
                <p className="text-muted-foreground">Нет данных</p>
              ) : (
                <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-3">
                  {data.heatMap.map(item => {
                    const intensity = Math.min(item.bookingCount / 10, 1);
                    const bg = `rgba(239, 68, 68, ${intensity})`;
                    return (
                      <div key={item.tableId}
                        className="p-3 rounded-lg text-center text-sm font-medium text-espresso border"
                        style={{ backgroundColor: bg }}>
                        <div className="truncate">{item.tableId.slice(0, 6)}</div>
                        <div className="text-xs text-muted-foreground">{item.bookingCount} броней</div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}

        {!data && !loading && !error && (
          <div className="text-center py-12 text-muted-foreground">Загрузите данные</div>
        )}
      </div>
    </main>
  );
}
