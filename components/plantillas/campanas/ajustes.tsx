"use client";

import { useState } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SelectNative } from "@/components/ui/select-native";
import { guardarAjustesDeCampanasAction, type Resultado } from "@/lib/actions/campanas-de-plantillas";
import { DIAS, dentroDelLimite, horarioLegible, problemaDeLaFranja } from "@/lib/campanas";
import type { CampaignSchedule, CampaignSettings, Weekday } from "@/types";

type GuardarAjustes = (
  businessId: string,
  input: { schedule: CampaignSchedule; messagesPerMinute: number; contactGapDays: number },
) => Promise<Resultado<CampaignSettings>>;

/** Las zonas que se ofrecen; la guardada se suma si no esta. */
const ZONAS = [
  "America/Bogota",
  "America/Lima",
  "America/Guayaquil",
  "America/Panama",
  "America/Mexico_City",
  "America/Santiago",
  "America/Argentina/Buenos_Aires",
  "America/New_York",
  "Europe/Madrid",
];

interface Fila {
  activo: boolean;
  desde: string;
  hasta: string;
}

/**
 * El horario, el ritmo y la periodicidad de las campanas del negocio.
 *
 * Se configura poco, por eso va aparte de cada campana. Lo que se guarda aqui
 * vale para las campanas que se confirmen DESPUES: cada campana copia los
 * ajustes al confirmarse, y una en marcha sigue con los suyos (si hay que
 * pararla, se pausa o se cancela). El limite de la plataforma no se puede
 * pasar; el servidor lo vuelve a comprobar.
 */
