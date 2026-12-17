"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { X } from "lucide-react";

import { cn } from "@/lib/utils";
import { ACCIONES, ACCION_LABEL } from "@/lib/access-log";
import type { AuthActorOption } from "@/types";

/**
 * Los filtros del registro de accesos.
 *
 * Escriben en la URL y dejan que la pagina se vuelva a pedir al servidor, igual
 * que los de auditoria: filtrar en el navegador exigiria traerse los accesos
 * del negocio entero -y esta tabla crece mas rapido que ninguna- para esconder
 * casi todos.
 *
 * Son menos que los de auditoria porque {@code AuthQuery} soporta menos, y eso
 * es deliberado: aqui no hay modulos ni tipos de actor. Ofrecer un desplegable
 * que el backend no sabe filtrar seria prometer algo que no ocurre.
 *
 * La pestana (`vista`) se conserva al aplicar cualquier filtro: quitarla
 * devolveria a Actividad en cuanto alguien tocara un desplegable. Solo la
 * pantalla del negocio tiene pestanas, y por eso la pide quien la tiene en vez
 * de escribirse aqui.
 *
 * <b>Sirve a las dos bitacoras de accesos.</b> En la de plataforma no hay
 * desplegable de personas: esas filas no tienen cuenta detras -son intentos
 * contra correos que no existen- y el backend ni siquiera acepta el parametro.
 * Sin `actors` el campo no se pinta, en lugar de pintarlo vacio prometiendo un
 * filtro que no filtra.
 */
export function AccessLogFilters({
  actors,
  vista,
}: {
  /** Las personas del registro. Sin lista, no hay filtro de persona. */
  actors?: AuthActorOption[];
  /** La pestana que hay que conservar al filtrar, si la pantalla tiene. */
  vista?: "accesos";
}) {
  const router = useRouter();
  const params = useSearchParams();
  const pathname = usePathname();
  const [pendiente, empezar] = useTransition();

  const persona = params.get("userId") ?? "";
  const accion = params.get("action") ?? "";
  const desde = params.get("from") ?? "";
  const hasta = params.get("to") ?? "";

  const hayFiltros = Boolean(persona || accion || desde || hasta);

  function aplicar(cambios: Record<string, string>) {
    const siguiente = new URLSearchParams(params.toString());
    for (const [clave, valor] of Object.entries(cambios)) {
      if (valor) siguiente.set(clave, valor);
      else siguiente.delete(clave);
    }
    // Cambiar un filtro vuelve a la pagina 1: quedarse en la 7 de un resultado
    // que ahora tiene dos paginas es la forma mas rapida de que parezca que no
    // hay nada.
    siguiente.delete("page");
    if (vista) siguiente.set("vista", vista);
    // El destino sale de la ruta actual: los mismos filtros pintan la pantalla
    // del negocio y la de plataforma, y una ruta escrita aqui habria sacado de
    // la suya a quien filtrara desde la otra.
    empezar(() => router.push(`${pathname}?${siguiente}`, { scroll: false }));
  }

  return (
    <div
      className={cn(
        "flex flex-wrap items-end gap-3 rounded-xl border border-border bg-card p-3 sm:p-4",
        pendiente && "opacity-60",
      )}
    >
      {actors && (
        <Campo etiqueta="Persona">
          <select
            value={persona}
            onChange={(e) => aplicar({ userId: e.target.value })}
            className={ESTILO_SELECT}
          >
            <option value="">Cualquiera</option>
            {actors.map((a) => (
              <option key={a.userId} value={a.userId}>
                {a.email}
              </option>
            ))}
          </select>
        </Campo>
      )}

      <Campo etiqueta="Evento">
        <select
          value={accion}
          onChange={(e) => aplicar({ action: e.target.value })}
          className={ESTILO_SELECT}
        >
          <option value="">Todos</option>
          {ACCIONES.map((a) => (
            <option key={a} value={a}>
              {ACCION_LABEL[a]}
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
          onClick={() => aplicar({ userId: "", action: "", from: "", to: "" })}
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
