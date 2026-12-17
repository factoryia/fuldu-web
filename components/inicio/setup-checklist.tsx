"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { ArrowRight, Check, Sparkles, X } from "lucide-react";

import { DashCard } from "@/components/inicio/dash-ui";
import { cn } from "@/lib/utils";

const KEY = "mezzi.inicio.onboarding.dismissed";

const suscribirVacio = () => () => {};
function leerOcultoCliente() {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

type Paso = { id: string; label: string; href: string; done: boolean };

export function SetupChecklist({ pasos }: { pasos: Paso[] }) {
  const ocultoGuardado = useSyncExternalStore(suscribirVacio, leerOcultoCliente, () => true);
  const [descartado, setDescartado] = useState(false);
  const oculto = ocultoGuardado || descartado;

  const hechos = pasos.filter((p) => p.done).length;
  const completo = hechos === pasos.length;

  if (oculto || completo) return null;

  const pct = Math.round((hechos / Math.max(pasos.length, 1)) * 100);

  return (
    <DashCard padding="none" className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/80 px-5 py-3.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Sparkles className="size-4" strokeWidth={1.8} aria-hidden />
          </span>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
            <h2 className="text-[14px] font-semibold tracking-[-0.01em] text-foreground">
              Completa la configuración
            </h2>
            <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium tabular-nums text-muted-foreground">
              {hechos} de {pasos.length} completados
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-2 sm:flex">
            <div className="h-1.5 w-24 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className="text-xs font-medium tabular-nums text-muted-foreground">{pct}%</span>
          </div>

          <button
            type="button"
            aria-label="Descartar configuración"
            onClick={() => {
              try {
                localStorage.setItem(KEY, "1");
              } catch {
                /* sin storage */
              }
              setDescartado(true);
            }}
            className="flex size-7 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <X className="size-4" strokeWidth={1.6} />
          </button>
        </div>
      </div>

      <ul className="grid grid-cols-1 gap-2.5 p-4 sm:grid-cols-2 xl:grid-cols-4">
        {pasos.map((p, idx) => (
          <li key={p.id}>
            <Link
              href={p.href}
              className={cn(
                "group flex h-full items-center gap-3 rounded-xl border px-3.5 py-3 transition-all duration-150",
                p.done
                  ? "border-border/60 bg-muted/35 text-muted-foreground hover:bg-muted/60"
                  : "border-border bg-background text-foreground shadow-[0_1px_2px_rgba(16,24,40,0.03)] hover:border-foreground/20 hover:bg-accent/50 dark:shadow-none",
              )}
            >
              <span
                className={cn(
                  "flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold transition-colors",
                  p.done
                    ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                    : "border border-border bg-muted/60 text-muted-foreground group-hover:border-primary/40 group-hover:text-primary",
                )}
              >
                {p.done ? (
                  <Check className="size-3.5" strokeWidth={2.5} aria-hidden />
                ) : (
                  idx + 1
                )}
              </span>

              <div className="min-w-0 flex-1">
                <p
                  className={cn(
                    "truncate text-[13px]",
                    p.done ? "font-normal text-muted-foreground" : "font-medium text-foreground",
                  )}
                >
                  {p.label}
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {p.done ? "Completado" : "Pendiente"}
                </p>
              </div>

              {!p.done && (
                <ArrowRight
                  className="size-3.5 shrink-0 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-foreground"
                  strokeWidth={1.8}
                  aria-hidden
                />
              )}
            </Link>
          </li>
        ))}
      </ul>
    </DashCard>
  );
}
