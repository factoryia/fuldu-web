import { relativeTime } from "@/lib/format";

/**
 * Reloj relativo que no pelea con la hidratacion.
 *
 * "hace 3 minutos" en el servidor y "hace 4 minutos" en el cliente es el
 * mismo instante, un minuto despues. React lo trata como un arbol distinto
 * y regenera la lista. suppressHydrationWarning es el hueco que React deja
 * justo para fechas relativas.
 */
export function RelativeTime({
  iso,
  className,
}: {
  iso: string;
  className?: string;
}) {
  return (
    <time dateTime={iso} className={className} suppressHydrationWarning>
      {relativeTime(iso)}
    </time>
  );
}
