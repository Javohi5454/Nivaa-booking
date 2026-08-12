"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { Save, Check, TriangleAlert, Map as MapIcon } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api/client";
import { isAuthenticated } from "@/lib/auth";
import { useQuery } from "@tanstack/react-query";
import { AdminShell } from "@/src/components/admin/AdminShell";
import type { Restaurant } from "@/lib/api/types";
import { cn } from "@/lib/utils";

interface TableItem {
  id: string;
  label: string;
  shape: "RECTANGLE" | "CIRCLE" | "OVAL" | "CUSTOM";
  status: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  capacityMin: number;
  capacityMax: number;
  zoneId: string;
}

interface LayoutData {
  restaurantId: string;
  layoutVersion: number;
  tables: TableItem[];
}

type SaveState = "saved" | "dirty" | "conflict" | "saving";

const inputClass =
  "h-10 rounded-xl border border-input bg-card px-3 text-sm outline-none ring-offset-background focus-visible:ring-2 focus-visible:ring-ring";

function shapeClass(shape: TableItem["shape"]): string {
  if (shape === "CIRCLE") return "rounded-full";
  if (shape === "OVAL") return "rounded-[50%]";
  return "rounded-lg";
}

export default function FloorPlanPage() {
  const [layout, setLayout] = useState<LayoutData | null>(null);
  const [restaurantId, setRestaurantId] = useState("");
  const [restaurantFilter, setRestaurantFilter] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [dragId, setDragId] = useState<string | null>(null);
  const drag = useRef<{ sx: number; sy: number; ox: number; oy: number } | null>(null);

  const { data: restaurants = [] } = useQuery({
    queryKey: ["admin-restaurants"],
    queryFn: () => apiFetch<Restaurant[]>("/restaurants"),
    staleTime: 60_000,
  });

  const fetchLayout = useCallback(async (id: string) => {
    if (!id) return;
    if (!isAuthenticated()) {
      setError("Необходимо авторизоваться — войдите в панель.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const r = await apiFetch<LayoutData>(`/admin/restaurants/${id}/layout`);
      setLayout(r);
      setSaveState("saved");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Не удалось загрузить планировку");
      setLayout(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (restaurantId) void fetchLayout(restaurantId);
  }, [restaurantId, fetchLayout]);

  const selectedName = useMemo(
    () => restaurants.find((r) => r.id === restaurantId)?.name ?? "",
    [restaurants, restaurantId]
  );

  const filteredRestaurants = useMemo(() => {
    const q = restaurantFilter.trim().toLowerCase();
    if (!q) return restaurants;
    return restaurants.filter(
      (r) =>
        r.name?.toLowerCase().includes(q) ||
        r.district?.toLowerCase().includes(q)
    );
  }, [restaurants, restaurantFilter]);

  const onPointerDown = (t: TableItem) => (e: React.PointerEvent) => {
    if (!layout) return;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    setDragId(t.id);
    setSaveState("dirty");
    drag.current = { sx: e.clientX, sy: e.clientY, ox: t.x, oy: t.y };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragId || !drag.current || !layout) return;
    setLayout((p) =>
      p
        ? {
            ...p,
            tables: p.tables.map((t) =>
              t.id === dragId
                ? {
                    ...t,
                    x: drag.current!.ox + e.clientX - drag.current!.sx,
                    y: drag.current!.oy + e.clientY - drag.current!.sy,
                  }
                : t
            ),
          }
        : p
    );
  };

  const onPointerUp = () => {
    setDragId(null);
    drag.current = null;
  };

  const save = async () => {
    if (!layout) return;
    setSaveState("saving");
    setError("");
    try {
      const r = await apiFetch<{ success: boolean; version: number }>(
        `/admin/restaurants/${layout.restaurantId}/layout`,
        { method: "PUT", body: JSON.stringify({ version: layout.layoutVersion, tables: layout.tables }) }
      );
      setLayout((p) => (p ? { ...p, layoutVersion: r.version } : p));
      setSaveState("saved");
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) {
        setSaveState("conflict");
        setError("Планировку изменил кто-то другой. План обновлён — сохраните изменения заново.");
        void fetchLayout(layout.restaurantId);
      } else {
        setError(e instanceof ApiError ? e.message : "Не удалось сохранить");
        setSaveState("dirty");
      }
    }
  };

  const saveIndicator = {
    saved: { node: (<><Check className="h-4 w-4" /> Сохранено</>), cls: "text-brand-espresso bg-brand-gold/10 border-brand-gold/40" },
    dirty: { node: (<><span className="h-2 w-2 rounded-full bg-brand-terracotta" /> Есть несохранённые изменения</>), cls: "text-brand-terracotta-dark bg-brand-sand border-border" },
    saving: { node: (<><span className="h-4 w-4 animate-spin rounded-full border-2 border-brand-terracotta border-t-transparent" /> Сохранение...</>), cls: "text-muted-foreground bg-card border-border" },
    conflict: { node: (<><TriangleAlert className="h-4 w-4" /> Конфликт версии — план обновлён</>), cls: "text-destructive bg-destructive/5 border-destructive/30" },
  }[saveState];

  return (
    <AdminShell>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-[31px] font-semibold leading-[1.1] text-espresso">Планировка зала</h1>
          <p className="mt-1 text-sm text-muted-foreground">Выберите ресторан и перетащите столики по залу</p>
        </div>
        {layout && (
          <div className="flex flex-wrap items-center gap-3">
            <span className={cn("inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium", saveIndicator.cls)}>
              {saveIndicator.node}
            </span>
            <button
              onClick={() => void save()}
              disabled={saveState !== "dirty" && saveState !== "conflict"}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-brand-terracotta px-4 text-sm font-semibold text-cream transition-colors hover:bg-brand-terracotta-dark disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Save className="h-4 w-4" /> Сохранить (v{layout.layoutVersion})
            </button>
          </div>
        )}
      </div>

      <div className="mt-6 flex flex-wrap items-end gap-3">
        <div className="flex-1 sm:flex-none">
          <label className="mb-1 block text-sm font-medium text-muted-foreground">
            Поиск ресторана
          </label>
          <input
            value={restaurantFilter}
            onChange={(e) => setRestaurantFilter(e.target.value)}
            placeholder="Поиск по названию или району..."
            aria-label="Поиск ресторана"
            className={cn(inputClass, "w-full sm:w-64")}
          />
        </div>
        <div className="flex-1 sm:flex-none">
          <label className="mb-1 block text-sm font-medium text-muted-foreground">
            Ресторан
          </label>
          <select
            value={restaurantId}
            onChange={(e) => {
              setRestaurantId(e.target.value);
              setLayout(null);
            }}
            className={cn(inputClass, "min-w-[260px] w-full sm:w-auto")}
          >
            <option value="">Выберите ресторан...</option>
            {filteredRestaurants.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
                {r.district ? ` · ${r.district}` : ""}
              </option>
            ))}
          </select>
        </div>
        {restaurantId && (
          <span className="text-sm text-muted-foreground">
            Редактируете: <span className="font-medium text-espresso">{selectedName}</span>
          </span>
        )}
      </div>

      {error && (
        <div className="mt-4 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <div className="mt-6 h-[480px] animate-pulse rounded-2xl border border-border/60 bg-card" />
      ) : layout ? (
        <div className="mt-6 rounded-2xl border border-border/70 bg-card p-4 shadow-soft">
          <div
            className="relative h-[480px] w-full overflow-hidden rounded-xl border border-border bg-[radial-gradient(circle_at_50%_0%,hsl(38_40%_92%),hsl(36_35%_86%))]"
            style={{
              backgroundImage:
                "linear-gradient(rgba(0,0,0,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(0,0,0,0.04) 1px, transparent 1px)",
              backgroundSize: "40px 40px",
            }}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          >
            {layout.tables.map((t) => {
              const dragging = dragId === t.id;
              return (
                <div
                  key={t.id}
                  onPointerDown={onPointerDown(t)}
                  tabIndex={0}
                  role="button"
                  aria-label={`${t.label}, переместить стрелками`}
                  onKeyDown={(e) => {
                    const step = 4;
                    const deltas: Record<string, [number, number]> = {
                      ArrowLeft: [-step, 0],
                      ArrowRight: [step, 0],
                      ArrowUp: [0, -step],
                      ArrowDown: [0, step],
                    };
                    const delta = deltas[e.key];
                    if (!delta) return;
                    e.preventDefault();
                    setSaveState("dirty");
                    setLayout((p) =>
                      p
                        ? {
                            ...p,
                            tables: p.tables.map((c) =>
                              c.id === t.id
                                ? {
                                    ...c,
                                    x: c.x + delta[0],
                                    y: c.y + delta[1],
                                  }
                                : c
                            ),
                          }
                        : p
                    );
                  }}
                  style={{
                    position: "absolute",
                    left: t.x,
                    top: t.y,
                    width: t.width,
                    height: t.height,
                    transform: `rotate(${t.rotation}deg)`,
                    cursor: dragging ? "grabbing" : "grab",
                    touchAction: "none",
                    zIndex: dragging ? 20 : 1,
                  }}
                  className={cn(
                    "flex flex-col items-center justify-center border-2 select-none transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    shapeClass(t.shape),
                    dragging
                      ? "border-brand-terracotta bg-brand-terracotta/40 text-cream shadow-soft-lg"
                      : "border-brand-gold/70 bg-card shadow-md hover:border-brand-terracotta hover:shadow-soft"
                  )}
                >
                  <span className="pointer-events-none px-1 text-center font-serif text-xs font-semibold leading-tight">
                    {t.label}
                  </span>
                  <span className="pointer-events-none text-[10px] font-medium opacity-80">
                    {t.capacityMin}-{t.capacityMax} мест
                  </span>
                </div>
              );
            })}
            {layout.tables.length === 0 && (
              <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
                <div>
                  <MapIcon className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">В этом зале пока нет столиков</p>
                </div>
              </div>
            )}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">Перетащите столик, чтобы переместить его по залу</p>
        </div>
      ) : !error ? (
        <div className="mt-6 grid place-items-center rounded-2xl border border-dashed border-border py-20 text-center">
          <MapIcon className="mb-3 h-8 w-8 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Выберите ресторан из списка, чтобы открыть планировку</p>
        </div>
      ) : null}
    </AdminShell>
  );
}
