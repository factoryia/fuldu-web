import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { ArrowRight } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Dos tarjetas hero del inicio: estado del negocio + siguiente paso.
 *
 * Van juntas arriba, como en una consola: primero "donde estoy", despues
 * "que puedo probar". El resto del dashboard (KPIs, graficas) baja despues.
 */
export function HeroCards({
  negocio,
  siguiente,
}: {
  negocio: {
    nombre: string;
    detalle: string;
    estado: string;
    estadoOk: boolean;
    href: string;
  };
  siguiente: {
    titulo: string;
    texto: string;
    badge?: string;
    href: string;
    cta: string;
  };
}) {
  return (
    <div className="grid gap-3 lg:grid-cols-2">
      <Link
        href={negocio.href}
        className="ds-module block transition-colors duration-150 hover:border-[var(--sa-border-active)]"
      >
        <div className="ds-module-body-lg space-y-4">
          <div>
            <p className="text-[13px] font-medium text-[var(--sa-text-label)]">Tu negocio</p>
            <h2 className="mt-1 text-[18px] font-semibold tracking-[-0.02em] text-[var(--sa-text-title)]">
              {negocio.nombre}
            </h2>
            <p className="mt-1.5 text-[13px] leading-snug text-[var(--sa-text-secondary)]">
              {negocio.detalle}
            </p>
          </div>
          <span
            className={cn(
              "inline-flex items-center rounded-full px-2.5 py-1 text-[12px] font-medium",
              negocio.estadoOk
                ? "bg-[var(--sa-positive)]/12 text-[var(--sa-positive)]"
                : "bg-[var(--sa-warning)]/12 text-[var(--sa-warning)]",
            )}
          >
            {negocio.estado}
          </span>
        </div>
      </Link>

      <Link
        href={siguiente.href}
        className="ds-module block transition-colors duration-150 hover:border-[var(--sa-border-active)]"
      >
        <div className="ds-module-body-lg flex h-full flex-col justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <p className="text-[13px] font-medium text-[var(--sa-text-label)]">Siguiente paso</p>
              {siguiente.badge && (
                <span className="rounded-full bg-primary/12 px-2 py-0.5 text-[11px] font-semibold text-primary">
                  {siguiente.badge}
                </span>
              )}
            </div>
            <h2 className="mt-1 text-[18px] font-semibold tracking-[-0.02em] text-[var(--sa-text-title)]">
              {siguiente.titulo}
            </h2>
            <p className="mt-1.5 text-[13px] leading-snug text-[var(--sa-text-secondary)]">
              {siguiente.texto}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-primary">
            {siguiente.cta}
            <ArrowRight className="size-3.5" strokeWidth={1.8} aria-hidden />
          </span>
        </div>
      </Link>
    </div>
  );
}

export type AccionPrueba = {
  id: string;
  icon: LucideIcon;
  titulo: string;
  texto: string;
  href: string;
  pie: string;
};

/**
 * Acciones cortas para probar el producto sin buscar en el menu.
 */
export function Pruebalo({ acciones }: { acciones: AccionPrueba[] }) {
  return (
    <section>
      <h2 className="mb-3 text-[12px] font-medium uppercase tracking-[0.08em] text-[var(--sa-text-tertiary)]">
        Pruébalo
      </h2>
      <div className="grid gap-3 sm:grid-cols-3">
        {acciones.map((a) => {
          const Icon = a.icon;
          return (
            <Link
              key={a.id}
              href={a.href}
              className="ds-module group block transition-colors duration-150 hover:border-[var(--sa-border-active)]"
            >
              <div className="ds-module-body space-y-3">
                <span className="inline-flex size-9 items-center justify-center rounded-xl bg-[var(--sa-surface-selected)] text-[var(--sa-icon)] transition-colors group-hover:bg-primary/12 group-hover:text-primary">
                  <Icon className="size-4" strokeWidth={1.6} aria-hidden />
                </span>
                <div>
                  <h3 className="text-[15px] font-semibold tracking-[-0.01em] text-[var(--sa-text-title)]">
                    {a.titulo}
                  </h3>
                  <p className="mt-1 text-[13px] leading-snug text-[var(--sa-text-secondary)]">
                    {a.texto}
                  </p>
                </div>
                <p className="text-[12px] text-[var(--sa-text-tertiary)]">{a.pie}</p>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
