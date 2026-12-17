import Link from "next/link";

import { cn } from "@/lib/utils";
import { SOPORTE_ESTADO_LABEL } from "@/lib/soporte";
import type { SupportRequestStatus } from "@/types";

const RUTA = "/superadmin/soporte";

/**
 * Los estados por los que se filtra el tablero, en el orden del proceso.
 *
 * RECHAZADA no esta: es un final poco frecuente y anadirlo daria siete pestanas
 * para una pantalla que se recorre de un vistazo. Sigue saliendo en "Todas" y
 * contando en su cifra, asi que no se esconde: solo no tiene atajo propio.
 */
const ESTADOS: SupportRequestStatus[] = [
  "SOLICITADA",
  "AGENDADA",
  "EN_CURSO",
  "FINALIZADA",
];

/**
 * Las pestanas del tablero de soporte.
 *
 * <b>Enlaces y no estado del navegador</b>, por lo mismo que las de la ficha de
 * un negocio: cada pestana trae sus propias filas del servidor, la lista viene
 * acotada, y filtrar en el navegador solo escondería parte de lo que ya llego.
 * Ademas el filtro viaja en la URL, asi que se puede pegar por chat y sobrevive
 * a un refresco.
 *
 * Cada una lleva su cifra. Las cifras son del total y no de lo que se esta
 * mirando: es lo que permite ver "3 en cola" desde la pestana de finalizadas.
 */
export function SoporteTabs({
  activa,
  counts,
}: {
  activa: SupportRequestStatus | null;
  counts: Record<SupportRequestStatus, number>;
}) {
  const total = Object.values(counts).reduce((a, b) => a + b, 0);

  return (
    <div
      className="mb-5 flex flex-wrap gap-1 border-b border-[var(--sa-lines,var(--border))]"
      role="tablist"
      aria-label="Estado de las solicitudes"
    >
      <Pestana href={RUTA} label="Todas" cifra={total} activa={activa === null} />

      {ESTADOS.map((estado) => (
        <Pestana
          key={estado}
          href={`${RUTA}?status=${estado}`}
          label={SOPORTE_ESTADO_LABEL[estado]}
          cifra={counts[estado] ?? 0}
          activa={activa === estado}
        />
      ))}
    </div>
  );
}

function Pestana({
  href,
  label,
  cifra,
  activa,
}: {
  href: string;
  label: string;
  cifra: number;
  activa: boolean;
}) {
  return (
    <Link
      href={href}
      role="tab"
      aria-selected={activa}
      className={cn(
        "relative -mb-px flex items-center gap-1.5 px-3 pb-2.5 pt-1 text-sm font-medium transition-colors",
        activa
          ? "text-foreground after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-foreground"
          : "text-muted-foreground hover:text-foreground",
      )}
    >
      {label}
      <span
        className={cn(
          "rounded-full px-1.5 py-0.5 text-[11px] font-medium tabular-nums",
          activa ? "bg-secondary text-secondary-foreground" : "bg-muted text-muted-foreground",
        )}
      >
        {cifra}
      </span>
    </Link>
  );
}

/** El estado pedido, o null -"todas"- si viene cualquier otra cosa en la URL. */
export function estadoDe(valor: string | undefined): SupportRequestStatus | null {
  const validos: SupportRequestStatus[] = [
    "SOLICITADA",
    "AGENDADA",
    "EN_CURSO",
    "FINALIZADA",
    "CANCELADA",
    "RECHAZADA",
  ];
  return validos.includes(valor as SupportRequestStatus)
    ? (valor as SupportRequestStatus)
    : null;
}
