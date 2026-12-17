"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, ChevronDown, FileText } from "lucide-react";

import { reportesDelNegocioAction } from "@/lib/actions/soporte";
import { duracionLegible, fechaLarga } from "@/lib/soporte";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { BusinessSupportReport, SupportOutcome } from "@/types";

/**
 * El reporte del mantenimiento, como lo lee el cliente.
 *
 * <h3>Se pide al pulsar, no al cargar la pantalla</h3>
 *
 * El historial puede traer cincuenta solicitudes y casi nadie abre ninguna: una
 * consulta por fila al entrar serian cincuenta viajes para pintar una lista.
 * Asi se paga solo el que se mira.
 *
 * <h3>Y no necesita nada de la sesion de soporte</h3>
 *
 * Ni la hubo nunca por este lado. Esto se lee meses despues, con el acceso de
 * soporte caducado hace mucho y sin que quede rastro de ningun token: la sesion
 * era temporal y el reporte es historico. Es la unica linea que hay que
 * entender de toda esta pantalla.
 *
 * <h3>Lo que NO sale aqui</h3>
 *
 * Los borradores -el backend no los manda: un diagnostico que todavia puede
 * cambiar es peor que ninguno, porque se lee una vez- y los identificadores
 * internos de la cita, de las sesiones y de las cuentas de soporte. Del equipo
 * que atendio sale el nombre, que es a lo que el cliente tiene derecho.
 */
export function ReporteDeMantenimiento({ requestId }: { requestId: string }) {
  const [abierto, setAbierto] = useState(false);
  const [reportes, setReportes] = useState<BusinessSupportReport[] | null>(null);
  const [error, setError] = useState<string | undefined>();
  const [cargando, empezar] = useTransition();

  function alternar() {
    if (abierto) {
      setAbierto(false);
      return;
    }
    setAbierto(true);

    // Solo la primera vez: el reporte entregado ya no cambia, asi que volver a
    // pedirlo al abrir y cerrar seria pedir dos veces lo mismo.
    if (reportes !== null) return;

    empezar(async () => {
      const r = await reportesDelNegocioAction(requestId);
      setError(r.error);
      setReportes(r.reportes ?? []);
    });
  }

  return (
    <div className="mt-3">
      <Button size="sm" variant="ghost" onClick={alternar} disabled={cargando}>
        <FileText aria-hidden />
        {cargando ? "Abriendo..." : abierto ? "Ocultar el reporte" : "Ver el reporte"}
        <ChevronDown
          className={`size-3.5 transition-transform ${abierto ? "rotate-180" : ""}`}
          aria-hidden
        />
      </Button>

      {abierto && !cargando && (
        <div className="mt-2 space-y-3">
          {error && <Alert variant="error">{error}</Alert>}

          {!error && reportes?.length === 0 && (
            <p className="rounded-lg bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
              Todavia no hay reporte de este mantenimiento. Te avisamos en cuanto
              este listo.
            </p>
          )}

          {reportes?.map((r) => <Acta key={r.id} reporte={r} />)}
        </div>
      )}
    </div>
  );
}

/** Un mantenimiento contado entero. */
function Acta({ reporte }: { reporte: BusinessSupportReport }) {
  return (
    <article className="rounded-lg border border-border p-3">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
        <Badge variant={TONO[reporte.outcome ?? "NO_RESUELTO"]}>
          {reporte.outcomeLabel ?? "Sin resultado"}
        </Badge>
        <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <CheckCircle2 className="size-3.5" aria-hidden />
          {fechaLarga(reporte.scheduledAt)}
        </p>
      </div>

      <p className="mt-2 text-xs text-muted-foreground">
        {reporte.technicians.length > 0 && (
          <>
            Lo atendio <strong>{reporte.technicians.join(", ")}</strong>
            {" · "}
          </>
        )}
        {/*
          Los dos relojes: lo que se dijo que iba a durar y lo que duro. El
          segundo lo calcula el sistema con las horas de entrada y salida, no
          con lo que nadie apunto a mano.
        */}
        Planificado {duracionLegible(reporte.plannedMinutes)} · trabajados{" "}
        {duracionLegible(reporte.workedMinutes)}
      </p>

      <div className="mt-3 space-y-3">
        <Bloque titulo="Que encontramos" texto={reporte.diagnosis} />
        <Bloque titulo="Que hicimos" texto={reporte.work} />
        <Bloque titulo="Observaciones" texto={reporte.notes} />
        <Bloque titulo="Lo que te recomendamos" texto={reporte.recommendations} />
        <Bloque titulo="Lo que queda pendiente" texto={reporte.pending} />
      </div>
    </article>
  );
}

function Bloque({ titulo, texto }: { titulo: string; texto: string | null }) {
  if (!texto) return null;

  return (
    <div>
      <p className="text-[11px] uppercase tracking-[0.06em] text-subtle">{titulo}</p>
      <p className="mt-0.5 whitespace-pre-wrap text-sm">{texto}</p>
    </div>
  );
}

const TONO: Record<SupportOutcome, "success" | "warning" | "danger"> = {
  RESUELTO: "success",
  REQUIERE_SEGUIMIENTO: "warning",
  NO_RESUELTO: "danger",
};
