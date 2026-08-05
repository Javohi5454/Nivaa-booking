import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { Header } from "@/src/components/site/Header";
import { Footer } from "@/src/components/site/Footer";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header />
      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden bg-espresso text-cream">
          <div className="pointer-events-none absolute -right-40 -top-40 h-[480px] w-[480px] rounded-full bg-brand-terracotta/25 blur-3xl" />
          <div className="pointer-events-none absolute -left-32 bottom-0 h-[380px] w-[380px] rounded-full bg-brand-gold/15 blur-3xl" />
          <div className="relative mx-auto max-w-6xl px-4 py-24 sm:px-6 sm:py-32">
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-cream/15 bg-cream/5 px-4 py-1.5 text-xs font-medium tracking-wide text-brand-gold">
              <Sparkles className="h-3.5 w-3.5" /> Премиальные рестораны города
            </p>
            <h1 className="max-w-3xl font-serif text-5xl leading-[1.05] sm:text-6xl">
              Ваш идеальный стол <br />
              <span className="text-brand-gold">уже ждёт</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg text-cream/75">
              Выберите ресторан, посмотрите схему зала в реальном времени и
              забронируйте любимый столик за минуту — прямо с телефона.
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-4">
              <Link
                href="/restaurants"
                className="group inline-flex items-center gap-2 rounded-full bg-brand-terracotta px-7 py-3.5 text-sm font-semibold text-cream shadow-soft-lg transition-all hover:bg-brand-terracotta-dark"
              >
                Найти ресторан
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <Link
                href="/booking"
                className="rounded-full border border-cream/25 px-7 py-3.5 text-sm font-medium text-cream transition-colors hover:bg-cream/10"
              >
                Быстрое бронирование
              </Link>
            </div>
          </div>
        </section>

        {/* Features */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="grid gap-6 md:grid-cols-3">
            {[
              {
                title: "Схема зала онлайн",
                text: "Кликайте по столикам на живой карте, видите свободные и занятые места на нужную дату.",
              },
              {
                title: "Гарантия места",
                text: "Бронь удерживается, пока вы оформляете визит — никакого двойного бронирования.",
              },
              {
                title: "Быстро, без звонков",
                text: "Выбирайте дату, время и гостей за пару касаний. Подтверждение придёт мгновенно.",
              },
            ].map((feature) => (
              <div
                key={feature.title}
                className="rounded-2xl border border-border/70 bg-card p-7 shadow-soft transition-transform hover:-translate-y-1"
              >
                <h3 className="font-serif text-2xl text-espresso">{feature.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  {feature.text}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
