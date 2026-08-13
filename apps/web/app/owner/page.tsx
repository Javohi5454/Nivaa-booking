"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BarChart3,
  CalendarDays,
  ChartNoAxesCombined,
  ClipboardList,
  Flame,
  Gauge,
  Map as MapIcon,
  MenuSquare,
  Search,
  Users,
} from "lucide-react";
import { ApiError, apiFetch } from "@/lib/api/client";
import { isAuthenticated } from "@/lib/auth";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { FloorPlanViewer } from "@/src/components/floor-plan/FloorPlanViewer";
import { OwnerSectionId, OwnerShell } from "@/src/components/owner/OwnerShell";
import type { FloorTable, TablePresentation } from "@/lib/api/types";

interface OwnerMe {
  restaurantId: string;
  restaurantName: string;
  role: "OWNER" | "ADMIN";
}

interface OwnerBooking {
  id: string;
  bookingNumber: string;
  guestName: string;
  guestPhone: string;
  startsAt: string;
  endsAt: string;
  partySize: number;
  status: string;
  tables: { id: string; label: string }[];
}

interface OwnerBookingsResponse {
  restaurant: { id: string; name: string };
  range: { from: string; to: string };
  bookings: OwnerBooking[];
}

interface OwnerLoadSlot {
  label: string;
  startsAt: string;
  occupiedTables: number;
  bookingCount: number;
  occupancyRate: number;
}

interface OwnerLoadResponse {
  restaurant: { id: string; name: string };
  date: string;
  tableCount: number;
  peak: OwnerLoadSlot;
  slots: OwnerLoadSlot[];
}

interface OwnerFloorPlanResponse {
  restaurant: { id: string; name: string };
  date: string;
  layoutVersion: number;
  tables: FloorTable[];
  tableBookings: {
    tableId: string;
    booking: {
      id: string;
      bookingNumber: string;
      guestName: string;
      guestPhone: string;
      startsAt: string;
      endsAt: string;
      partySize: number;
      status: string;
    } | null;
  }[];
}

const statusLabels: Record<string, { label: string; variant: "default" | "secondary" | "warning" | "destructive" }> = {
  CONFIRMED: { label: "Подтверждена", variant: "secondary" },
  SEATED: { label: "Пришёл", variant: "default" },
  NO_SHOW: { label: "Не пришёл", variant: "warning" },
};

const inputClass =
  "h-10 rounded-xl border border-input bg-card px-3 text-sm outline-none ring-offset-background focus-visible:ring-2 focus-visible:ring-ring";

function today() {
  return new Date().toISOString().slice(0, 10);
}

function endOfDay(date: string) {
  return `${date}T23:59:59.999Z`;
}

function startOfDay(date: string) {
  return `${date}T00:00:00.000Z`;
}

