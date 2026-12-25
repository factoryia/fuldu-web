"use client";

import { useMemo, useState } from "react";
import { ClipboardList } from "lucide-react";

import { cn } from "@/lib/utils";
import { EmptyState } from "@/components/ui/empty-state";
import { PQRS_TYPE_LABEL, type PqrsCase, type PqrsType } from "@/types";
import { PqrsList } from "./pqrs-list";

type Filtro = "pendientes" | "todas" | PqrsType;

const FILTROS: { id: Filtro; label: string }[] = [
  // "Pendientes" va primero y es el que arranca: es la unica pregunta que
  // alguien se hace al abrir esta pantalla por la manana.
  { id: "pendientes", label: "Pendientes" },
  { id: "todas", label: "Todas" },
  { id: "QUEJA", label: PQRS_TYPE_LABEL.QUEJA },
  { id: "RECLAMO", label: PQRS_TYPE_LABEL.RECLAMO },
  { id: "PETICION", label: PQRS_TYPE_LABEL.PETICION },
  { id: "SUGERENCIA", label: PQRS_TYPE_LABEL.SUGERENCIA },
  { id: "FELICITACION", label: PQRS_TYPE_LABEL.FELICITACION },
];

/**
 * La lista de casos con sus filtros.
 *
 * El filtrado pasa en el cliente sobre lo que ya trajo el servidor. El backend
 * acepta los mismos filtros por si algun dia la lista no cabe, pero mientras
 * quepa, cambiar de pestana no deberia costar una vuelta de red.
 */
export function PqrsView({
  cases,
  businessId,
}: {
  cases: PqrsCase[];
  businessId: string;
}) {
  const [filtro, setFiltro] = useState<Filtro>("pendientes");

  const visibles = useMemo(() => {
    if (filtro === "todas") return cases;
    if (filtro === "pendientes") return cases.filter((c) => c.open);
    return cases.filter((c) => c.type === filtro);
  }, [cases, filtro]);

  const cuenta = useMemo(() => {
    const n: Partial<Record<Filtro, number>> = {
      todas: cases.length,
      pendientes: cases.filter((c) => c.open).length,
    };
    for (const c of cases) n[c.type] = (n[c.type] ?? 0) + 1;
    return n;
  }, [cases]);

  if (cases.length === 0) {
    return (
      <EmptyState
        icon={ClipboardList}
        title="No hay casos registrados"
        description="Registra uno desde aqui, o deja que tus agentes los registren solos cuando un cliente ponga una queja por WhatsApp."
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1" role="tablist" aria-label="Filtrar casos">
        {FILTROS.map((f) => {
          // Un filtro de tipo que no tiene ni un caso solo sirve para llevar a
          // una lista vacia: no se pinta.
          if (f.id !== "todas" && f.id !== "pendientes" && !cuenta[f.id]) return null;

          return (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={filtro === f.id}
              onClick={() => setFiltro(f.id)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
                filtro === f.id
                  ? "bg-primary-solid text-primary-foreground"
                  : "text-muted-foreground hover:bg-accent",
              )}
            >
              {f.label}
              <span className="tabular-nums opacity-70">{cuenta[f.id] ?? 0}</span>
            </button>
          );
        })}
      </div>

      {visibles.length === 0 ? (
        <p className="rounded-xl border border-border px-4 py-8 text-center text-sm text-muted-foreground">
          {filtro === "pendientes"
            ? "Nada pendiente. Todos los casos estan resueltos o cerrados."
            : "No hay casos de ese tipo."}
        </p>
      ) : (
        <PqrsList cases={visibles} businessId={businessId} />
      )}
    </div>
  );
}
