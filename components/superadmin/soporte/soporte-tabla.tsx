import Link from "next/link";
import { CalendarClock, ChevronRight, Clock, ImageIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  SOPORTE_ESTADO_LABEL,
  SOPORTE_ESTADO_TONO,
  diasEsperando,
  duracionLegible,
  fechaLarga,
  soloElDia,
} from "@/lib/soporte";
import type { SupportQueueRow } from "@/types";

/**
 * El tablero de soporte: una fila por solicitud, con su negocio.
 *
 * Cards en movil y tabla en escritorio, igual que el censo de negocios, y con
 * el mismo contenedor redondeado: es la misma clase de pantalla y no habia
 * razon para inventarle un aspecto propio.
 *
 * <b>Cada fila contesta las cuatro preguntas del dia</b>: de quien es, en que
 * va, desde cuando espera y para cuando quedo. Lo que NO sale es la descripcion
 * completa —va recortada— porque el texto de un cliente puede ser un parrafo y
 * una tabla con parrafos deja de leerse de un vistazo. Esta entera en el
 * detalle, a un clic.
 */
export function SoporteTabla({ filas }: { filas: SupportQueueRow[] }) {
  return (
    <>
      {/* ── Movil: cards ──────────────────────────────────────── */}
      <ul className="space-y-3 md:hidden">
        {filas.map((f) => (
          <li
            key={f.request.id}
            className="rounded-[var(--radius-lg,22px)] border border-[var(--sa-border-soft,var(--border))] bg-card p-5 shadow-[var(--sa-shadow-card,none)]"
          >
            <div className="flex items-start justify-between gap-3">
              <Link
                href={`/superadmin/soporte/${f.request.id}`}
                className="flex min-w-0 items-center gap-1 text-[15px] font-medium hover:underline"
              >
                <span className="truncate">{f.business.name}</span>
                <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
              </Link>
              <Badge variant={SOPORTE_ESTADO_TONO[f.request.status]}>
                {SOPORTE_ESTADO_LABEL[f.request.status]}
              </Badge>
            </div>

            <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
              {f.request.description}
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-[var(--sa-lines,var(--border))] pt-3 text-[13px] text-muted-foreground">
              <Espera creadaEl={f.request.createdAt} pendiente={esPendiente(f)} />
              <Programada fila={f} />
              <Imagenes cuantas={f.evidenceCount} />
            </div>
          </li>
        ))}
      </ul>

      {/* ── Escritorio: tabla ─────────────────────────────────── */}
      <div className="hidden overflow-hidden rounded-[var(--radius-lg,22px)] border border-[var(--sa-border-soft,var(--border))] bg-card shadow-[var(--sa-shadow-card,none)] md:block">
        <table className="w-full text-[14px]">
          <thead>
            <tr className="border-b border-[var(--sa-lines,var(--border))] text-left">
              {/* La solicitud se lleva el ancho que sobra: es la columna que
                  se lee, y sin repartirlo la tabla la estrangula para dejarle
                  sitio a la fecha, que va en una linea y no lo necesita. */}
              <Th className="w-[34%]">Negocio</Th>
              <Th className="w-[38%]">Solicitud</Th>
              <Th>Estado</Th>
              <Th>Pedida</Th>
              <Th>Programada</Th>
              <th scope="col" className="px-6 py-3">
                <span className="sr-only">Abrir</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {filas.map((f) => (
              <tr
                key={f.request.id}
                className="border-b border-[var(--sa-lines,var(--border))] transition-colors duration-150 last:border-0 hover:bg-[var(--sa-surface-selected,var(--accent))]"
              >
                <td className="px-6 py-4 align-top font-medium">
                  <Link
                    href={`/superadmin/soporte/${f.request.id}`}
                    className="hover:underline"
                  >
                    {f.business.name}
                  </Link>
                  <p className="mt-0.5 font-mono text-xs font-normal text-muted-foreground">
                    {f.business.slug}
                  </p>
                </td>

                <td className="px-6 py-4 align-top">
                  <p className="line-clamp-2 text-muted-foreground">
                    {f.request.description}
                  </p>
                  <Imagenes cuantas={f.evidenceCount} className="mt-1" />
                </td>

                <td className="px-6 py-4 align-top">
                  <Badge variant={SOPORTE_ESTADO_TONO[f.request.status]}>
                    {SOPORTE_ESTADO_LABEL[f.request.status]}
                  </Badge>
                </td>

                <td className="whitespace-nowrap px-6 py-4 align-top text-muted-foreground">
                  <Espera creadaEl={f.request.createdAt} pendiente={esPendiente(f)} />
                </td>

                {/* Sin whitespace-nowrap: con la fecha en una sola linea esta
                    columna se lleva casi trescientos pixeles y estrangula a la
                    de la solicitud, que es la que hay que leer. */}
                <td className="px-6 py-4 align-top text-muted-foreground">
                  <Programada fila={f} />
                </td>

                <td className="px-6 py-4 align-top">
                  <Link
                    href={`/superadmin/soporte/${f.request.id}`}
                    aria-label={`Abrir la solicitud de ${f.business.name}`}
                    className="flex justify-end text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <ChevronRight className="size-4" aria-hidden />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function Th({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <th
      scope="col"
      className={cn(
        "px-6 py-3 text-[13px] font-medium text-[var(--sa-text-tertiary,var(--muted-foreground))]",
        className,
      )}
    >
      {children}
    </th>
  );
}

/** Si esta esperando a que alguien le ponga fecha. */
function esPendiente(f: SupportQueueRow) {
  return f.request.status === "SOLICITADA";
}

/**
 * Cuando se pidio y, si sigue esperando fecha, cuanto lleva.
 *
 * Los dias solo se ensenan en las que estan en cola: en una ya agendada la
 * espera dejo de ser el dato que decide nada, y pintarla igual haria que una
 * solicitud atendida ayer pareciera un problema por llevar diez dias abierta.
 */
function Espera({ creadaEl, pendiente }: { creadaEl: string; pendiente: boolean }) {
  const dias = diasEsperando(creadaEl);

  return (
    <span className="inline-flex flex-col">
      <span>{soloElDia(creadaEl)}</span>
      {pendiente && dias > 0 && (
        <span className="inline-flex items-center gap-1 text-xs text-[var(--warning)]">
          <Clock className="size-3" aria-hidden />
          {dias === 1 ? "1 dia esperando" : `${dias} dias esperando`}
        </span>
      )}
    </span>
  );
}

/**
 * Si el cliente adjunto imagenes, cuantas.
 *
 * Nada cuando no trae ninguna: es lo normal, y un cero en cada fila seria ruido
 * que no ayuda a decidir cual abrir primero.
 */
function Imagenes({ cuantas, className }: { cuantas: number; className?: string }) {
  if (!cuantas) return null;
  return (
    <span className={cn("inline-flex items-center gap-1 text-xs text-muted-foreground", className)}>
      <ImageIcon className="size-3 shrink-0" aria-hidden />
      {cuantas === 1 ? "1 imagen adjunta" : `${cuantas} imagenes adjuntas`}
    </span>
  );
}

/** La fecha del mantenimiento, si ya la tiene. */
function Programada({ fila }: { fila: SupportQueueRow }) {
  if (!fila.appointment) {
    return <span className="text-[var(--sa-text-tertiary,var(--muted-foreground))]">—</span>;
  }

  return (
    <span className="inline-flex items-start gap-1.5">
      <CalendarClock className="mt-0.5 size-3.5 shrink-0" aria-hidden />
      <span className="min-w-[9rem]">
        {fechaLarga(fila.appointment.scheduledAt)}
        {` · ${duracionLegible(fila.appointment.durationMin)}`}
      </span>
    </span>
  );
}
