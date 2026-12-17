"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Bot,
  BookOpen,
  MessageSquare,
  Plug,
  Search,
  UserPlus,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import type {
  ActivityIconName,
  ActivityItemData,
  ActivityTone,
} from "@/components/inicio/activity-data";

export type { ActivityItemData, ActivityTone };

const ICONS: Record<ActivityIconName, LucideIcon> = {
  plug: Plug,
  bot: Bot,
  book: BookOpen,
  message: MessageSquare,
  alert: AlertTriangle,
  user: UserPlus,
};

const TONE: Record<ActivityTone, string> = {
  info: "text-[var(--sa-info)]",
  ok: "text-[var(--sa-positive)]",
  warn: "text-[var(--sa-warning)]",
  danger: "text-[var(--sa-negative)]",
  violet: "text-[var(--sa-violet)]",
};

const TABS = [
  { id: "today", label: "Hoy" },
  { id: "yesterday", label: "Ayer" },
  { id: "week", label: "Esta semana" },
] as const;

export function ActivityPanel({
  items,
  countLabel,
}: {
  items: ActivityItemData[];
  countLabel: string;
}) {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("today");
  const [q, setQ] = useState("");

  const filtered = items.filter((it) => {
    if (!q.trim()) return true;
    const s = q.toLowerCase();
    return it.title.toLowerCase().includes(s) || it.detail.toLowerCase().includes(s);
  });

  return (
    <div className="ds-module flex h-full min-h-0 flex-col">
      <div className="ds-module-header">
        <span className="text-[15px] font-medium text-[var(--sa-text-title)]">Últimas actualizaciones</span>
      </div>

      <div className="ds-module-body-lg flex min-h-0 flex-1 flex-col gap-4 !p-4">
        <div className="grid grid-cols-3 gap-1.5">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={cn(
                "h-9 rounded-lg text-[13px] font-medium transition-colors duration-150",
                tab === t.id
                  ? "bg-[var(--sa-ink)] text-white"
                  : "border border-[var(--sa-border-default)] bg-background text-[var(--sa-text-label)] hover:bg-[#f7f7f6]",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        <label className="relative block">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[var(--sa-text-placeholder)]"
            strokeWidth={1.6}
            aria-hidden
          />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar actividades"
            className="h-10 w-full rounded-lg border border-[var(--sa-border-default)] bg-background pr-3 pl-9 text-[13px] text-[var(--sa-text-primary)] outline-none placeholder:text-[var(--sa-text-placeholder)] focus:border-[#aeb2b4] focus:shadow-[var(--sa-shadow-input)]"
          />
        </label>

        <p className="text-[13px] font-medium text-[var(--sa-text-secondary)]">{countLabel}</p>

        <ul className="relative min-h-0 flex-1 space-y-0 overflow-y-auto">
          {filtered.length === 0 ? (
            <li className="py-6 text-center text-[13px] text-[var(--sa-text-tertiary)]">
              Sin actividad en este periodo.
            </li>
          ) : (
            filtered.map((it, i) => {
              const Icon = ICONS[it.icon];
              const row = (
                <div className="flex gap-3">
                  <div className="relative flex flex-col items-center">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-[9px] border border-[#e5e5e2] bg-background">
                      <Icon className={cn("size-4", TONE[it.tone])} strokeWidth={1.6} aria-hidden />
                    </div>
                    {i < filtered.length - 1 && (
                      <div className="mt-1 w-px flex-1 bg-[#e6e6e4]" aria-hidden />
                    )}
                  </div>
                  <div className="min-w-0 flex-1 pb-5">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[13px] font-semibold text-[#303438] dark:text-[var(--sa-text-title)]">
                        {it.title}
                      </p>
                      <time className="shrink-0 text-[11px] text-[#93979a]">{it.time}</time>
                    </div>
                    <p className="mt-0.5 text-[12px] text-[#8a8e91]">{it.detail}</p>
                  </div>
                </div>
              );

              return (
                <li key={it.id}>
                  {it.href ? (
                    <Link href={it.href} className="block rounded-lg transition-colors hover:bg-[var(--sa-surface-inner)]">
                      {row}
                    </Link>
                  ) : (
                    row
                  )}
                </li>
              );
            })
          )}
        </ul>
      </div>
    </div>
  );
}
