import Link from "next/link";
import { CalendarCheck, ChevronRight, UserX } from "lucide-react";

import { AVANCE, ESTADO_SERVICIO, fechaLarga, horario, lugar, masDias, pasoDe } from "@/lib/programacion";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import type { AgendaDeConductor, Servicio } from "@/types";

/** La agenda de un conductor, para el celular: lo de hoy primero. */
export function MisServicios({ agenda, hoy }: { agenda: AgendaDeConductor; hoy: string }) {
  if (!agenda.conductor) {
    return (
      <EmptyState
        icon={UserX}
        title="Tu cuenta no está en la lista de conductores"
        description="Pide a quien administra la flota que ponga en tu ficha de conductor el mismo correo con el que entras."
      />
    );
  }
  const manana = masDias(hoy, 1);
  const abierto = (s: Servicio) => s.estado === "ASIGNADO" || s.estado === "EN_CURSO";
  const grupos: [string, Servicio[]][] = [
    // Uno de ayer que sigue sin cerrar no puede perderse de vista.
    ["Pendientes de antes", agenda.servicios.filter((s) => s.fecha < hoy && abierto(s))],
    ["Hoy", agenda.servicios.filter((s) => s.fecha === hoy)],
    ["Mañana", agenda.servicios.filter((s) => s.fecha === manana)],
    ["Próximos", agenda.servicios.filter((s) => s.fecha > manana)],
  ];
  return (
    <section aria-label="Mis servicios" className="mx-auto w-full max-w-2xl">
      <h2 className="mb-4 text-lg font-semibold">Hola, {agenda.conductor}</h2>
      {grupos.every(([, suyos]) => suyos.length === 0) && (
        <EmptyState icon={CalendarCheck} title="No tienes servicios asignados" description="Cuando te asignen uno, aparece aquí." />
      )}
      <div className="space-y-6">
        {grupos
          .filter(([, suyos]) => suyos.length > 0)
          .map(([titulo, suyos]) => (
            <section key={titulo} aria-label={titulo}>
              <h3 className="mb-2 text-sm font-semibold text-muted-foreground">{titulo}</h3>
              <ul className="space-y-2">
                {suyos.map((s) => (
                  <Tarjeta key={s.id} servicio={s} hoy={hoy} />
                ))}
              </ul>
            </section>
          ))}
      </div>
    </section>
  );
}

function Tarjeta({ servicio: s, hoy }: { servicio: Servicio; hoy: string }) {
  const { label, variant } = AVANCE[pasoDe(s, hoy)] ?? ESTADO_SERVICIO[s.estado];
  return (
    <li>
      <Link
        href={`/flota/servicios/${s.id}`}
        className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 text-sm transition-colors hover:bg-accent"
      >
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-base font-semibold tabular-nums">{horario(s)}</span>
            <Badge variant={variant}>{label}</Badge>
          </div>
          {s.fecha !== hoy && <p className="first-letter:uppercase">{fechaLarga(s.fecha)}</p>}
          <p className="font-medium">
            {lugar(s.origen, s.origenDireccion)} → {lugar(s.destino, s.destinoDireccion)}
          </p>
          <p className="text-muted-foreground">
            {s.cliente} · {s.vehiculo?.placa ?? "Sin vehículo"}
          </p>
        </div>
        <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
      </Link>
    </li>
  );
}
