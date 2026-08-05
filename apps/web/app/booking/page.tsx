"use client";

import { useState, useCallback } from "react";
import { apiFetch, ApiError } from "@/lib/api/client";
import { Header } from "@/src/components/site/Header";
import { Footer } from "@/src/components/site/Footer";

interface Restaurant {
  id: string;
  name: string;
  slug: string;
  district: string | null;
  city: string | null;
  averageCheck: number | null;
}

type Step = "select-restaurant" | "availability" | "customer-form" | "hold-created" | "confirmed" | "error";

function genKey(): string { return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`; }

export default function BookingPage() {
  const [step, setStep] = useState<Step>("select-restaurant");
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [selected, setSelected] = useState<Restaurant | null>(null);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [partySize, setPartySize] = useState(4);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [comment, setComment] = useState("");
  const [hold, setHold] = useState<{ id: string; expiresAt: string } | null>(null);
  const [booking, setBooking] = useState<{ bookingNumber: string; qrToken: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [ik] = useState(genKey);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try { setRestaurants(await apiFetch("/restaurants")); setStep("select-restaurant"); }
    catch (e) { setError(e instanceof ApiError ? e.message : "Failed"); }
    finally { setLoading(false); }
  }, []);

  const checkAvail = useCallback(async () => {
    if (!selected || !date || !time) return;
    setLoading(true); setError("");
    try {
      const d = await apiFetch<{ available: boolean; tableIds: string[]; alternatives: { startsAt: string; tableIds: string[] }[] }>(`/restaurants/${selected.id}/availability`, { params: { date, time, partySize } });
      setStep(d.available ? "customer-form" : "availability");
    } catch (e) { setError(e instanceof ApiError ? e.message : "Check failed"); }
    finally { setLoading(false); }
  }, [selected, date, time, partySize]);

  const createHold = useCallback(async () => {
    if (!selected) return;
    setLoading(true); setError("");
    try {
      const r = await apiFetch<{ id: string; status: string; expiresAt: string }>("/bookings/holds", { method: "POST", headers: { "Idempotency-Key": ik }, body: JSON.stringify({ restaurantId: selected.id, partySize, startsAt: `${date}T${time}:00.000Z`, comment: comment || undefined }) });
      setHold(r); setStep("hold-created");
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) { setError("Время занято. Выберите другое."); setStep("availability"); }
      else { setError(e instanceof ApiError ? e.message : "Failed"); setStep("error"); }
    } finally { setLoading(false); }
  }, [selected, date, time, partySize, comment, ik]);

  const confirmB = useCallback(async () => {
    if (!hold) return;
    setLoading(true); setError("");
    try {
      const r = await apiFetch<{ id: string; bookingNumber: string; qrToken: string; status: string }>("/bookings/confirm", { method: "POST", body: JSON.stringify({ holdId: hold.id }) });
      setBooking(r); setStep("confirmed");
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) { setError("Занято. Начните заново."); setStep("select-restaurant"); }
      else { setError(e instanceof ApiError ? e.message : "Failed"); }
    } finally { setLoading(false); }
  }, [hold]);

  const S = (label: string, i: number) => {
    const order = ["select-restaurant","availability","customer-form","hold-created","confirmed"];
    const idx = order.indexOf(step); const active = i <= idx && idx < 5;
    return <div key={label} className="flex items-center gap-2">
      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold ${active ? "bg-brand-terracotta" : "bg-muted"}`}>{i + 1}</div>
      <span className={active ? "text-espresso" : "text-muted-foreground"}>{label}</span>
      {i < 3 && <div className="w-8 h-px bg-muted" />}
    </div>;
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-12">
      <div className="max-w-2xl mx-auto px-4 py-12">
        <h1 className="text-3xl font-bold text-espresso mb-8">Бронирование столика</h1>
        <div className="flex items-center gap-2 mb-8 text-sm">{["Выбор","Доступность","Данные","Подтверждение"].map((l,i) => S(l,i))}</div>
        {error && <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">{error}<button onClick={() => setError("")} className="float-right font-bold">&times;</button></div>}
        {step === "select-restaurant" && (
          <div className="bg-card rounded-xl shadow-soft p-6">
            <h2 className="text-xl font-semibold mb-4">Выберите ресторан</h2>
            {restaurants.length === 0 ? (
              <button onClick={load} disabled={loading} className="bg-brand-terracotta text-white px-6 py-3 rounded-lg hover:bg-brand-terracotta-dark disabled:opacity-50">{loading ? "Загрузка..." : "Загрузить"}</button>
            ) : (
              <div className="space-y-3">{restaurants.map(r => (
                <button key={r.id} onClick={() => { setSelected(r); setStep("availability"); }}
                  className="w-full text-left p-4 rounded-lg border-2 border-border hover:border-brand-terracotta">
                  <div className="font-semibold">{r.name}</div>
                  <div className="text-sm text-muted-foreground">{r.city}, {r.district}</div>
                  {r.averageCheck && <div className="text-sm text-muted-foreground">{r.averageCheck} сум</div>}
                </button>
              ))}</div>
            )}
          </div>
        )}
        {(step === "availability" || step === "customer-form") && selected && (
          <div className="bg-card rounded-xl shadow-soft p-6">
            <h2 className="text-xl font-semibold mb-4">{selected.name}</h2>
            <div className="grid grid-cols-3 gap-4 mb-6">
              <div><label className="block text-sm font-medium text-foreground mb-1">Дата</label><input type="date" value={date} onChange={e => setDate(e.target.value)} className="w-full px-3 py-2 border border-input rounded-lg" /></div>
              <div><label className="block text-sm font-medium text-foreground mb-1">Время</label><input type="time" value={time} onChange={e => setTime(e.target.value)} className="w-full px-3 py-2 border border-input rounded-lg" /></div>
              <div><label className="block text-sm font-medium text-foreground mb-1">Гостей</label><select value={partySize} onChange={e => setPartySize(Number(e.target.value))} className="w-full px-3 py-2 border border-input rounded-lg">{[1,2,3,4,5,6,7,8,10,12].map(n => <option key={n} value={n}>{n}</option>)}</select></div>
            </div>
            {step === "availability" && <button onClick={checkAvail} disabled={loading || !date || !time} className="bg-brand-terracotta text-white px-6 py-3 rounded-lg hover:bg-brand-terracotta-dark disabled:opacity-50">{loading ? "Проверка..." : "Проверить"}</button>}
            {step === "customer-form" && (
              <div>
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div><label className="block text-sm font-medium text-foreground mb-1">Имя *</label><input value={firstName} onChange={e => setFirstName(e.target.value)} className="w-full px-3 py-2 border border-input rounded-lg" placeholder="Иван" /></div>
                  <div><label className="block text-sm font-medium text-foreground mb-1">Фамилия</label><input value={lastName} onChange={e => setLastName(e.target.value)} className="w-full px-3 py-2 border border-input rounded-lg" placeholder="Иванов" /></div>
                </div>
                <div className="mb-4"><label className="block text-sm font-medium text-foreground mb-1">Телефон *</label><input value={phone} onChange={e => setPhone(e.target.value)} className="w-full px-3 py-2 border border-input rounded-lg" placeholder="+998901234567" /></div>
                <div className="mb-6"><label className="block text-sm font-medium text-foreground mb-1">Комментарий</label><textarea value={comment} onChange={e => setComment(e.target.value)} rows={3} className="w-full px-3 py-2 border border-input rounded-lg" placeholder="Особые пожелания..." /></div>
                <button onClick={createHold} disabled={loading || !firstName || !phone} className="bg-brand-terracotta text-white px-6 py-3 rounded-lg hover:bg-brand-terracotta-dark disabled:opacity-50">{loading ? "Бронирование..." : "Забронировать"}</button>
              </div>
            )}
          </div>
        )}
        {step === "hold-created" && hold && (
          <div className="bg-card rounded-xl shadow-soft p-6 text-center">
            <div className="text-4xl mb-4">⏳</div>
            <h2 className="text-xl font-semibold mb-2">Столик забронирован!</h2>
            <p className="text-muted-foreground mb-2">Действителен до {new Date(hold.expiresAt).toLocaleTimeString("ru-RU")}</p>
            <p className="text-muted-foreground text-sm mb-6">Подтвердите</p>
            <button onClick={confirmB} disabled={loading} className="bg-brand-terracotta text-white px-8 py-3 rounded-lg hover:bg-brand-terracotta-dark disabled:opacity-50">{loading ? "..." : "Подтвердить"}</button>
          </div>
        )}
        {step === "confirmed" && booking && (
          <div className="bg-green-50 border border-green-200 rounded-xl shadow-soft p-6 text-center">
            <div className="text-5xl mb-4">✅</div>
            <h2 className="text-2xl font-bold text-green-800 mb-2">Подтверждено!</h2>
            <p className="text-green-700 text-lg mb-2">Номер: <strong>{booking.bookingNumber}</strong></p>
            <a href="/restaurants" className="inline-block bg-green-700 text-white px-6 py-3 rounded-lg hover:bg-green-800">К ресторанам</a>
          </div>
        )}
        {step === "error" && (
          <div className="bg-red-50 border border-red-200 rounded-xl shadow-soft p-6 text-center">
            <div className="text-4xl mb-4">❌</div>
            <h2 className="text-xl font-semibold text-red-700 mb-4">Ошибка</h2>
            <button onClick={() => setStep("select-restaurant")} className="bg-brand-terracotta text-white px-6 py-3 rounded-lg hover:bg-brand-terracotta-dark">Сначала</button>
          </div>
        )}
      </div>
      </main>
      <Footer />
    </div>
  );
}
