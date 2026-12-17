"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { Search, X } from "lucide-react";

import { cn } from "@/lib/utils";
import {
  BUSINESS_STATUSES,
  BUSINESS_STATUS_LABEL,
  PROVIDERS,
  PROVIDER_LABEL,
  type PlanRef,
} from "@/types";

/** Cuando se pide un plan concreto, esta palabra pide los que no tienen ninguno. */
const SIN_PLAN = "none";

/**
 * Los filtros del listado de negocios.
 *
 * Escriben en la URL y dejan que la pagina se vuelva a pedir al servidor, igual
 * que los del registro. No es un rodeo: la lista viene paginada, asi que
 * filtrar en el navegador solo esconderia filas de la pagina que ya llego y
 * dejaria el contador diciendo un total que no coincide con lo que se ve.
 * Ademas asi el filtro se puede compartir por enlace y sobrevive a recargar.
 *
 * <b>Se combinan.</b> Estado, plan y proveedor se aplican a la vez y junto con
 * la busqueda: es lo que espera cualquiera que haya usado una tabla filtrable.
 *
 * Cambiar cualquier filtro vuelve a la primera pagina. Quedarse en la septima
 * de un resultado que ahora tiene dos es la forma mas rapida de que parezca que
 * no hay nada.
 */
export function BusinessFilters({ planes }: { planes: PlanRef[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const [pendiente, empezar] = useTransition();

  const q = params.get("q") ?? "";
  const estado = params.get("status") ?? "";
  const plan = params.get("plan") ?? "";
  const proveedor = params.get("provider") ?? "";

  const hayFiltros = Boolean(q || estado || plan || proveedor);

  function aplicar(cambios: Record<string, string>) {
    const siguiente = new URLSearchParams(params.toString());
    for (const [clave, valor] of Object.entries(cambios)) {
      if (valor) siguiente.set(clave, valor);
      else siguiente.delete(clave);
    }
    // Cualquier cambio de filtro vuelve a la primera pagina.
    siguiente.delete("page");
    const cadena = siguiente.toString();
    empezar(() => router.push(cadena ? `/negocios?${cadena}` : "/negocios", { scroll: false }));
  }

  return (
    <div
      className={cn(
        "flex flex-wrap items-end gap-3 rounded-xl border border-border bg-card p-3 sm:p-4",
        pendiente && "opacity-60",
      )}
    >
      {/* Formulario propio para que Enter busque, tambien sin JavaScript
          disponible todavia. El resto de filtros ya estan en la URL y los
          conserva `aplicar`. */}
      <form
        className="min-w-0 flex-1 basis-56 space-y-1"
        onSubmit={(e) => {
          e.preventDefault();
          const valor = new FormData(e.currentTarget).get("q");
          aplicar({ q: typeof valor === "string" ? valor.trim() : "" });
        }}
      >
        <label htmlFor="q" className="block text-[11px] uppercase tracking-[0.06em] text-subtle">
          Buscar
        </label>
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <input
            id="q"
            name="q"
            type="search"
            placeholder="Nombre o slug..."
            defaultValue={q}
            // La X del campo de busqueda deja el valor vacio: se aplica sola,
            // porque nadie pulsa Enter despues de borrar.
            onChange={(e) => {
              if (e.target.value === "" && q) aplicar({ q: "" });
            }}
            className={cn(ESTILO_CAMPO, "pl-9")}
          />
        </div>
      </form>

      <Campo etiqueta="Estado" htmlFor="filtro-estado">
        <select
          id="filtro-estado"
          value={estado}
          onChange={(e) => aplicar({ status: e.target.value })}
          className={ESTILO_CAMPO}
        >
          <option value="">Todos</option>
          {BUSINESS_STATUSES.map((s) => (
            <option key={s} value={s}>
              {BUSINESS_STATUS_LABEL[s]}
            </option>
          ))}
        </select>
      </Campo>

      <Campo etiqueta="Plan" htmlFor="filtro-plan">
        <select
          id="filtro-plan"
          value={plan}
          onChange={(e) => aplicar({ plan: e.target.value })}
          className={ESTILO_CAMPO}
        >
          <option value="">Todos</option>
          {/* "Sin plan" no es un plan y por eso va aparte, no como una opcion
              mas de la lista: es la pregunta de a quien falta asignarle uno. */}
          <option value={SIN_PLAN}>Sin plan</option>
          {planes.map((p) => (
            <option key={p.id} value={p.id}>
              {p.active ? p.title : `${p.title} (retirado)`}
            </option>
          ))}
        </select>
      </Campo>

      <Campo etiqueta="Proveedor" htmlFor="filtro-proveedor">
        <select
          id="filtro-proveedor"
          value={proveedor}
          onChange={(e) => aplicar({ provider: e.target.value })}
          className={ESTILO_CAMPO}
        >
          <option value="">Todos</option>
          {PROVIDERS.map((p) => (
            <option key={p} value={p}>
              {PROVIDER_LABEL[p]}
            </option>
          ))}
        </select>
      </Campo>

      {hayFiltros && (
        <button
          type="button"
          onClick={() => aplicar({ q: "", status: "", plan: "", provider: "" })}
          className="mb-0.5 flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-[13px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <X className="size-3.5" aria-hidden />
          Quitar filtros
        </button>
      )}
    </div>
  );
}

const ESTILO_CAMPO =
  "h-9 w-full rounded-lg border border-border bg-background px-2.5 text-[13px] text-foreground outline-none transition-colors focus-visible:border-ring";

function Campo({
  etiqueta,
  htmlFor,
  children,
}: {
  etiqueta: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0 flex-1 basis-40 space-y-1">
      <label
        htmlFor={htmlFor}
        className="block text-[11px] uppercase tracking-[0.06em] text-subtle"
      >
        {etiqueta}
      </label>
      {children}
    </div>
  );
}
