"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, MoreHorizontal, Plus, Search } from "lucide-react";

import { COMPLEMENTOS } from "@/lib/complementos";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { LogoComplemento } from "@/components/ajustes/logo-complemento";

type Complemento = (typeof COMPLEMENTOS)[number];

export function ComplementosCatalog({
  instalados,
}: {
  /** ids de COMPLEMENTOS que este negocio ya tiene conectados. */
  instalados: readonly string[];
}) {
  const [q, setQ] = useState("");
  const query = q.trim().toLowerCase();

  const lista = useMemo(() => {
    if (!query) return COMPLEMENTOS;
    return COMPLEMENTOS.filter(
      (c) =>
        c.nombre.toLowerCase().includes(query) ||
        c.detalle.toLowerCase().includes(query),
    );
  }, [query]);

  const puestos = COMPLEMENTOS.filter((c) => instalados.includes(c.id));
  const buscando = query.length > 0;

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Complementos</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Conecta tus herramientas favoritas a la bandeja.
          </p>
        </div>
        <div className="relative w-full sm:w-64 sm:shrink-0">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar complementos"
            aria-label="Buscar complementos"
            className="h-9 rounded-full bg-muted/50 pl-9 shadow-none"
          />
        </div>
      </div>

      {!buscando && puestos.length > 0 && (
        <section className="mt-10">
          <h2 className="flex items-center gap-0.5 text-sm font-medium">
            Instalados
            <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
          </h2>
          <ul className="mt-3 flex flex-wrap gap-2.5">
            {puestos.map((c) => (
              <li key={c.id}>
                <Link
                  href={c.href}
                  title={c.nombre}
                  className="transition-opacity hover:opacity-80"
                >
                  <LogoComplemento src={c.logo} alt={c.nombre} size={44} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-10">
        <h2 className="text-sm font-medium">{buscando ? "Resultados" : "Popular"}</h2>
        {lista.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">Ningun complemento coincide.</p>
        ) : (
          <ul className="mt-2 grid grid-cols-1 gap-x-10 md:grid-cols-2">
            {lista.map((c) => (
              <li key={c.id}>
                <FilaComplemento complemento={c} puesto={instalados.includes(c.id)} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function FilaComplemento({
  complemento: c,
  puesto,
}: {
  complemento: Complemento;
  puesto: boolean;
}) {
  return (
    <Link
      href={c.href}
      className={cn(
        "flex items-center gap-3.5 rounded-2xl px-2.5 py-3.5 transition-colors",
        "hover:bg-muted/70",
      )}
    >
      <LogoComplemento src={c.logo} size={40} />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{c.nombre}</p>
        <p className="mt-0.5 truncate text-xs text-muted-foreground">{c.detalle}</p>
      </div>
      <span
        className="flex size-9 shrink-0 items-center justify-center rounded-full text-muted-foreground"
        aria-hidden
      >
        {puesto ? <MoreHorizontal className="size-4.5" /> : <Plus className="size-4.5" />}
      </span>
      <span className="sr-only">{puesto ? `Abrir ${c.nombre}` : `Instalar ${c.nombre}`}</span>
    </Link>
  );
}
