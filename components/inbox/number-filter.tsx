import Link from "next/link";

import { comoSeLee } from "@/lib/inbox-canal";
import { inboxListHref, type InboxEstado } from "@/lib/inbox-nav";
import { cn } from "@/lib/utils";

export { comoSeLee };

export type NumeroDelNegocio = { id: string; label: string };

/**
 * Cual de los numeros del negocio se esta mirando.
 *
 * Solo aparece cuando hay mas de uno. Con un unico numero conectado -que es
 * el caso de casi todos- esta fila seria una pregunta sin alternativas, y la
 * bandeja tiene poco ancho como para gastarlo en eso.
 *
 * Va como enlaces, igual que los demas filtros: el numero viaja en la URL, y
 * asi sobrevive a un refresco y se puede compartir.
 */
export function NumberFilter({
  numeros,
  activo,
  estado = "abiertas",
  filtro,
  query,
  canal,
}: {
  numeros: NumeroDelNegocio[];
  /** El id del canal elegido. undefined es "todos". */
  activo?: string;
  /** Bandeja o archivados. Cambiar de numero no cambia de lista. */
  estado?: InboxEstado;
  filtro?: string;
  query?: string;
  canal?: string;
}) {
  if (numeros.length < 2) return null;

  // Solo cambia el numero: el resto del contexto viaja intacto, con el mismo
  // constructor de enlaces que usan la barra de filtros y el menu.
  function href(id?: string) {
    return inboxListHref({
      estado: estado === "archivadas" ? estado : undefined,
      filtro: filtro && filtro !== "todas" ? filtro : undefined,
      canal,
      numero: id,
      q: query,
    });
  }

  const opciones = [{ id: undefined, label: "Todos" }, ...numeros];

  return (
    <div
      className="flex items-center gap-1.5 overflow-x-auto scrollbar-none"
      role="group"
      aria-label="Numero de WhatsApp"
    >
      {opciones.map(({ id, label }) => {
        const seleccionado = id === activo;
        return (
          <Link
            key={id ?? "todos"}
            href={href(id)}
            aria-current={seleccionado ? "true" : undefined}
            className={cn(
              "shrink-0 rounded-lg border px-2.5 py-1 text-[12px] tabular-nums transition-colors",
              seleccionado
                ? "border-transparent bg-tab-active font-medium text-tab-active-foreground"
                : "border-border text-muted-foreground hover:bg-accent",
            )}
          >
            {id ? comoSeLee(label) : label}
          </Link>
        );
      })}
    </div>
  );
}
