"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronRight } from "lucide-react";

import { confirmar } from "@/lib/confirmar";
import { procesarVersionAction, rechazarVersionAction, validarVersionAction } from "@/lib/actions/profesiogramas";
import { ESTADO_DE_VERSION, NOMBRE_DEL_TIPO, fechaCorta, fuenteDelDato } from "@/lib/profesiogramas";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { coincideOpcion } from "@/components/ui/select-con-busqueda";
import type { DetalleDeVersion, TipoDeEvaluacion } from "@/types";

/**
 * La revision humana de una version (seccion 5): lo que se extrajo, celda por
 * celda, y los avisos de la lectura. Solo al validarla la auxiliar puede
 * consultarla.
 */
export function RevisionDeVersion({ businessId, detalle: d }: { businessId: string; detalle: DetalleDeVersion }) {
  const router = useRouter();
  const [motivo, setMotivo] = useState("");
  const [rechazando, setRechazando] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pendiente, start] = useTransition();
  const v = d.version;
  const estado = ESTADO_DE_VERSION[v.estado];
  const esLaUltima = d.otras[0]?.id === v.id;

  const cargos = useMemo(
    () => d.cargos.filter((c) => !busqueda.trim() || coincideOpcion(c.nombre, busqueda)),
    [d.cargos, busqueda],
  );
  const totalExamenes = d.cargos.reduce((n, c) => n + c.examenes.length, 0);

  function hacer(accion: () => Promise<{ ok: true; valor: DetalleDeVersion["version"] } | { ok: false; message: string }>) {
    setError(null);
    start(async () => {
      const r = await accion();
      // La pagina se vuelve a pedir con lo nuevo (la accion revalida la ruta).
      if (r.ok) router.refresh();
      else setError(r.message);
    });
  }

  const porRevisar = v.estado === "REVIEW_REQUIRED" && esLaUltima;
  const sePuedeLeer = v.estado === "PROCESSING" || v.estado === "FAILED" || v.estado === "REVIEW_REQUIRED";
  const sePuedeRechazar = v.estado === "PROCESSING" || v.estado === "REVIEW_REQUIRED";

  return (
    <div className="space-y-6">
      <Card className="space-y-3 p-4 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h2 className="min-w-0 text-lg font-semibold leading-snug">{d.documento.empresa}</h2>
          <Badge variant={estado.variant}>{estado.label}</Badge>
        </div>
        {porRevisar && (
          <p className="text-sm text-muted-foreground">
            Abre el archivo original, compara los cargos y sus exámenes con los de abajo y, si coinciden, valídalo. Desde
            ahí el bot lo puede usar.
          </p>
        )}
        {!esLaUltima && (
          <Alert variant="warning">Hay una versión más nueva de este profesiograma: esta ya no se usa.</Alert>
        )}
        {v.error && <Alert variant="error">{v.error}</Alert>}
        <details className="text-sm text-muted-foreground">
          <summary className="w-fit cursor-pointer hover:text-foreground">Datos del archivo</summary>
          <p className="mt-2 break-words">
            {v.nombreArchivo} · {d.documento.origen === "MANUAL" ? "subido a mano" : "de la intranet"} · bajado{" "}
            {fechaCorta(v.creadaEn)} · leído {fechaCorta(v.procesadaEn)}
            {v.validadaEn && ` · validado ${fechaCorta(v.validadaEn)}`} · huella {v.sha256.slice(0, 12)}
          </p>
        </details>
      </Card>

      {v.avisos.length > 0 && (
        <Alert variant="warning" title={`Míralo con cuidado (${v.avisos.length})`}>
          <ul className="mt-1 list-disc space-y-1 pl-4">
            {v.avisos.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        </Alert>
      )}

      {d.cargos.length > 0 && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-semibold">
              {d.cargos.length} cargos <span className="font-normal text-muted-foreground">· {totalExamenes} datos</span>
            </h3>
            <Input
              type="search"
              aria-label="Buscar cargo"
              placeholder="Buscar cargo"
              className="w-full sm:w-56"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </div>
          <Card className="overflow-hidden">
            <ul className="divide-y divide-border">
              {cargos.map((c) => (
                <li key={c.id}>
                  <details className="group">
                    <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 text-sm transition-colors hover:bg-muted sm:px-5 [&::-webkit-details-marker]:hidden">
                      <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-90" aria-hidden />
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium">{c.nombre}</span>
                        <span className="block text-xs text-muted-foreground">
                          {[c.grupo, c.celda && `${c.hoja ?? ""} ${c.celda}`.trim()].filter(Boolean).join(" · ")}
                        </span>
                      </span>
                      <span className="shrink-0 text-xs text-muted-foreground">{c.examenes.length} datos</span>
                    </summary>
                <div className="space-y-3 border-t border-border px-4 py-3">
                  {(Object.keys(NOMBRE_DEL_TIPO) as TipoDeEvaluacion[]).map((t) => {
                    const xs = c.examenes.filter((x) => x.tipo === t);
                    if (xs.length === 0) return null;
                    return (
                      <div key={t}>
                        <p className="text-xs font-medium text-muted-foreground">
                          {NOMBRE_DEL_TIPO[t]}
                        </p>
                        <ul className="mt-1 space-y-0.5 text-sm">
                          {xs.map((x, i) => (
                            <li key={`${x.celda}-${i}`} className="flex flex-col sm:flex-row sm:justify-between sm:gap-4">
                              <span className="min-w-0">
                                {x.clase !== "EXAMEN" && (
                                  <span className="text-xs text-muted-foreground">
                                    {x.clase === "CONDICION" ? "Condición: " : "Periodicidad: "}
                                  </span>
                                )}
                                {x.grupo && <span className="text-muted-foreground">{x.grupo}: </span>}
                                <span className="whitespace-pre-line">{x.texto}</span>
                                {x.marca && <span className="text-muted-foreground"> · «{x.marca}»</span>}
                              </span>
                              <span className="shrink-0 text-xs text-muted-foreground">{fuenteDelDato(x)}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    );
                  })}
                  {c.examenes.length === 0 && <p className="text-sm text-muted-foreground">Sin exámenes leídos.</p>}
                </div>
                  </details>
                </li>
              ))}
            </ul>
            {cargos.length === 0 && (
              <p className="px-4 py-10 text-center text-sm text-muted-foreground">Ningún cargo con ese nombre.</p>
            )}
          </Card>
        </section>
      )}

      {error && <Alert variant="error">{error}</Alert>}

      {(porRevisar || sePuedeLeer || sePuedeRechazar) && (
        <Card className="sticky bottom-0 space-y-3 p-3 sm:p-4">
          <div className="flex flex-wrap items-center gap-2">
            {porRevisar && (
              <Button
                onClick={async () => {
                  if (!(await confirmar({
                    titulo: "¿Ya lo comparaste con el archivo?",
                    detalle: "Al validarlo, el bot lo empieza a usar.",
                    accion: "Sí, validar",
                  }))) return;
                  hacer(() => validarVersionAction(businessId, v.id));
                }}
                loading={pendiente}
              >
                Validar: coincide con el archivo
              </Button>
            )}
            {sePuedeLeer && (
              <Button
                variant={v.estado === "PROCESSING" ? "primary" : "outline"}
                disabled={pendiente}
                onClick={() => hacer(() => procesarVersionAction(businessId, v.id))}
              >
                {v.estado === "PROCESSING" ? "Leer con IA" : "Leer otra vez"}
              </Button>
            )}
            {sePuedeRechazar && !rechazando && (
              <Button variant="ghost" disabled={pendiente} onClick={() => setRechazando(true)}>
                Está mal
              </Button>
            )}
          </div>
          {sePuedeRechazar && rechazando && (
            <div className="flex flex-wrap gap-2">
              <Input
                aria-label="Motivo del rechazo"
                placeholder="Qué está mal"
                className="w-full sm:w-80"
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
                maxLength={500}
              />
              <Button
                variant="outline"
                disabled={pendiente || !motivo.trim()}
                onClick={() => hacer(() => rechazarVersionAction(businessId, v.id, motivo.trim()))}
              >
                Rechazar
              </Button>
              <Button variant="ghost" onClick={() => setRechazando(false)}>
                Cancelar
              </Button>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
