import { BrandMark } from "./BrandMark";

export function Footer() {
  return (
    <footer className="border-t border-border/60 bg-brand-ink text-brand-shell/80">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 px-4 py-10 sm:flex-row sm:px-6">
        <BrandMark light />
        <p className="text-sm text-brand-shell/60">
          © {new Date().getFullYear()} Nivaa Booking · Бронируйте лучшие столы города
        </p>
      </div>
    </footer>
  );
}
