import Link from "next/link";

export function BrandMark({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className="group inline-flex items-center gap-2">
      <span
        className={`grid h-9 w-9 place-items-center rounded-full text-lg font-black tracking-tight shadow-soft transition-transform group-hover:scale-105 ${
          light ? "bg-brand-violet text-brand-ink" : "bg-brand-copper text-brand-shell"
        }`}
      >
        N
      </span>
      <span
        className={`font-serif text-xl leading-none tracking-tight ${
          light ? "text-brand-shell" : "text-brand-ink"
        }`}
      >
        Nivaa&nbsp;<span className="text-brand-copper">Booking</span>
      </span>
    </Link>
  );
}