function formatDateTime(iso: string) {
  return new Intl.DateTimeFormat("ru-RU", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export default function OwnerPage() {
  const queryClient = useQueryClient();
  const [activeSection, setActiveSection] = useState<OwnerSectionId>("bookings");
  const [date, setDate] = useState(today);
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated()) {
      window.location.href = "/owner/login";
    }
  }, []);

  const meQuery = useQuery({
    queryKey: ["owner", "me"],
    queryFn: () => apiFetch<OwnerMe>("/owner/me"),
  });

  useEffect(() => {
    const err = meQuery.error;
    if (err instanceof ApiError && err.status === 401) {
      window.location.href = "/owner/login";
    }
  }, [meQuery.error]);

  const bookingParams = useMemo(
    () => ({
      from: startOfDay(date),
      to: endOfDay(date),
      status: status || undefined,
      search: search || undefined,
    }),
    [date, search, status]
  );

  const bookingsQuery = useQuery({
    queryKey: ["owner", "bookings", bookingParams],
    queryFn: () =>
      apiFetch<OwnerBookingsResponse>("/owner/bookings", {
        params: bookingParams,
      }),
    enabled: Boolean(meQuery.data),
  });

  const floorPlanQuery = useQuery({
    queryKey: ["owner", "floor-plan", date],
    queryFn: () =>
      apiFetch<OwnerFloorPlanResponse>("/owner/floor-plan", {
        params: { date },
      }),
    enabled: Boolean(meQuery.data) && activeSection === "floor",
  });

  const loadQuery = useQuery({
    queryKey: ["owner", "load", date],
    queryFn: () =>
      apiFetch<OwnerLoadResponse>("/owner/load", {
        params: { date },
      }),
    enabled: Boolean(meQuery.data) && activeSection === "load",
  });

  const statusMutation = useMutation({
    mutationFn: ({ bookingId, nextStatus }: { bookingId: string; nextStatus: "SEATED" | "NO_SHOW" }) =>
      apiFetch<OwnerBooking>(`/owner/bookings/${bookingId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["owner", "bookings"] });
    },
  });

  const restaurantName = meQuery.data?.restaurantName ?? "Ресторан";

  return (
    <OwnerShell
      restaurantName={restaurantName}
      activeSection={activeSection}
      onSectionChange={setActiveSection}
    >
      {meQuery.error instanceof ApiError && meQuery.error.status === 403 ? (
        <AccessDenied />
      ) : activeSection === "bookings" ? (
        <BookingsSection
          date={date}
          status={status}
          search={search}
          onDateChange={setDate}
          onStatusChange={setStatus}
          onSearchChange={setSearch}
          data={bookingsQuery.data}
          loading={bookingsQuery.isLoading || meQuery.isLoading}
          error={bookingsQuery.error}
          onStatusChangeAction={(bookingId, nextStatus) =>
            statusMutation.mutate({ bookingId, nextStatus })
          }
          pendingBookingId={statusMutation.variables?.bookingId}
        />
      ) : activeSection === "floor" ? (
        <FloorPlanSection
          date={date}
          selectedTableId={selectedTableId}
          onDateChange={setDate}
          onSelectTable={setSelectedTableId}
          data={floorPlanQuery.data}
          loading={floorPlanQuery.isLoading}
          error={floorPlanQuery.error}
        />
      ) : activeSection === "load" ? (
        <LoadSection
          date={date}
          onDateChange={setDate}
          data={loadQuery.data}
          loading={loadQuery.isLoading}
          error={loadQuery.error}
        />
      ) : (
        <ReservedSection section={activeSection} />
      )}
    </OwnerShell>
  );
}

function FloorPlanSection({
  date,
  selectedTableId,
  onDateChange,
  onSelectTable,
  data,
  loading,
  error,
}: {
  date: string;
  selectedTableId: string | null;
  onDateChange: (value: string) => void;
  onSelectTable: (tableId: string | null) => void;
  data?: OwnerFloorPlanResponse;
  loading: boolean;
  error: Error | null;
}) {
  const bookingsByTable = useMemo(() => {
    const map = new Map<string, NonNullable<OwnerFloorPlanResponse["tableBookings"][number]["booking"]>[]>();
    for (const item of data?.tableBookings ?? []) {
      if (!item.booking) continue;
      const list = map.get(item.tableId) ?? [];
      list.push(item.booking);
      map.set(item.tableId, list);
    }
    return map;
  }, [data]);

  const selectedTable = data?.tables.find((table) => table.id === selectedTableId) ?? null;
  const selectedBookings = selectedTableId ? bookingsByTable.get(selectedTableId) ?? [] : [];

  const presentationOf = (table: FloorTable): TablePresentation => {
    if (table.id && table.id === selectedTableId) return "selected";
    if (table.status === "UNAVAILABLE") return "unavailable";
    if (table.id && bookingsByTable.has(table.id)) return "occupied";
    return "available";
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-brand-mauve px-3 py-1 text-xs font-semibold uppercase text-brand-plum">
            <MapIcon className="h-3.5 w-3.5" /> Схема зала
          </div>
          <h1 className="mt-3 font-serif text-[31px] font-semibold leading-[1.1] text-brand-ink">
            Зал и текущие брони
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Занятые столы подсвечены, клик по столу открывает детали броней.
          </p>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-muted-foreground">Дата</label>
          <input type="date" value={date} onChange={(e) => onDateChange(e.target.value)} className={inputClass} />
        </div>
      </div>

      {error && (
        <div className="mt-6 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive" role="alert">
          {error instanceof ApiError ? error.message : "Не удалось загрузить схему зала"}
        </div>
      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="h-[560px] overflow-hidden rounded-2xl border border-border/70 bg-card shadow-soft">
          {loading ? (
            <div className="h-full animate-pulse bg-secondary/50" />
          ) : (
            <FloorPlanViewer
              tables={data?.tables ?? []}
              presentationOf={presentationOf}
              selectedTableId={selectedTableId}
              onSelectTable={(tableId) => onSelectTable(tableId)}
            />
          )}
        </div>
        <aside className="rounded-2xl border border-border/70 bg-card p-5 shadow-soft">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-serif text-[20px] font-semibold leading-[1.2] text-brand-ink">
              {selectedTable?.label ?? "Выберите стол"}
            </h2>
            {selectedTable && (
              <Badge variant={selectedBookings.length > 0 ? "warning" : "success"}>
                {selectedBookings.length > 0 ? "Занят" : "Свободен"}
              </Badge>
            )}
          </div>
          {selectedTable ? (
            selectedBookings.length > 0 ? (
              <div className="mt-5 space-y-3">
                {selectedBookings.map((booking) => (
                  <div key={booking.id} className="rounded-xl border border-border/70 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-brand-ink">{booking.bookingNumber}</p>
                        <p className="mt-0.5 text-sm text-muted-foreground">{booking.guestName}</p>
                      </div>
                      <Badge variant={statusLabels[booking.status]?.variant ?? "secondary"}>
                        {statusLabels[booking.status]?.label ?? booking.status}
                      </Badge>
                    </div>
                    <div className="mt-3 space-y-1 text-sm text-muted-foreground">
                      <p>{formatDateTime(booking.startsAt)}</p>
                      <p>{booking.partySize} гостей</p>
                      <p>{booking.guestPhone}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-5 text-sm text-muted-foreground">
                На выбранную дату активных броней за этим столом нет.
              </p>
            )
          ) : (
            <p className="mt-5 text-sm text-muted-foreground">
              Нажмите на стол на схеме, чтобы увидеть текущую бронь и ближайшие посадки.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}

function LoadSection({
  date,
  onDateChange,
  data,
  loading,
  error,
}: {
  date: string;
  onDateChange: (value: string) => void;
  data?: OwnerLoadResponse;
  loading: boolean;
  error: Error | null;
}) {
  const maxRate = data ? Math.max(...data.slots.map((slot) => slot.occupancyRate), 1) : 1;
  const avgRate =
    data && data.slots.length > 0
      ? Math.round(data.slots.reduce((sum, slot) => sum + slot.occupancyRate, 0) / data.slots.length)
      : 0;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-brand-mauve px-3 py-1 text-xs font-semibold uppercase text-brand-plum">
            <BarChart3 className="h-3.5 w-3.5" /> Загрузка
          </div>
          <h1 className="mt-3 font-serif text-[31px] font-semibold leading-[1.1] text-brand-ink">
            График загруженности
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Занятость столов по 30-минутным слотам с 10:00 до 23:00.
          </p>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-muted-foreground">Дата</label>
          <input type="date" value={date} onChange={(e) => onDateChange(e.target.value)} className={inputClass} />
        </div>
      </div>

      {error && (
        <div className="mt-6 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive" role="alert">
          {error instanceof ApiError ? error.message : "Не удалось загрузить график загруженности"}
        </div>
      )}

      {loading ? (
        <div className="mt-8 space-y-6">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
            {[0, 1, 2].map((item) => (
              <div key={item} className="h-28 animate-pulse rounded-2xl border border-border/60 bg-card" />
            ))}
          </div>
          <div className="h-64 animate-pulse rounded-2xl border border-border/60 bg-card" />
        </div>
      ) : data && data.slots.length > 0 ? (
        <>
          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-3">
            <div className="rounded-2xl border border-border/70 bg-card p-6 shadow-soft">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Users className="h-4 w-4 text-brand-violet" /> Столов в работе
              </div>
              <div className="mt-3 font-serif text-[31px] font-semibold leading-none text-brand-ink">
                {data.tableCount}
              </div>
            </div>
            <div className="rounded-2xl border border-border/70 bg-card p-6 shadow-soft">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Flame className="h-4 w-4 text-brand-copper" /> Пиковый слот
              </div>
              <div className="mt-3 font-serif text-[31px] font-semibold leading-none text-brand-ink">
                {data.peak.label}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{data.peak.occupancyRate}% занятости</p>
            </div>
            <div className="rounded-2xl border border-border/70 bg-card p-6 shadow-soft">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Gauge className="h-4 w-4 text-brand-plum" /> Средняя загрузка
              </div>
              <div className="mt-3 font-serif text-[31px] font-semibold leading-none text-brand-ink">
                {avgRate}%
              </div>
            </div>
          </div>

          <div className="mt-8 rounded-2xl border border-border/70 bg-card p-6 shadow-soft">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-brand-copper" />
              <h2 className="font-serif text-[20px] font-semibold leading-[1.2] text-brand-ink">
                Занятость по слотам
              </h2>
            </div>
            <div className="mt-6 flex h-56 items-end gap-1">
              {data.slots.map((slot) => {
                const height = Math.max((slot.occupancyRate / maxRate) * 100, 2);
                const isPeak = slot.label === data.peak.label;
                return (
                  <div key={slot.startsAt} className="group flex flex-1 flex-col items-center gap-1.5">
                    <span className="text-[10px] font-medium text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100">
                      {slot.occupancyRate}%
                    </span>
                    <div
                      title={`${slot.label} — ${slot.occupiedTables}/${data.tableCount} столов, ${slot.bookingCount} броней`}
                      className={`w-full rounded-t-md transition-colors ${
                        isPeak ? "bg-brand-copper" : "bg-brand-copper/40 hover:bg-brand-copper/70"
                      }`}
                      style={{ height: `${height}%` }}
                    />
                  </div>
                );
              })}
            </div>
            <div className="mt-3 flex flex-wrap justify-between gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
              {data.slots
                .filter((_, index) => index % 2 === 0)
                .map((slot) => (
                  <span key={slot.startsAt}>{slot.label}</span>
                ))}
            </div>
          </div>
        </>
      ) : (
        <div className="mt-8 grid place-items-center rounded-2xl border border-dashed border-border py-20 text-center">
          <div className="max-w-sm px-6">
            <BarChart3 className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
            <p className="font-serif text-[20px] font-semibold text-brand-ink">Нет данных по загрузке</p>
            <p className="mt-1 text-sm text-muted-foreground">Выберите другую дату.</p>
          </div>
        </div>
      )}
    </div>
  );
}

function BookingsSection({
  date,
  status,
  search,
  onDateChange,
  onStatusChange,
  onSearchChange,
  data,
  loading,
  error,
  onStatusChangeAction,
  pendingBookingId,
}: {
  date: string;
  status: string;
  search: string;
  onDateChange: (value: string) => void;
  onStatusChange: (value: string) => void;
  onSearchChange: (value: string) => void;
  data?: OwnerBookingsResponse;
  loading: boolean;
  error: Error | null;
  onStatusChangeAction: (bookingId: string, status: "SEATED" | "NO_SHOW") => void;
  pendingBookingId?: string;
}) {
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-brand-mauve px-3 py-1 text-xs font-semibold uppercase text-brand-plum">
            <ClipboardList className="h-3.5 w-3.5" /> Owner MVP
          </div>
          <h1 className="mt-3 font-serif text-[31px] font-semibold leading-[1.1] text-brand-ink">
            Брони ресторана
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Отмечайте посадку гостей и no-show в течение смены.
          </p>
        </div>
        <div className="grid w-full grid-cols-1 gap-3 sm:w-auto sm:grid-cols-[160px_180px_260px]">
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">Дата</label>
            <input type="date" value={date} onChange={(e) => onDateChange(e.target.value)} className={inputClass} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">Статус</label>
            <select value={status} onChange={(e) => onStatusChange(e.target.value)} className={inputClass}>
              <option value="">Все рабочие</option>
              <option value="CONFIRMED">Подтверждена</option>
              <option value="SEATED">Пришёл</option>
              <option value="NO_SHOW">Не пришёл</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">Поиск</label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={search}
                onChange={(e) => onSearchChange(e.target.value)}
                className={`${inputClass} w-full pl-9`}
                placeholder="Номер, гость, телефон"
              />
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="mt-6 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive" role="alert">
          {error instanceof ApiError ? error.message : "Не удалось загрузить брони"}
        </div>
      )}

      {loading ? (
        <div className="mt-8 space-y-3">
          {[0, 1, 2, 3].map((item) => (
            <div key={item} className="h-24 animate-pulse rounded-2xl border border-border bg-card" />
          ))}
        </div>
      ) : data && data.bookings.length > 0 ? (
        <div className="mt-8 overflow-hidden rounded-2xl border border-border/70 bg-card shadow-soft">
          <div className="hidden grid-cols-[1.1fr_1fr_1fr_.6fr_.8fr_1fr] gap-4 border-b border-border bg-secondary/50 px-5 py-3 text-xs font-semibold uppercase text-muted-foreground md:grid">
            <span>Бронь</span>
            <span>Гость</span>
            <span>Время</span>
            <span>Гости</span>
            <span>Статус</span>
            <span className="text-right">Действия</span>
          </div>
          <div className="divide-y divide-border/70">
            {data.bookings.map((booking) => (
              <BookingRow
                key={booking.id}
                booking={booking}
                pending={pendingBookingId === booking.id}
                onStatusChangeAction={onStatusChangeAction}
              />
            ))}
          </div>
        </div>
      ) : (
        <div className="mt-8 grid place-items-center rounded-2xl border border-dashed border-border py-20 text-center">
          <div className="max-w-sm px-6">
            <CalendarDays className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
            <p className="font-serif text-[20px] font-semibold text-brand-ink">На выбранный день броней нет</p>
            <p className="mt-1 text-sm text-muted-foreground">Измените дату, статус или поиск.</p>
          </div>
        </div>
      )}
    </div>
  );
}

function BookingRow({
  booking,
  pending,
  onStatusChangeAction,
}: {
  booking: OwnerBooking;
  pending: boolean;
  onStatusChangeAction: (bookingId: string, status: "SEATED" | "NO_SHOW") => void;
}) {
  const meta = statusLabels[booking.status] ?? { label: booking.status, variant: "secondary" as const };
  const tables = booking.tables.map((table) => table.label).join(", ") || "Стол не назначен";

  return (
    <article className="grid gap-4 px-5 py-4 md:grid-cols-[1.1fr_1fr_1fr_.6fr_.8fr_1fr] md:items-center">
      <div>
        <p className="font-semibold text-brand-ink">{booking.bookingNumber}</p>
        <p className="mt-0.5 text-sm text-muted-foreground">{tables}</p>
      </div>
      <div>
        <p className="font-medium text-foreground">{booking.guestName || "Гость"}</p>
        <p className="mt-0.5 text-sm text-muted-foreground">{booking.guestPhone}</p>
      </div>
      <div className="text-sm text-foreground">{formatDateTime(booking.startsAt)}</div>
      <div className="text-sm text-foreground">{booking.partySize}</div>
      <div>
        <Badge variant={meta.variant}>{meta.label}</Badge>
      </div>
      <div className="flex flex-wrap justify-start gap-2 md:justify-end">
        <Button
          type="button"
          size="sm"
          disabled={pending || booking.status === "SEATED"}
          onClick={() => onStatusChangeAction(booking.id, "SEATED")}
        >
          Пришёл
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={pending || booking.status === "NO_SHOW"}
          onClick={() => onStatusChangeAction(booking.id, "NO_SHOW")}
        >
          Не пришёл
        </Button>
      </div>
    </article>
  );
}

function AccessDenied() {
  return (
    <div className="grid place-items-center rounded-2xl border border-dashed border-border py-24 text-center">
      <div className="max-w-sm px-6">
        <Users className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
        <p className="font-serif text-[20px] font-semibold text-brand-ink">Нет доступа к панели ресторана</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Войдите под аккаунтом владельца или обратитесь к администратору.
        </p>
      </div>
    </div>
  );
}

function ReservedSection({ section }: { section: OwnerSectionId }) {
  const content: Record<OwnerSectionId, { title: string; description: string; icon: React.ComponentType<{ className?: string }> }> = {
    bookings: {
      title: "Брони ресторана",
      description: "Рабочий список броней уже подключён.",
      icon: ClipboardList,
    },
    floor: {
      title: "Схема зала",
      description: "Следующий раздел: просмотр зала с занятыми столами и текущими бронями.",
      icon: MapIcon,
    },
    load: {
      title: "График загруженности",
      description: "Следующий раздел: загрузка по временным слотам дня и недели.",
      icon: BarChart3,
    },
    analytics: {
      title: "Аналитика",
      description: "Следующий раздел: KPI, динамика броней и no-show по выбранному периоду.",
      icon: ChartNoAxesCombined,
    },
    menu: {
      title: "Меню ещё не подключено",
      description: "Место зарезервировано в навигации, модель меню будет отдельной задачей.",
      icon: MenuSquare,
    },
    staff: {
      title: "Управление персоналом",
      description: "Перед backend приглашениями будет отдельно согласована модель ролей OWNER/STAFF и прав.",
      icon: Users,
    },
  };
  const item = content[section];

  return (
    <div className="grid place-items-center rounded-2xl border border-dashed border-border py-24 text-center">
      <div className="max-w-md px-6">
        <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-full bg-brand-mauve text-brand-copper">
          <item.icon className="h-6 w-6" />
        </div>
        <h1 className="font-serif text-[25px] font-semibold leading-[1.2] text-brand-ink">{item.title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{item.description}</p>
      </div>
    </div>
  );
}
