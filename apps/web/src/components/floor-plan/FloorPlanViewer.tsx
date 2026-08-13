"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Plus, Minus, Maximize, Armchair } from "lucide-react";
import { cn } from "@/lib/utils";
import type { FloorTable, TablePresentation } from "@/lib/api/types";

interface FloorPlanViewerProps {
  tables: FloorTable[];
  presentationOf: (table: FloorTable) => TablePresentation;
  onSelectTable: (tableId: string) => void;
  selectedTableId: string | null;
}

const PADDING = 60;
const MIN_SCALE = 0.3;
const MAX_SCALE = 3;

interface View {
  scale: number;
  tx: number;
  ty: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

type PanState = { x: number; y: number; prevDist?: number };

/**
 * Guest-facing floor-plan canvas. Renders tables from layout geometry and
 * supports wheel-zoom, pinch-zoom and drag-to-pan (pan starts only on empty
 * space so table taps still select). Stateless: receives tables + status map.
 */
export function FloorPlanViewer({
  tables,
  presentationOf,
  onSelectTable,
  selectedTableId,
}: FloorPlanViewerProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const panState = useRef<PanState | null>(null);
  const [view, setView] = useState<View>({ scale: 1, tx: 0, ty: 0 });

  const { bounds, contentWidth, contentHeight } = useMemo(() => {
    if (tables.length === 0) {
      return { bounds: { minX: 0, minY: 0 }, contentWidth: 400, contentHeight: 300 };
    }
    const minX = Math.min(...tables.map((t) => t.x ?? 0));
    const minY = Math.min(...tables.map((t) => t.y ?? 0));
    const maxX = Math.max(...tables.map((t) => (t.x ?? 0) + (t.width ?? 80)));
    const maxY = Math.max(...tables.map((t) => (t.y ?? 0) + (t.height ?? 80)));
    return {
      bounds: { minX, minY },
      contentWidth: maxX - minX + PADDING * 2,
      contentHeight: maxY - minY + PADDING * 2,
    };
  }, [tables]);

  const fitToViewport = useCallback(() => {
    const el = viewportRef.current;
    if (!el) return;
    const vw = el.clientWidth;
    const vh = el.clientHeight;
    if (vw === 0 || vh === 0) return;
    const scale = clamp(
      Math.min(vw / contentWidth, vh / contentHeight) * 0.92,
      MIN_SCALE,
      1
    );
    setView({
      scale,
      tx: (vw - contentWidth * scale) / 2,
      ty: (vh - contentHeight * scale) / 2,
    });
  }, [contentWidth, contentHeight]);

  useEffect(() => {
    if (tables.length > 0) fitToViewport();
  }, [tables, fitToViewport]);

  const zoomAt = useCallback(
    (clientX: number, clientY: number, factor: number) => {
      const el = viewportRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const px = clientX - rect.left;
      const py = clientY - rect.top;
      setView((prev) => {
        const scale = clamp(prev.scale * factor, MIN_SCALE, MAX_SCALE);
        const k = scale / prev.scale;
        return {
          scale,
          tx: px - (px - prev.tx) * k,
          ty: py - (py - prev.ty) * k,
        };
      });
    },
    []
  );

  const onWheel = useCallback(
    (e: React.WheelEvent) => {
      e.preventDefault();
      zoomAt(e.clientX, e.clientY, e.deltaY > 0 ? 0.9 : 1.1);
    },
    [zoomAt]
  );

  const onPointerDown = useCallback((e: React.PointerEvent) => {
    const target = e.target as HTMLElement;
    // Don't start a pan when a table is tapped — let the click select it.
    if (target.closest("[data-table]")) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    panState.current = { x: e.clientX, y: e.clientY };
  }, []);

  const onPointerMove = useCallback(
    (e: React.PointerEvent) => {
      pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const active = [...pointers.current.values()];

      // Pinch zoom with two fingers.
      if (active.length === 2) {
        const [a, b] = active;
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        const prevDist = panState.current?.prevDist;
        if (prevDist) {
          zoomAt(mid.x, mid.y, dist / prevDist);
        }
        panState.current = { x: mid.x, y: mid.y, prevDist: dist };
        return;
      }

      if (panState.current && panState.current.prevDist === undefined) {
        const dx = e.clientX - panState.current.x;
        const dy = e.clientY - panState.current.y;
        if (Math.abs(dx) > 0 || Math.abs(dy) > 0) {
          setView((prev) => ({ ...prev, tx: prev.tx + dx, ty: prev.ty + dy }));
          panState.current = { x: e.clientX, y: e.clientY };
        }
      }
    },
    [zoomAt]
  );

  const endPointer = useCallback((e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) panState.current = null;
  }, []);
  const zoomButtons = [
    { icon: Plus, label: "Приблизить", action: () => zoomAt(0, 0, 1.25) },
    { icon: Minus, label: "Отдалить", action: () => zoomAt(0, 0, 0.8) },
    { icon: Maximize, label: "Поместить в кадр", action: fitToViewport },
  ];

