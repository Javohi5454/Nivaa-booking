import Link from "next/link";

export function BrandMark({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className="group inline-flex items-center gap-2">
      <span
        className={`grid h-9 w-9 place-items-center rounded-full text-lg font-black tracking-tight shadow-soft transition-transform group-hover:scale-105 ${
          light ? "bg-brand-gold text-espresso" : "bg-brand-terracotta text-cream"
        }`}
      >
        N
      </span>
      <span
        className={`font-serif text-xl leading-none tracking-tight ${
          light ? "text-cream" : "text-espresso"
        }`}
      >
        Nivaa&nbsp;<span className="text-brand-terracotta">Booking</span>
      </span>
    </Link>
  );
}
