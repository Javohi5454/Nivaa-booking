"use client";

import { useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  ChartNoAxesCombined,
  ClipboardList,
  LogOut,
  Map,
  MenuSquare,
  Users,
} from "lucide-react";
import { clearTokens } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { BrandMark } from "@/src/components/site/BrandMark";

export type OwnerSectionId =
  | "bookings"
  | "floor"
  | "load"
  | "analytics"
  | "menu"
  | "staff";

const sections: { id: OwnerSectionId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "bookings", label: "Брони", icon: ClipboardList },
  { id: "floor", label: "Схема зала", icon: Map },
  { id: "load", label: "Загрузка", icon: BarChart3 },
  { id: "analytics", label: "Аналитика", icon: ChartNoAxesCombined },
  { id: "menu", label: "Меню", icon: MenuSquare },
  { id: "staff", label: "Персонал", icon: Users },
];

export function OwnerShell({
  restaurantName,
  children,
  activeSection,
  onSectionChange,
}: {
  restaurantName: string;
  children: React.ReactNode;
  activeSection: OwnerSectionId;
  onSectionChange: (section: OwnerSectionId) => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  const logout = () => {
    clearTokens();
    window.location.href = "/owner/login";
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="sticky top-0 z-40 border-b border-border/60 bg-card/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-4">
            <BrandMark />
            <div className="hidden min-w-0 border-l border-border pl-4 md:block">
              <p className="truncate text-sm font-semibold text-brand-ink">{restaurantName}</p>
              <p className="text-xs text-muted-foreground">Панель владельца</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="hidden rounded-full px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:inline-flex"
            >
              На сайт
            </Link>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <LogOut className="h-4 w-4" /> Выйти
            </button>
            <button
              type="button"
              onClick={() => setMenuOpen((value) => !value)}
              className="inline-flex rounded-full border border-border px-3 py-2 text-sm font-semibold text-brand-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden"
            >
              Разделы
            </button>
          </div>
        </div>
        <nav
          className={cn(
            "mx-auto max-w-7xl px-4 pb-3 sm:px-6 lg:block",
            menuOpen ? "block" : "hidden"
          )}
        >
          <div className="flex gap-2 overflow-x-auto">
            {sections.map((section) => {
              const active = activeSection === section.id;
              return (
                <button
                  key={section.id}
                  type="button"
                  onClick={() => {
                    onSectionChange(section.id);
                    setMenuOpen(false);
                  }}
                  className={cn(
                    "inline-flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active
                      ? "bg-brand-copper text-brand-shell"
                      : "border border-border bg-card text-muted-foreground hover:bg-secondary hover:text-foreground"
                  )}
                >
                  <section.icon className="h-4 w-4" /> {section.label}
                </button>
              );
            })}
          </div>
        </nav>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