export function AjustesDeCampanas({
  businessId,
  inicial,
  guardar = guardarAjustesDeCampanasAction,
}: {
  businessId: string;
  inicial: CampaignSettings;
  guardar?: GuardarAjustes;
}) {
  const [ajustes, setAjustes] = useState(inicial);
  const [filas, setFilas] = useState<Record<Weekday, Fila>>(() => filasDe(inicial.schedule));
  const [sinFestivos, setSinFestivos] = useState(inicial.schedule.skipHolidays);
  const [zona, setZona] = useState(inicial.schedule.timeZone);
  const [ritmo, setRitmo] = useState(String(inicial.messagesPerMinute));
  const [dias, setDias] = useState(String(inicial.contactGapDays));
  const [guardando, setGuardando] = useState(false);
  const [resultado, setResultado] = useState<{ ok: boolean; mensaje: string } | null>(null);

  const limite = ajustes.platformSchedule;
  const l = ajustes.limits;
  const problemas: Partial<Record<Weekday, string>> = {};
  for (const d of DIAS) {
    const f = filas[d.id];
    if (!f.activo) continue;
    const p = problemaDeLaFranja(f.desde, f.hasta);
    if (p) problemas[d.id] = p;
    else if (!dentroDelLimite(d.id, f.desde, f.hasta, limite)) {
      const tope = limite.days.find((x) => x.day === d.id);
      problemas[d.id] = tope
        ? `La plataforma permite de ${tope.from} a ${tope.to}`
        : "La plataforma no permite enviar ese dia";
    }
  }
  const ninguno = DIAS.every((d) => !filas[d.id].activo);
  const nRitmo = Number(ritmo);
  const nDias = Number(dias);
  const errorRitmo =
    !Number.isInteger(nRitmo) || nRitmo < l.minMessagesPerMinute || nRitmo > l.maxMessagesPerMinute
      ? `Entre ${l.minMessagesPerMinute} y ${l.maxMessagesPerMinute}`
      : undefined;
  const errorDias =
    !Number.isInteger(nDias) || nDias < l.minContactGapDays || nDias > l.maxContactGapDays
      ? `Entre ${l.minContactGapDays} y ${l.maxContactGapDays}`
      : undefined;
  const errorFestivos = limite.skipHolidays && !sinFestivos ? "La plataforma no permite enviar en festivos" : null;
  const valido = !ninguno && Object.keys(problemas).length === 0 && !errorRitmo && !errorDias && !errorFestivos;

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!valido) return;
    setGuardando(true);
    setResultado(null);
    const r = await guardar(businessId, {
      schedule: {
        days: DIAS.filter((d) => filas[d.id].activo).map((d) => ({
          day: d.id,
          from: filas[d.id].desde,
          to: filas[d.id].hasta,
        })),
        skipHolidays: sinFestivos,
        timeZone: zona,
      },
      messagesPerMinute: nRitmo,
      contactGapDays: nDias,
    });
    setGuardando(false);
    if (!r.ok) {
      setResultado({ ok: false, mensaje: r.mensaje });
      return;
    }
    setAjustes(r.valor);
    setResultado({
      ok: true,
      mensaje: "Guardado. Vale para las campanas que se confirmen desde ahora; las ya confirmadas siguen con el suyo.",
    });
  }

  return (
    <form onSubmit={(e) => void enviar(e)} className="space-y-5" aria-label="Horario y ritmo de las campanas">
      <p className="text-sm text-muted-foreground">
        La plataforma permite: {horarioLegible(limite).join(" · ")}.
        {!ajustes.saved && " Hasta que guardes los tuyos, se usan estos valores por defecto."}
      </p>

      <fieldset className="space-y-2">
        <legend className="mb-1 text-sm font-medium">Horario de envio</legend>
        {DIAS.map((d) => {
          const f = filas[d.id];
          return (
            <div key={d.id} className="grid grid-cols-[7rem_1fr] items-center gap-2 sm:grid-cols-[8rem_9rem_9rem_1fr]">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={f.activo}
                  onChange={(e) => setFilas({ ...filas, [d.id]: { ...f, activo: e.target.checked } })}
                />
                {d.nombre}
              </label>
              {f.activo ? (
                <>
                  <span className="col-start-2 flex gap-2 sm:col-start-auto sm:contents">
                    <Input
                      type="time"
                      step={60}
                      aria-label={`${d.nombre}, desde`}
                      value={f.desde}
                      onChange={(e) => setFilas({ ...filas, [d.id]: { ...f, desde: e.target.value } })}
                    />
                    <Input
                      type="time"
                      step={60}
                      aria-label={`${d.nombre}, hasta`}
                      value={f.hasta}
                      onChange={(e) => setFilas({ ...filas, [d.id]: { ...f, hasta: e.target.value } })}
                    />
                  </span>
                  <span className="col-start-2 text-xs text-destructive sm:col-start-auto">{problemas[d.id]}</span>
                </>
              ) : (
                <span className="text-xs text-muted-foreground">No se envia</span>
              )}
            </div>
          );
        })}
        {ninguno && <p className="text-sm text-destructive">Habilita al menos un dia.</p>}
        <label className="flex items-center gap-2 pt-1 text-sm">
          <input type="checkbox" checked={sinFestivos} onChange={(e) => setSinFestivos(e.target.checked)} />
          No enviar en festivos de Colombia
        </label>
        {errorFestivos && <p className="text-sm text-destructive">{errorFestivos}</p>}
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Zona horaria" htmlFor="campanas-zona" hint="En que hora se leen las franjas.">
          <SelectNative value={zona} onChange={(e) => setZona(e.target.value)}>
            {[...new Set([zona, ...ZONAS])].map((z) => (
              <option key={z} value={z}>
                {z}
              </option>
            ))}
          </SelectNative>
        </Field>
        <Field
          label="Mensajes por minuto"
          htmlFor="campanas-ritmo"
          hint="Como mucho, por campana. Meta admite mucho mas: esto evita rafagas."
          error={errorRitmo}
        >
          <Input type="number" inputMode="numeric" value={ritmo} onChange={(e) => setRitmo(e.target.value)} />
        </Field>
        <Field
          label="Dias entre campanas al mismo contacto"
          htmlFor="campanas-dias"
          hint="Solo cuenta lo que enviaron las campanas de aqui, no la bandeja ni otras herramientas."
          error={errorDias}
        >
          <Input type="number" inputMode="numeric" value={dias} onChange={(e) => setDias(e.target.value)} />
        </Field>
      </div>

      {resultado && (
        <Alert variant={resultado.ok ? "success" : "error"}>{resultado.mensaje}</Alert>
      )}

      <div className="flex justify-end">
        <Button type="submit" disabled={!valido} loading={guardando}>
          Guardar
        </Button>
      </div>
    </form>
  );
}

function filasDe(s: CampaignSchedule): Record<Weekday, Fila> {
  const filas = {} as Record<Weekday, Fila>;
  for (const d of DIAS) {
    const f = s.days.find((x) => x.day === d.id);
    filas[d.id] = f ? { activo: true, desde: f.from, hasta: f.to } : { activo: false, desde: "08:00", hasta: "17:00" };
  }
  return filas;
}
