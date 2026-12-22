"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ChevronDown, RotateCw, Search } from "lucide-react";

import { CabeceraDeBandeja } from "@/components/canales/pestanas";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { ESTADO_LABEL, type EstadoDeCanal } from "@/lib/estado-de-canales";
import { cn } from "@/lib/utils";

export type CanalConectado = { id: string; nombre: string; logo: string; detalle: string; estado: EstadoDeCanal; href: string };

export function CanalesConectados({
  canales,
  faltan,
  fallo,
  puedeConectar,
  nuevos,
  plantillas,
  automatico,
}: {
  canales: CanalConectado[];
  /** WhatsApp, Instagram o Messenger, los que aun no tienen cuenta. */
  faltan: { slug: string; nombre: string; logo: string; href: string }[];
  /** No se pudieron leer: decir "Sin conectar" seria mentira. */
  fallo: boolean;
  puedeConectar: boolean;
  /** Lo que se puede anadir. */
  nuevos: { label: string; href: string; logo: string }[];
  plantillas: boolean;
  automatico: boolean;
}) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [actualizando, actualizar] = useTransition();
  const termino = q.trim().toLowerCase();
  const visibles = canales.filter((c) => `${c.nombre} ${c.detalle}`.toLowerCase().includes(termino));
  const porConectar = faltan.filter((c) => c.nombre.toLowerCase().includes(termino));

  return (
    <>
      <CabeceraDeBandeja
        activa="canales"
        plantillas={plantillas}
        automatico={automatico}
        acciones={
          <div className="flex items-center gap-2.5">
            <label className="flex h-9 items-center gap-2 rounded-full border border-foreground/10 bg-foreground/[0.03] px-3">
              <Search className="size-4 text-muted-foreground" strokeWidth={1.5} aria-hidden />
              <input
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Buscar canales"
                aria-label="Buscar canales"
                className="w-40 bg-transparent text-[13px] outline-none"
              />
            </label>
            <button
              type="button"
              aria-label="Actualizar"
              onClick={() => actualizar(() => router.refresh())}
              className="flex size-9 items-center justify-center rounded-full hover:bg-foreground/5"
            >
              <RotateCw className={actualizando ? "size-4 animate-spin" : "size-4"} strokeWidth={1.5} aria-hidden />
            </button>
            <DropdownMenu
              align="end"
              aria-label="Añadir canal"
              triggerClassName="inline-flex h-9 items-center gap-1.5 rounded-full bg-foreground px-4 text-[13px] font-semibold text-background"
              trigger={
                <>
                  Añadir
                  <ChevronDown className="size-3.5" aria-hidden />
                </>
              }
              items={nuevos.map((n) => ({ label: n.label, logo: n.logo, onClick: () => router.push(n.href) }))}
            />
          </div>
        }
      />

      <h2 className="border-b border-border pb-3 text-[15px] font-semibold">Tus canales</h2>
      {fallo ? (
        <p role="alert" className="py-4 text-[13px] text-muted-foreground">
          No pudimos leer tus canales. Pulsa actualizar para intentarlo de nuevo.
        </p>
      ) : visibles.length === 0 && porConectar.length === 0 ? (
        <p className="py-4 text-[13px] text-muted-foreground">Ningún canal coincide.</p>
      ) : (
        <ul>
          {visibles.map((c) => (
            <li key={c.id} className="flex items-center gap-3.5 py-3">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-border">
                {/* eslint-disable-next-line @next/next/no-img-element -- logo estático local */}
                <img src={c.logo} alt="" className="size-[22px] object-contain" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">{c.nombre}</span>
                <span className="block truncate text-[13px] text-muted-foreground">{c.detalle}</span>
                {/* En el celular el estado va debajo: al lado no cabe con el boton. */}
                <Estado estado={c.estado} className="mt-0.5 sm:hidden" />
              </span>
              <Estado estado={c.estado} className="hidden sm:flex" />
              <Link
                href={c.href}
                aria-label={`Administrar ${c.nombre}`}
                className="shrink-0 rounded-[10px] border border-foreground/10 px-3.5 py-1.5 text-[13px] hover:bg-foreground/5"
              >
                Administrar
              </Link>
            </li>
          ))}
          {porConectar.map((c) => (
            <li key={c.slug} className="flex items-center gap-3.5 py-3">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-border">
                {/* eslint-disable-next-line @next/next/no-img-element -- logo estático local */}
                <img src={c.logo} alt="" className="size-[22px] object-contain" />
              </span>
              <span className="min-w-0 flex-1 text-sm font-medium">{c.nombre}</span>
              <Estado estado="sin-conectar" />
              {puedeConectar && (
                <Link
                  href={c.href}
                  aria-label={`Conectar ${c.nombre}`}
                  className="shrink-0 rounded-[10px] bg-foreground px-3.5 py-1.5 text-[13px] font-medium text-background hover:opacity-90"
                >
                  Conectar
                </Link>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function Estado({ estado, className }: { estado: EstadoDeCanal; className?: string }) {
  return (
    <span className={cn("flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground", className)}>
      <span
        aria-hidden
        className={cn(
          "size-1.5 rounded-full",
          estado === "conectado" ? "bg-emerald-500" : estado === "reconectar" ? "bg-amber-500" : "bg-foreground/25",
        )}
      />
      {ESTADO_LABEL[estado]}
    </span>
  );
}
