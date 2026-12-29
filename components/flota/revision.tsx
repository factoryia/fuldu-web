"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react";

import type { ResultadoDeFlota } from "@/lib/actions/flota";
import { Alert } from "@/components/ui/alert";
import { Checkbox } from "@/components/ui/checkbox";
import type { PuntoDeRevision } from "@/types";

/**
 * Le pregunta al backend si una asignacion cumple, cada vez que cambia.
 *
 * @param clave lo que se revisa, escrito; null si todavia no hay que revisar. Lo aceptado vale para esa y no para otra.
 */
export function useRevision(clave: string | null, revisar: () => Promise<ResultadoDeFlota<PuntoDeRevision[]>>) {
  const [hecha, setHecha] = useState<{ clave: string; r: ResultadoDeFlota<PuntoDeRevision[]> } | null>(null);
  const [aceptada, setAceptada] = useState<string | null>(null);

  useEffect(() => {
    if (!clave) return;
    let vigente = true;
    // Escribiendo la hora cambia varias veces seguidas.
    const espera = setTimeout(async () => {
      const r = await revisar().catch(() => ({ ok: false as const, message: "No se pudo revisar la asignación." }));
      if (vigente) setHecha({ clave, r });
    }, 300);
    return () => {
      vigente = false;
      clearTimeout(espera);
    };
    // `revisar` es otra funcion en cada render; lo que importa es lo que revisa.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave]);

  const actual = clave && hecha?.clave === clave ? hecha.r : null;
  const faltan = actual?.ok ? actual.datos.filter((p) => !p.cumple) : [];
  return {
    pedida: clave != null,
    puntos: actual?.ok ? actual.datos : null,
    error: actual && !actual.ok ? actual.message : null,
    bloqueada: faltan.some((p) => p.bloquea),
    advierte: faltan.length > 0,
    acepta: aceptada === clave && clave != null,
    aceptar: (si: boolean) => setAceptada(si ? clave : null),
  };
}

/** Lo que se cumple y lo que no. Lo que bloquea no se puede aceptar. */
export function Revision({ revision, exige }: { revision: ReturnType<typeof useRevision>; exige: boolean }) {
  const { pedida, puntos, error, bloqueada, advierte, acepta, aceptar } = revision;
  if (!pedida) return null;
  if (error) return <Alert variant="error">{error}</Alert>;
  if (!puntos) return <p className="text-sm text-muted-foreground">Revisando requisitos y disponibilidad…</p>;
  return (
    <section aria-label="Validación de requisitos" className="space-y-3 rounded-xl border border-border p-4">
      <h3 className="text-sm font-semibold">Validación de requisitos</h3>
      {puntos.length === 0 ? (
        <p className="text-sm text-muted-foreground">Sin requisitos pendientes ni cruces de horario.</p>
      ) : (
        <ul className="space-y-1.5 text-sm">
          {puntos.map((p) => (
            <li key={p.mensaje} className="flex gap-2">
              {p.cumple ? (
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[var(--success)]" aria-label="Cumple" />
              ) : p.bloquea ? (
                <XCircle className="mt-0.5 size-4 shrink-0 text-destructive" aria-label="Bloquea" />
              ) : (
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-[var(--warning)]" aria-label="Advierte" />
              )}
              <span>{p.mensaje}</span>
            </li>
          ))}
        </ul>
      )}
      {exige && bloqueada && <p className="text-sm font-medium text-destructive">Así no se puede asignar: cambia el vehículo o el conductor.</p>}
      {exige && advierte && !bloqueada && (
        <label className="flex cursor-pointer items-start gap-2 text-sm font-medium">
          <Checkbox className="mt-0.5" checked={acepta} onChange={(e) => aceptar(e.target.checked)} />
          Confirmo asignar con incumplimiento (queda en el registro de actividad)
        </label>
      )}
    </section>
  );
}