  return (
    <div
      ref={viewportRef}
      className="relative h-full w-full touch-none overflow-hidden rounded-2xl border border-border/70 bg-[radial-gradient(circle_at_50%_0%,hsl(38_40%_92%),hsl(36_35%_86%))]"
      onWheel={onWheel}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endPointer}
      onPointerCancel={endPointer}
    >
      {/* Hall frame */}
      <div className="pointer-events-none absolute inset-3 rounded-xl border border-border/50" />

      {tables.length === 0 && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <div className="max-w-xs px-6 text-center">
            <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full bg-brand-mauve text-brand-copper-dark">
              <Armchair className="h-6 w-6" />
            </div>
            <p className="font-serif text-[20px] font-semibold leading-[1.2] text-brand-ink">
              Схема зала пока не заполнена
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Загляните позже — мы готовим планировку для этого ресторана.
            </p>
          </div>
        </div>
      )}

      <div
        className="absolute left-0 top-0 origin-top-left"
        style={{
          width: contentWidth,
          height: contentHeight,
          transform: `translate(${view.tx}px, ${view.ty}px) scale(${view.scale})`,
        }}
      >
        {tables.map((table) => {
          const presentation = presentationOf(table);
          const isSelected = table.id === selectedTableId;
          return (
            <button
              key={table.id}
              data-table
              type="button"
              disabled={presentation === "unavailable"}
              aria-pressed={isSelected}
              onClick={() => {
                if (table.id) onSelectTable(table.id);
              }}
              style={{
                left: (table.x ?? 0) - bounds.minX + PADDING,
                top: (table.y ?? 0) - bounds.minY + PADDING,
                width: table.width ?? 80,
                height: table.height ?? 80,
                transform: `rotate(${table.rotation ?? 0}deg)`,
              }}
              className={cn(
                "absolute flex flex-col items-center justify-center rounded-lg shadow-md transition-all duration-200",
                tableShapeClass(table.shape),
                presentationClasses(presentation, isSelected)
              )}
            >
              <span className="px-1 text-center font-serif text-sm font-semibold leading-tight">
                {table.label}
              </span>
              {(table.capacityMax ?? 0) > 0 && (
                <span className="text-[10px] font-medium opacity-80">
                  {table.capacityMin}-{table.capacityMax} мест
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Zoom controls */}
      <div className="absolute bottom-4 right-4 flex flex-col gap-2">
        {zoomButtons.map(({ icon: Icon, label, action }) => (
          <button
            key={label}
            type="button"
            aria-label={label}
            title={label}
            onClick={action}
            className="grid h-10 w-10 place-items-center rounded-full border border-border/60 bg-card/90 text-card-foreground shadow-soft transition-colors hover:bg-secondary"
          >
            <Icon className="h-4 w-4" />
          </button>
        ))}
      </div>

      {/* Hint */}
      <div className="pointer-events-none absolute bottom-4 left-4 rounded-full bg-brand-ink/70 px-3 py-1 text-xs text-brand-shell/85">
        Колесо / pinch — масштаб, перетащите зал — панорама
      </div>
    </div>
  );
}

function tableShapeClass(shape: FloorTable["shape"] | undefined): string {
  switch (shape) {
    case "CIRCLE":
      return "rounded-full";
    case "OVAL":
      return "rounded-[50%]";
    case "CUSTOM":
      return "rounded-[8px]";
    case "RECTANGLE":
    default:
      return "rounded-lg";
  }
}

function presentationClasses(
  presentation: TablePresentation,
  isSelected: boolean
): string {
  if (isSelected || presentation === "selected") {
    return "border-2 border-brand-copper/80 bg-brand-copper text-brand-shell ring-4 ring-brand-copper/30 shadow-soft-lg cursor-pointer";
  }
  if (presentation === "available") {
    return "border border-brand-violet/60 bg-card text-brand-ink hover:border-brand-copper hover:text-brand-copper-dark cursor-pointer hover:-translate-y-0.5";
  }
  if (presentation === "occupied") {
    return "border-2 border-warning/70 bg-warning/15 text-brand-ink hover:border-warning hover:bg-warning/20 cursor-pointer hover:-translate-y-0.5";
  }
  return "border border-input bg-muted text-muted-foreground opacity-55 cursor-not-allowed grayscale";
}
