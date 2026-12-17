import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";

/**
 * Cuanto cambio una cifra respecto al mes anterior.
 *
 * `null` no es cero. Cero significa "el mes pasado hubo lo mismo"; null
 * significa que el mes pasado no hubo nada con que comparar, y se dice con
 * palabras en vez de pintar un 0% que seria mentira. El backend manda null
 * exactamente en ese caso.
 *
 * Solo elementos en linea: esto vive dentro del <p> del pie de MetricCard.
 */
export function Variacion({
  porcentaje,
  contra,
}: {
  porcentaje: number | null;
  contra: string;
}) {
  if (porcentaje === null) {
    return <span>sin comparacion con {contra}</span>;
  }

  if (porcentaje === 0) {
    return (
      <span className="inline-flex items-center gap-1">
        <Minus className="size-3" aria-hidden />
        igual que {contra}
      </span>
    );
  }

  const sube = porcentaje > 0;
  const Icono = sube ? ArrowUpRight : ArrowDownRight;

  return (
    <span className="inline-flex items-center gap-1">
      <span
        className={
          sube
            ? "inline-flex items-center gap-0.5 font-medium text-[var(--success)]"
            : "inline-flex items-center gap-0.5 font-medium text-destructive"
        }
      >
        <Icono className="size-3" aria-hidden />
        {sube ? "+" : ""}
        {porcentaje}%
      </span>
      <span>vs. {contra}</span>
    </span>
  );
}
