import { CalendarClock, CheckCircle2, PlayCircle, UserCheck, XCircle } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  CITA_ESTADO_LABEL,
  CITA_ESTADO_TONO,
  duracionLegible,
  fechaLarga,
} from "@/lib/soporte";
import { CerrarIntervencion } from "@/components/superadmin/soporte/cerrar-intervencion";
import { ReporteMantenimiento } from "@/components/superadmin/soporte/reporte-mantenimiento";
import type { SupportAppointment, SupportReport, SupportSession } from "@/types";

/**
 * Todas las citas de una solicitud, de la mas nueva a la mas vieja.
 *
 * <b>Incluidas las canceladas.</b> Son el historial de intentos y es lo que
 * explica por que algo lleva tres semanas abierto: sin ellas, una solicitud
 * reagendada cuatro veces se ve igual que una que nadie miro.
 *
 * Cada fila lleva los dos relojes cuando los tiene: el previsto y el real. En
 * una cita terminada lo que interesa es el segundo —cuanto duro de verdad—, y
 * quedarse solo con el primero convertiria el historial en la lista de lo que
 * se prometio.
 *
 * <h3>Y lleva quien entro, que no es lo mismo que quien responde</h3>
 *
 * El responsable es a quien se le asigno el mantenimiento; las sesiones dicen
 * quien estuvo dentro de verdad, cuando entro y cuando salio. Se agenda a nombre
 * de uno y entra otro con mas frecuencia de la que parece, y sin las dos cosas
 * una intervencion terminada no se puede contar entera.
 */
export function HistorialCitas({
  citas,
  sesiones,
  reportes,
}: {
  citas: SupportAppointment[];
  /** Todas las de esta solicitud. Cada fila se queda con las suyas. */
  sesiones: SupportSession[];
  /** Las actas de esta solicitud, borradores incluidos. Como mucho una por cita. */
  reportes: SupportReport[];
}) {
  return (
    <ul className="divide-y divide-border">
      {citas.map((c) => (
        <li key={c.id} className="p-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
            <Badge variant={CITA_ESTADO_TONO[c.status]}>{CITA_ESTADO_LABEL[c.status]}</Badge>
            <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <CalendarClock className="size-3.5" aria-hidden />
              {fechaLarga(c.scheduledAt)} · {duracionLegible(c.durationMin)}
            </p>
          </div>

          <p className="mt-2 whitespace-pre-wrap text-sm">{c.description}</p>

          <p className="mt-1.5 text-xs text-muted-foreground">
            Responsable: {c.assigneeName ?? "sin nombre"}
          </p>

          {(c.startedAt || c.endedAt) && (
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
              {c.startedAt && (
                <span className="inline-flex items-center gap-1.5">
                  <PlayCircle className="size-3.5" aria-hidden />
                  Empezo el {fechaLarga(c.startedAt)}
                </span>
              )}
              {c.endedAt && (
                <span className="inline-flex items-center gap-1.5">
                  {c.status === "FINALIZADA" ? (
                    <CheckCircle2 className="size-3.5" aria-hidden />
                  ) : (
                    <XCircle className="size-3.5" aria-hidden />
                  )}
                  Termino el {fechaLarga(c.endedAt)}
                  {c.realDurationMin != null && ` · duro ${duracionLegible(c.realDurationMin)}`}
                </span>
              )}
            </div>
          )}

          {c.outcome && (
            <div className="mt-2 rounded-lg bg-muted/60 px-3 py-2">
              <p className="text-[11px] uppercase tracking-[0.06em] text-subtle">Resultado</p>
              <p className="mt-0.5 whitespace-pre-wrap text-sm">{c.outcome}</p>
            </div>
          )}

          <Sesiones deLaCita={sesiones.filter((s) => s.appointmentId === c.id)} />

          {/*
            Las acciones solo salen mientras signifiquen algo.

            Una cita finalizada o cancelada no se vuelve a cerrar, y ofrecer el
            boton igual seria ofrecer un error. Ver `active`, que lo calcula el
            backend con el estado.
          */}
          {c.active && <CerrarIntervencion cita={c} />}

          {/*
            El acta, solo bajo un mantenimiento terminado.

            No cabe en una cita agendada -no hay nada que contar-, ni en una en
            curso -lo que se cuente puede cambiar en el rato siguiente-, ni en
            una cancelada, donde no hubo mantenimiento: lo que el cliente
            necesita saber de una cancelacion ya se lo dijimos al cancelarla.
          */}
          {c.status === "FINALIZADA" && (
            <div className="mt-4 border-t border-border pt-4">
              <h3 className="mb-3 text-sm font-medium">Reporte de mantenimiento</h3>
              <ReporteMantenimiento
                cita={c}
                reporte={reportes.find((r) => r.appointmentId === c.id) ?? null}
              />
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

/**
 * Quien estuvo dentro durante esa cita.
 *
 * No sale nada si no entro nadie, que es el caso de una cita agendada y todavia
 * sin atender: una lista vacia con titulo diria que falta algo cuando lo normal
 * es que aun no haya pasado.
 */
function Sesiones({ deLaCita }: { deLaCita: SupportSession[] }) {
  if (deLaCita.length === 0) return null;

  return (
    <ul className="mt-2 space-y-1 border-l-2 border-border pl-3">
      {deLaCita.map((s) => (
        <li key={s.id} className="text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <UserCheck className="size-3.5 shrink-0" aria-hidden />
            <span>
              Atendio <strong>{s.supportUserName ?? "soporte"}</strong> ·{" "}
              {SESION_ESTADO[s.status]} · entro el {fechaLarga(s.startedAt)}
              {s.endedAt && ` y salio el ${fechaLarga(s.endedAt)}`}
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/**
 * Como se llama cada final de una sesion, para quien lee la ficha.
 *
 * "Terminada" y "se acabo el tiempo" son cosas distintas y aqui es donde mas
 * importa distinguirlas: la primera dice que alguien dio el trabajo por hecho y
 * la segunda dice que el reloj llego antes que nadie.
 */
const SESION_ESTADO: Record<SupportSession["status"], string> = {
  ACTIVA: "dentro ahora",
  FINALIZADA: "termino",
  EXPIRADA: "se acabo el tiempo",
};
