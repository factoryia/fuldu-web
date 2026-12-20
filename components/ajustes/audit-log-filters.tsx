"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { X } from "lucide-react";

import { cn } from "@/lib/utils";
import {
  ACTOR_TIPO_LABEL,
  MODULOS,
  MODULO_LABEL,
  accionesDelModulo,
  esSoporte,
} from "@/lib/audit";
import type { AuditActionOption, AuditActorOption, AuditModule } from "@/types";

/**
 * Los filtros del registro.
 *
 * Escriben en la URL y dejan que la pagina se vuelva a pedir al servidor. No
 * es un rodeo: filtrar en el navegador exigiria traerse los eventos del
 * negocio entero -decenas de miles- para esconder casi todos, y ademas asi el
 * filtro se puede compartir por enlace y sobrevive a recargar la pagina.
 *
 * Cambiar cualquier filtro vuelve a la pagina 1. Quedarse en la 7 de un
 * resultado que ahora tiene dos paginas es la forma mas rapida de que parezca
 * que no hay nada.
 */
export function AuditLogFilters({
  actors,
  actions,
}: {
  actors: AuditActorOption[];
  actions: AuditActionOption[];
}) {
  const router = useRouter();
  const params = useSearchParams();
  const [pendiente, empezar] = useTransition();

  const modulo = (params.get("module") as AuditModule | null) ?? null;
  const accion = params.get("action") ?? "";
  const persona = params.get("persona") ?? "";
  const desde = params.get("from") ?? "";
  const hasta = params.get("to") ?? "";

  const hayFiltros = Boolean(modulo || accion || persona || desde || hasta);

  function aplicar(cambios: Record<string, string>) {
    const siguiente = new URLSearchParams(params.toString());
    for (const [clave, valor] of Object.entries(cambios)) {
      if (valor) siguiente.set(clave, valor);
      else siguiente.delete(clave);
    }
    siguiente.delete("page");
    empezar(() => router.push(`/ajustes/registro?${siguiente}`, { scroll: false }));
  }

  const opcionesDeAccion = accionesDelModulo(actions, modulo);

  return (
    <div
      className={cn(
        "flex flex-wrap items-end gap-3 rounded-xl border border-border bg-card p-3 sm:p-4",
        pendiente && "opacity-60",
      )}
    >
      <Campo etiqueta="Persona">
        <select
          value={persona}
          onChange={(e) => aplicar({ persona: e.target.value })}
          className={ESTILO_SELECT}
        >
          <option value="">Cualquiera</option>
          <optgroup label="Personas">
            {actors
              .filter((a) => a.type === "USUARIO" && a.userId)
              .map((a) => (
                <option key={a.userId} value={`user:${a.userId}`}>
                  {a.name ?? a.email ?? "Sin nombre"}
                  {esSoporte(a) ? " (soporte de fuldu)" : ""}
                </option>
              ))}
          </optgroup>
          <optgroup label="No son personas">
            <option value="type:AGENTE">{ACTOR_TIPO_LABEL.AGENTE}</option>
            <option value="type:SISTEMA">{ACTOR_TIPO_LABEL.SISTEMA}</option>
          </optgroup>
        </select>
      </Campo>

      <Campo etiqueta="Modulo">
        <select
          value={modulo ?? ""}
          // Al cambiar de modulo se suelta la accion: una accion de Equipo con
          // el modulo Catalogo no devuelve nada, y el usuario no entenderia
          // por que su lista quedo vacia.
          onChange={(e) => aplicar({ module: e.target.value, action: "" })}
          className={ESTILO_SELECT}
        >
          <option value="">Todos</option>
          {MODULOS.map((m) => (
            <option key={m} value={m}>
              {MODULO_LABEL[m]}
            </option>
          ))}
        </select>
      </Campo>

      <Campo etiqueta="Accion">
        <select
          value={accion}
          onChange={(e) => aplicar({ action: e.target.value })}
          className={ESTILO_SELECT}
        >
          <option value="">Todas</option>
          {opcionesDeAccion.map((a) => (
            <option key={a.action} value={a.action}>
              {a.etiqueta}
            </option>
          ))}
        </select>
      </Campo>

      <Campo etiqueta="Desde">
        <input
          type="date"
          value={desde}
          max={hasta || undefined}
          onChange={(e) => aplicar({ from: e.target.value })}
          className={ESTILO_SELECT}
        />
      </Campo>

      <Campo etiqueta="Hasta">
        <input
          type="date"
          value={hasta}
          min={desde || undefined}
          onChange={(e) => aplicar({ to: e.target.value })}
          className={ESTILO_SELECT}
        />
      </Campo>

      {hayFiltros && (
        <button
          type="button"
          onClick={() =>
            aplicar({ persona: "", module: "", action: "", from: "", to: "" })
          }
          className="mb-0.5 flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-[13px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <X className="size-3.5" aria-hidden />
          Quitar filtros
        </button>
      )}
    </div>
  );
}

const ESTILO_SELECT =
  "h-9 w-full rounded-lg border border-border bg-background px-2.5 text-[13px] text-foreground outline-none transition-colors focus-visible:border-ring";

function Campo({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
  return (
    <label className="min-w-0 flex-1 basis-40 space-y-1">
      <span className="block text-[11px] uppercase tracking-[0.06em] text-subtle">
        {etiqueta}
      </span>
      {children}
    </label>
  );
}
