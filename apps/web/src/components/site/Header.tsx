import Link from "next/link";
import { BrandMark } from "./BrandMark";

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <BrandMark />
        <nav className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
          <Link
            href="/restaurants"
            className="rounded-full px-4 py-2 transition-colors hover:bg-secondary hover:text-foreground"
          >
            Рестораны
          </Link>
          <Link
            href="/booking"
            className="rounded-full bg-brand-terracotta px-5 py-2 text-cream shadow-soft transition-colors hover:bg-brand-terracotta-dark"
          >
            Забронировать
          </Link>
        </nav>
      </div>
    </header>
  );
}
