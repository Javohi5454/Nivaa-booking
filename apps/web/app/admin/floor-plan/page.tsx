"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { apiFetch, ApiError } from "@/lib/api/client";
import { isAuthenticated } from "@/lib/auth";

interface TableItem {
  id: string; label: string;
  shape: "RECTANGLE" | "CIRCLE" | "OVAL" | "CUSTOM";
  status: string; x: number; y: number; width: number; height: number;
  rotation: number; capacityMin: number; capacityMax: number; zoneId: string;
}

interface LayoutData {
  restaurantId: string; layoutVersion: number; tables: TableItem[];
}

export default function FloorPlanPage() {
  const [layout, setLayout] = useState<LayoutData | null>(null);
  const [restaurantId, setRestaurantId] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [dragId, setDragId] = useState<string | null>(null);
  const drag = useRef<{ sx: number; sy: number; ox: number; oy: number } | null>(null);
  const [version, setVersion] = useState(1);

  const fetchLayout = useCallback(async () => {
    if (!restaurantId) return;
    if (!isAuthenticated()) { setError("Требуется токен"); return; }
    setLoading(true); setError("");
    try {
      const r = await apiFetch<LayoutData>(`/admin/restaurants/${restaurantId}/layout`);
      setLayout(r); setVersion(r.layoutVersion);
    } catch (e) { setError(e instanceof ApiError ? e.message : "Failed"); }
    finally { setLoading(false); }
  }, [restaurantId]);

  // Auto-load layout when restaurantId changes
  useEffect(() => {
    if (restaurantId) fetchLayout();
  }, [restaurantId, fetchLayout]);

  const pd = useCallback((e: React.PointerEvent, t: TableItem) => {
    if (!layout) return;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    setDragId(t.id);
    drag.current = { sx: e.clientX, sy: e.clientY, ox: t.x, oy: t.y };
  }, [layout]);

  const pm = useCallback((e: React.PointerEvent) => {
    if (!dragId || !drag.current || !layout) return;
    setLayout(p => p ? { ...p, tables: p.tables.map(t =>
      t.id === dragId ? { ...t, x: drag.current!.ox + e.clientX - drag.current!.sx, y: drag.current!.oy + e.clientY - drag.current!.sy } : t
    ) } : p);
  }, [dragId, layout]);

  const pu = useCallback(() => { setDragId(null); drag.current = null; }, []);

  const save = useCallback(async () => {
    if (!layout) return;
    setSaving(true); setError("");
    try {
      const r = await apiFetch<{ success: boolean; version: number }>(
        `/admin/restaurants/${layout.restaurantId}/layout`,
        { method: "PUT", body: JSON.stringify({ version, tables: layout.tables }) }
      );
      setVersion(r.version);
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) {
        setError("Конфликт! Кто-то изменил планировку. Обновите страницу.");
        await fetchLayout();
      } else { setError(e instanceof ApiError ? e.message : "Save failed"); }
    } finally { setSaving(false); }
  }, [layout, version, fetchLayout]);

  return (
    <main className="min-h-screen bg-background" onPointerMove={pm} onPointerUp={pu}>
      <div className="max-w-6xl mx-auto px-4 py-12">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold text-espresso">Планировка</h1>
          <div className="flex items-center gap-4">
            <input value={restaurantId} onChange={e => setRestaurantId(e.target.value)}
              className="px-3 py-1.5 border border-input rounded-lg text-sm w-72" placeholder="ID ресторана" />
            <button onClick={fetchLayout} disabled={loading || !restaurantId}
              className="bg-brand-terracotta text-white px-4 py-2 rounded-lg text-sm hover:bg-brand-terracotta-dark disabled:opacity-50">{loading ? "..." : "Загрузить"}</button>
            {layout && <button onClick={save} disabled={saving}
              className="bg-brand-terracotta text-white px-6 py-2 rounded-lg text-sm hover:bg-brand-terracotta-dark disabled:opacity-50">{saving ? "..." : `Сохранить (v${version})`}</button>}
          </div>
        </div>
        {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">{error}<button onClick={() => setError("")} className="float-right">&times;</button></div>}
        {layout ? (
          <div className="bg-card rounded-xl shadow-soft p-6">
            <div className="relative w-full h-[600px] border-2 border-border rounded-lg overflow-hidden"
              style={{
                backgroundImage: "linear-gradient(rgba(0,0,0,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(0,0,0,0.05) 1px, transparent 1px)",
                backgroundSize: "40px 40px"
              }}>
              {layout.tables.map(t => {
                const dragging = dragId === t.id;
                return (
                  <div key={t.id} onPointerDown={e => pd(e, t)}
                    style={{
                      position: "absolute", left: t.x, top: t.y, width: t.width, height: t.height,
                      transform: `rotate(${t.rotation}deg)`, cursor: dragging ? "grabbing" : "grab",
                      touchAction: "none", zIndex: dragging ? 10 : 1, opacity: dragging ? 0.8 : 1
                    }}
                    className={`rounded-lg border-2 flex items-center justify-center text-xs font-bold select-none ${dragging ? "shadow-lg border-blue-500" : "shadow border-border hover:border-brand-terracotta"} ${t.shape === "CIRCLE" ? "rounded-full" : t.shape === "OVAL" ? "rounded-2xl" : ""}`}>
                    <div className="text-center pointer-events-none">
                      <div>{t.label}</div>
                      <div className="text-xs text-muted-foreground">{t.capacityMin}-{t.capacityMax}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : !loading && !error && <div className="text-center py-12 text-muted-foreground">Введите ID ресторана и нажмите Загрузить</div>}
      </div>
    </main>
  );
}
