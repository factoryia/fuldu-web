import { CalendarClock } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import { ReporteDeMantenimiento } from "@/components/ajustes/reporte-de-mantenimiento";
import {
  SOPORTE_ESTADO_AYUDA,
  SOPORTE_ESTADO_LABEL,
  SOPORTE_ESTADO_TONO,
  fechaLarga,
  soloElDia,
} from "@/lib/soporte";
import type { SupportRequest } from "@/types";

/**
 * Las solicitudes del negocio, de la mas nueva a la mas vieja.
 *
 * Componente de servidor: no tiene estado ni interaccion, y asi las fechas se
 * formatean una sola vez con la zona del negocio, sin el problema de
 * hidratacion que obligo a la lista de PQRS a escribir su propio formateador.
 *
 * <b>Cada fila dice en que va y que toca hacer.</b> El estado solo, en ingles
 * de enum, no responde la pregunta que trae al cliente aqui: el texto de ayuda
 * al lado es lo que le dice si le toca esperar o estar disponible.
 *
 * No hay boton de cancelar todavia. El backend lo soporta, pero un boton que
 * retira una solicitud ya agendada necesita confirmacion y avisar al otro lado,
 * y eso es de la tarea de notificaciones.
 */
export function SoporteHistorial({ solicitudes }: { solicitudes: SupportRequest[] }) {
  return (
    <Card className="overflow-hidden p-0 shadow-sm">
      <CardHeader className="border-b border-border py-4 sm:px-6">
        <h2 className="text-sm font-medium">Tus solicitudes</h2>
        <p className="text-xs text-muted-foreground">
          Aqui aparece cada solicitud con su estado y, cuando la tenga, la fecha del
          mantenimiento.
        </p>
      </CardHeader>

      <ul className="divide-y divide-border">
        {solicitudes.map((s) => (
          <li key={s.id} className="p-4 sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
              <Badge variant={SOPORTE_ESTADO_TONO[s.status]}>
                {SOPORTE_ESTADO_LABEL[s.status]}
              </Badge>
              <p className="text-xs text-muted-foreground">
                Pedida el {soloElDia(s.createdAt)}
              </p>
            </div>

            <p className="mt-2 whitespace-pre-wrap text-sm">{s.description}</p>

            <p className="mt-2 text-xs text-muted-foreground">
              {SOPORTE_ESTADO_AYUDA[s.status]}
            </p>

            {s.scheduledAt && (
              <p className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-muted/60 px-2.5 py-1.5 text-xs">
                <CalendarClock className="size-3.5 text-muted-foreground" aria-hidden />
                <span>
                  {fechaLarga(s.scheduledAt)}
                  {s.durationMin ? ` · ${duracion(s.durationMin)}` : ""}
                </span>
              </p>
            )}

            {/*
              El reporte, cuando la solicitud ha llegado a alguna parte.

              No sale en una recien pedida ni en una que rechazamos: alli no hubo
              mantenimiento del que levantar acta, y ofrecer el boton seria
              ofrecer un hueco. En las demas puede haberlo -una solicitud con dos
              citas tiene reporte de la primera aunque siga abierta- y por eso no
              se limita a las terminadas.
            */}
            {s.status !== "SOLICITADA" && s.status !== "RECHAZADA" && (
              <ReporteDeMantenimiento requestId={s.id} />
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}

/**
 * "90 minutos" se lee peor que "1 h 30 min" cuando pasa de la hora.
 *
 * Se arma a mano y no con un formateador de duraciones: es una linea, y las
 * unidades relativas de Intl dan "1,5 horas", que nadie escribe asi.
 */
function duracion(minutos: number): string {
  if (minutos < 60) return `${minutos} min`;

  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  return resto === 0 ? `${horas} h` : `${horas} h ${resto} min`;
}
