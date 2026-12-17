"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { procesarVersionAction, rechazarVersionAction, validarVersionAction } from "@/lib/actions/profesiogramas";
import { ESTADO_DE_VERSION, NOMBRE_DEL_TIPO, fechaCorta, fuenteDelDato } from "@/lib/profesiogramas";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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

  return (
    <div className="space-y-5">
      <section className="space-y-2 rounded-xl border border-border bg-card p-4">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="mr-auto text-base font-semibold">{d.documento.empresa}</h2>
          <Badge variant={estado.variant}>{estado.label}</Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          {v.nombreArchivo} · {d.documento.origen === "MANUAL" ? "cargado a mano" : "intranet"} · bajado{" "}
          {fechaCorta(v.creadaEn)} · leído {fechaCorta(v.procesadaEn)}
          {v.validadaEn && ` · validado ${fechaCorta(v.validadaEn)}`} · huella {v.sha256.slice(0, 12)}
        </p>
        {!esLaUltima && (
          <Alert variant="warning">Hay una versión más nueva de este profesiograma: esta ya no se usa.</Alert>
        )}
        {v.error && <Alert variant="error">{v.error}</Alert>}
      </section>

      {v.avisos.length > 0 && (
        <section className="space-y-2">
          <h3 className="text-sm font-medium">Revisa esto contra el archivo ({v.avisos.length})</h3>
          <ul className="space-y-1">
            {v.avisos.map((a) => (
              <li key={a} className="rounded-lg border border-amber-500/40 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-100">
                {a}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="mr-auto text-sm font-medium">
            Lo que se extrajo: {d.cargos.length} cargos, {totalExamenes} datos
          </h3>
          <Input
            type="search"
            aria-label="Buscar cargo"
            placeholder="Buscar cargo"
            className="w-56"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        </div>
        <ul className="space-y-2">
          {cargos.map((c) => (
            <li key={c.id} className="rounded-xl border border-border bg-card">
              <details>
                <summary className="flex cursor-pointer flex-wrap items-center gap-2 px-4 py-2.5 text-sm">
                  <span className="font-medium">{c.nombre}</span>
                  {c.grupo && <span className="text-xs text-muted-foreground">{c.grupo}</span>}
                  <span className="ml-auto text-xs text-muted-foreground">
                    {c.hoja} {c.celda} · {c.examenes.length} datos
                  </span>
                </summary>
                <div className="space-y-3 border-t border-border px-4 py-3">
                  {(Object.keys(NOMBRE_DEL_TIPO) as TipoDeEvaluacion[]).map((t) => {
                    const xs = c.examenes.filter((x) => x.tipo === t);
                    if (xs.length === 0) return null;
                    return (
                      <div key={t}>
                        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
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
      </section>

      {error && <Alert variant="error">{error}</Alert>}

      <section className="flex flex-wrap items-end gap-2 rounded-xl border border-border p-4">
        {v.estado === "REVIEW_REQUIRED" && esLaUltima && (
          <Button
            onClick={() => {
              if (!window.confirm("¿Revisaste lo extraído contra el archivo? Al validarlo, la auxiliar lo podrá consultar.")) return;
              hacer(() => validarVersionAction(businessId, v.id));
            }}
            loading={pendiente}
          >
            Validar: coincide con el archivo
          </Button>
        )}
        {(v.estado === "PROCESSING" || v.estado === "FAILED" || v.estado === "REVIEW_REQUIRED") && (
          <Button variant="outline" disabled={pendiente} onClick={() => hacer(() => procesarVersionAction(businessId, v.id))}>
            {v.estado === "PROCESSING" ? "Leer con IA" : "Leer otra vez"}
          </Button>
        )}
        {(v.estado === "PROCESSING" || v.estado === "REVIEW_REQUIRED") && (
          <>
            <Input
              aria-label="Motivo del rechazo"
              placeholder="Motivo del rechazo"
              className="w-full sm:w-72"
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
          </>
        )}
      </section>
    </div>
  );
}
