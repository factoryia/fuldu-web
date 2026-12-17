"use client";

import { X } from "lucide-react";

import { Button } from "@/components/ui/button";

/**
 * Pantalla 0 del tour: bienvenida centrada, estilo consola.
 *
 * Antes de resaltar botones de la interfaz, cuenta que hay y ofrece empezar
 * o pasar. Sin esto el tour arranca de golpe sobre un menu que el dueno
 * todavia no entiende.
 */
export function TourBienvenida({
  titulo,
  novedades,
  invitacion,
  paso,
  total,
  onEmpezar,
  onSaltar,
}: {
  titulo: string;
  novedades: { titulo: string; texto: string }[];
  invitacion: string;
  paso: number;
  total: number;
  onEmpezar: () => void;
  onSaltar: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tour-bienvenida-titulo"
    >
      <div className="relative w-full max-w-[440px] rounded-2xl border border-border bg-card p-6 shadow-xl sm:p-7">
        <button
          type="button"
          onClick={onSaltar}
          aria-label="Cerrar"
          className="absolute right-3 top-3 rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <X className="size-4" aria-hidden />
        </button>

        <h2
          id="tour-bienvenida-titulo"
          className="pr-8 text-[22px] font-semibold tracking-[-0.02em] text-foreground"
        >
          {titulo}
        </h2>

        <p className="mt-5 text-[13px] font-medium uppercase tracking-[0.06em] text-muted-foreground">
          Novedades
        </p>
        <ul className="mt-2.5 space-y-3">
          {novedades.map((n) => (
            <li key={n.titulo} className="flex gap-2.5 text-[14px] leading-snug">
              <span
                className="mt-2 size-1.5 shrink-0 rounded-full bg-primary"
                aria-hidden
              />
              <span>
                <span className="font-semibold text-foreground">{n.titulo}</span>
                <span className="text-muted-foreground"> — {n.texto}</span>
              </span>
            </li>
          ))}
        </ul>

        <p className="mt-5 text-[14px] leading-relaxed text-muted-foreground">{invitacion}</p>

        <div className="mt-6 flex items-center justify-between gap-3">
          <span className="text-[13px] tabular-nums text-muted-foreground">
            {paso}/{total}
          </span>
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" onClick={onSaltar}>
              Ahora mismo no
            </Button>
            <Button type="button" onClick={onEmpezar}>
              Haz el tour
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
