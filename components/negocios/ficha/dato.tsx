import type { ReactNode } from "react";

import { RelativeTime } from "@/components/relative-time";

/**
 * Un dato de la ficha: su etiqueta y su valor.
 *
 * Existe porque la pestana General son quince pares de estos y repetir el mismo
 * par de clases quince veces acaba con quince variantes ligeramente distintas.
 *
 * Cuando no hay valor se escribe la ausencia -"Sin registrar", "Nunca"- y no se
 * deja el hueco en blanco. Un campo vacio se lee como "esto no cargo"; una
 * ausencia escrita se lee como lo que es, que es justo lo que soporte vino a
 * averiguar.
 */
export function Dato({
  label,
  children,
  vacio = "Sin registrar",
}: {
  label: string;
  children?: ReactNode;
  /** Que decir cuando no hay valor. */
  vacio?: string;
}) {
  const hayValor = children !== null && children !== undefined && children !== "";

  return (
    <div className="min-w-0 space-y-0.5">
      <dt className="text-xs font-medium uppercase tracking-[0.06em] text-subtle">{label}</dt>
      <dd className={hayValor ? "truncate text-sm" : "truncate text-sm text-muted-foreground"}>
        {hayValor ? children : vacio}
      </dd>
    </div>
  );
}

/**
 * Una fecha con el "hace cuanto" al lado.
 *
 * Las dos cosas y no una: "hace 3 dias" responde de un vistazo si el negocio
 * esta vivo, y la fecha exacta es la que se cruza con lo que cuenta el cliente
 * ("el martes dejo de llegarme"). Cada una sola obliga a la otra.
 */
export function Fecha({ iso, nunca = "Nunca" }: { iso: string | null; nunca?: string }) {
  if (!iso) return <span className="text-muted-foreground">{nunca}</span>;

  return (
    <span className="inline-flex flex-wrap items-baseline gap-x-1.5">
      <RelativeTime iso={iso} />
      <span className="text-xs text-subtle">{fechaLarga(iso)}</span>
    </span>
  );
}

/** "12 de agosto de 2026, 15:04". La que se cruza con lo que cuenta el cliente. */
export function fechaLarga(iso: string): string {
  return new Intl.DateTimeFormat("es-CO", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "America/Bogota",
  }).format(new Date(iso));
}
