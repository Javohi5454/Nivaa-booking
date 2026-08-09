import Link from "next/link";
import { BrandMark } from "./BrandMark";

const linkCls =
  "rounded-full px-4 py-2 transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <BrandMark />
        <nav className="flex items-center gap-1 text-sm font-medium text-muted-foreground sm:gap-1.5">
          <Link href="/restaurants" className={linkCls}>
            Рестораны
          </Link>
          <Link href="/bookings" className={linkCls}>
            Мои брони
          </Link>
          <Link
            href="/restaurants"
            className="rounded-full bg-brand-terracotta px-5 py-2 text-cream shadow-soft transition-colors hover:bg-brand-terracotta-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Забронировать
          </Link>
        </nav>
      </div>
    </header>
  );
}
