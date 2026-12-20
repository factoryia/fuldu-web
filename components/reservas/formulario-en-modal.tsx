"use client";

import { useState, useTransition } from "react";
import { FileSpreadsheet } from "lucide-react";

import {
  guardarFormularioDeReservasAction,
  importarFormularioDeReservasAction,
} from "@/lib/actions/reservas";
import type { FilaDelFormulario, FormularioDeReservas } from "@/lib/api";
import { relativeTime } from "@/lib/format";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

const RESULTADO: Record<
  FilaDelFormulario["resultado"],
  { texto: string; variante: "success" | "neutral" | "warning" }
> = {
  NUEVA: { texto: "Entró", variante: "success" },
  YA_ESTABA: { texto: "Ya la tenía", variante: "neutral" },
  NO_ENTRO: { texto: "Revisar", variante: "warning" },
};

/**
 * El formulario de Google con el que el negocio recibe reservas (Pachamama,
 * 29 oct 2026). Se pega el enlace de la hoja de respuestas y mezzi la lee
 * cada 5 minutos: cada respuesta nueva queda en Reservas con origen
 * Formulario, y el agente la encuentra cuando el cliente escribe.
 */
export function FormularioEnModal({
  businessId,
  formulario,
  puedeEditar,
  puedeImportar = puedeEditar,
}: {
  businessId: string;
  formulario: FormularioDeReservas;
  /** PUT_AJUSTES_RESERVAS: conectar o soltar la hoja. */
  puedeEditar: boolean;
  /** IMPORT_RESERVAS (permisos v2): traer ahora las reservas de la hoja. */
  puedeImportar?: boolean;
}) {
  const [abierto, setAbierto] = useState(false);
  const [actual, setActual] = useState(formulario);
  const [url, setUrl] = useState(formulario.url);
  const [aviso, setAviso] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [trabajando, startTrabajo] = useTransition();

  function guardar(activa: boolean) {
    startTrabajo(async () => {
      setError(null);
      setAviso(null);
      const r = await guardarFormularioDeReservasAction(businessId, url, activa);
      if (!r.ok) {
        setError(r.message);
        return;
      }
      setActual(r.formulario);
      setAviso(
        activa
          ? "Listo: fuldu lee esta hoja cada 5 minutos. Pulsa «Leer ahora» para no esperar."
          : "Ya no se leen reservas de esta hoja.",
      );
    });
  }

  function leerAhora() {
    startTrabajo(async () => {
      setError(null);
      setAviso(null);
      const r = await importarFormularioDeReservasAction(businessId);
      if (!r.ok) {
        setError(r.message);
        return;
      }
      setActual(r.formulario);
      if (r.resumen.error) {
        setError(r.resumen.error);
        return;
      }
      setAviso(
        `${r.resumen.nuevas} nuevas · ${r.resumen.yaEstaban} ya estaban · ${r.resumen.noEntraron} para revisar.`,
      );
    });
  }

  return (
    <>
      <Button type="button" variant="secondary" onClick={() => setAbierto(true)}>
        <FileSpreadsheet className="size-4" aria-hidden />
        Formulario de Google
      </Button>

      {abierto && (
        <Dialog
          title="Reservas del formulario de Google"
          description="Si tus clientes reservan por un formulario de Google, pega aquí el enlace de la hoja donde caen las respuestas. fuldu la lee cada 5 minutos y cada reserva nueva aparece aquí, marcada «Formulario»."
          onClose={() => setAbierto(false)}
          size="lg"
        >
          <div className="w-full space-y-4">
            {error && <Alert variant="error">{error}</Alert>}
            {aviso && <Alert variant="success">{aviso}</Alert>}

            <div className="space-y-2">
              <label htmlFor="hoja-del-formulario" className="text-sm font-medium">
                Enlace de la hoja de respuestas
              </label>
              <Input
                id="hoja-del-formulario"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://docs.google.com/spreadsheets/d/…"
                disabled={!puedeEditar || trabajando}
              />
              <p className="text-xs text-muted-foreground">
                La hoja tiene que estar compartida como «Cualquier persona con el enlace» (lector).
                Solo entran las reservas de hoy en adelante.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {puedeEditar && (
                <Button onClick={() => guardar(true)} loading={trabajando} disabled={!url.trim()}>
                  {actual.activa ? "Guardar" : "Conectar"}
                </Button>
              )}
              {actual.activa && puedeImportar && (
                <Button variant="secondary" onClick={leerAhora} disabled={trabajando}>
                  Leer ahora
                </Button>
              )}
              {puedeEditar && actual.activa && (
                <Button variant="ghost" onClick={() => guardar(false)} disabled={trabajando}>
                  Dejar de leer
                </Button>
              )}
            </div>

            {actual.activa && (
              <p className="text-xs text-muted-foreground">
                {actual.ultimaLectura
                  ? `Última lectura ${relativeTime(actual.ultimaLectura)}.`
                  : "Todavía no se ha leído."}
                {actual.ultimoError && (
                  <span className="text-destructive"> No se pudo: {actual.ultimoError}</span>
                )}
              </p>
            )}

            {actual.filas.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-sm font-medium">Lo último que llegó</h3>
                <ul className="max-h-[45vh] divide-y divide-border overflow-y-auto rounded-xl border border-border">
                  {actual.filas.map((f, i) => (
                    <li key={`${f.importadaEn}-${i}`} className="flex items-start justify-between gap-3 px-3 py-2">
                      <div className="min-w-0 text-sm">
                        <p className="font-medium">{f.nombre ?? f.telefono ?? "Sin nombre"}</p>
                        <p className="text-xs text-muted-foreground">
                          {f.inicio ? cuando(f.inicio) : "Sin fecha"}
                          {f.personas ? ` · ${f.personas} personas` : ""}
                        </p>
                        {f.detalle && <p className="text-xs text-muted-foreground">{f.detalle}</p>}
                      </div>
                      <Badge variant={RESULTADO[f.resultado].variante}>{RESULTADO[f.resultado].texto}</Badge>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </Dialog>
      )}
    </>
  );
}

function cuando(iso: string) {
  return new Date(iso).toLocaleString("es-CO", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/Bogota",
  });
}
