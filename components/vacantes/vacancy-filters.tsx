import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import type { Vacancy } from "@/types";

const SELECT_CLASS =
  "h-9 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring";

/** Valores unicos ignorando mayusculas, conservando como se escribio el primero. */
function unicos(valores: string[]): string[] {
  const vistos = new Map<string, string>();
  for (const v of valores) {
    const clave = v.trim().toLowerCase();
    if (!vistos.has(clave)) vistos.set(clave, v);
  }
  return [...vistos.values()].sort((a, b) => a.localeCompare(b, "es"));
}

/**
 * Filtro como formulario GET: la ciudad y la sede viajan en la URL, asi que el
 * resultado es enlazable, sobrevive a un refresco y funciona sin JavaScript.
 *
 * Son selects y no cajas de texto porque el backend filtra por coincidencia
 * exacta: escribir "medellin" a mano contra un "Medellin" con tilde guardado es un cero
 * resultados que nadie entiende. Las opciones salen de las vacantes que
 * existen, que es lo unico por lo que tiene sentido filtrar.
 */
export function VacancyFilters({
  vacancies,
  city,
  branch,
}: {
  vacancies: Vacancy[];
  city?: string;
  branch?: string;
}) {
  const ciudades = unicos(vacancies.map((v) => v.city));
  const sedes = unicos(vacancies.map((v) => v.branch));
  const hayFiltro = Boolean(city || branch);

  return (
    <form className="flex flex-wrap items-end gap-2">
      <div className="w-full max-w-44 space-y-1.5">
        <label htmlFor="filtro-city" className="text-xs font-medium text-muted-foreground">
          Ciudad
        </label>
        <select
          id="filtro-city"
          name="city"
          defaultValue={city ?? ""}
          className={SELECT_CLASS}
        >
          <option value="">Todas</option>
          {ciudades.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div className="w-full max-w-44 space-y-1.5">
        <label htmlFor="filtro-branch" className="text-xs font-medium text-muted-foreground">
          Sede
        </label>
        <select
          id="filtro-branch"
          name="branch"
          defaultValue={branch ?? ""}
          className={SELECT_CLASS}
        >
          <option value="">Todas</option>
          {sedes.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      <Button type="submit" size="sm" variant="outline">
        Filtrar
      </Button>
      {hayFiltro && (
        <ButtonLink href="/vacantes" size="sm" variant="ghost">
          Quitar filtros
        </ButtonLink>
      )}
    </form>
  );
}
