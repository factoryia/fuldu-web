"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Camera } from "lucide-react";

import {
  confirmarConsultaAction,
  consultarProfesiogramaAction,
  escalarConsultaAction,
} from "@/lib/actions/profesiogramas";
import {
  ESTADO_DE_CONSULTA,
  NOMBRE_DEL_TIPO,
  TIPOS_DE_EVALUACION,
  fechaCorta,
  fuenteDelDato,
} from "@/lib/profesiogramas";
import { cn } from "@/lib/utils";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SelectConBusqueda } from "@/components/ui/select-con-busqueda";
import type { DocumentoDeProfesiograma, ExamenDeProfesiograma, RespuestaDeProfesiograma } from "@/types";

/**
 * La auxiliar con una orden en la mano (Caso B): empresa, cargo y tipo de
 * evaluacion. Contesta solo con el profesiograma validado de ESA empresa, con
 * la celda de cada examen, y pide confirmar antes de pasarlo a SGM.
 */
export function ConsultarProfesiograma({
  businessId,
  documentos,
}: {
  businessId: string;
  documentos: DocumentoDeProfesiograma[];
}) {
  const [documentoId, setDocumentoId] = useState("");
  const [cargo, setCargo] = useState("");
  const [tipo, setTipo] = useState("INGRESO");
  const [orden, setOrden] = useState("");
  const [respuesta, setRespuesta] = useState<RespuestaDeProfesiograma | null>(null);
  const [cerrada, setCerrada] = useState<"confirmada" | "escalada" | null>(null);
  const [motivo, setMotivo] = useState("");
  const [escalando, setEscalando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendiente, start] = useTransition();

  const opciones = documentos
    .filter((d) => d.activoEnFuente)
    .map((d) => ({
      value: d.id,
      label: d.empresa + (d.codigo ? ` · ${d.codigo}` : "") + (d.estadoUltima === "VALIDATED_ACTIVE" ? "" : " · falta validarlo"),
    }));

  function consultar(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!documentoId) return setError("Elige la empresa de la orden.");
    if (!cargo.trim()) return setError("Escribe el cargo tal como viene en la orden.");
    start(async () => {
      const r = await consultarProfesiogramaAction(businessId, {
        documentoId,
        cargo: cargo.trim(),
        tipo,
        ordenRef: orden.trim() || undefined,
      });
      setCerrada(null);
      setMotivo("");
      setEscalando(false);
      if (r.ok) setRespuesta(r.valor);
      else setError(r.message);
    });
  }

  function confirmar() {
    if (!respuesta) return;
    setError(null);
    start(async () => {
      const r = await confirmarConsultaAction(businessId, respuesta.consultaId);
      if (r.ok) setCerrada("confirmada");
      else setError(r.message);
    });
  }

  function escalar() {
    if (!respuesta) return;
    if (!motivo.trim()) return setError("Escribe por qué lo escalas.");
    setError(null);
    start(async () => {
      const r = await escalarConsultaAction(businessId, respuesta.consultaId, motivo.trim());
      if (r.ok) setCerrada("escalada");
      else setError(r.message);
    });
  }

  return (
    <div className="space-y-5">
      <Card>
        <form onSubmit={consultar} className="grid gap-5 p-4 sm:grid-cols-2 sm:p-6">
          <div className="sm:col-span-2">
            <h2 className="text-base font-semibold">Escribe lo que dice la orden</h2>
            <p className="text-sm text-muted-foreground">
              O mándale la foto al{" "}
              <Link href="/asistente" className="font-medium text-primary hover:underline">
                <Camera className="mr-1 inline size-3.5 align-[-2px]" aria-hidden />
                asistente
              </Link>{" "}
              y él la lee por ti.
            </p>
          </div>
          <div className="space-y-1.5">
            <span className="text-sm font-medium leading-none">Empresa</span>
            <SelectConBusqueda
              aria-label="Empresa"
              value={documentoId}
              opciones={opciones}
              onChange={setDocumentoId}
              placeholder="Escribe parte del nombre"
            />
          </div>
          <Field label="Cargo" htmlFor="prof-cargo" hint="Igual que en la orden, sin abreviar.">
            <Input className="h-10" value={cargo} onChange={(e) => setCargo(e.target.value)} maxLength={300} />
          </Field>
          <fieldset className="space-y-2 sm:col-span-2">
            <legend className="text-sm font-medium leading-none">Tipo de evaluación</legend>
            <div className="flex flex-wrap gap-2">
              {TIPOS_DE_EVALUACION.map((t) => (
                <label
                  key={t.id}
                  className={cn(
                    "flex h-9 cursor-pointer items-center rounded-full border px-3.5 text-sm transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-[var(--ring)]",
                    tipo === t.id
                      ? "border-primary bg-[var(--badge-brand)] font-medium text-[var(--badge-brand-foreground)]"
                      : "border-border text-muted-foreground hover:text-foreground",
                  )}
                >
                  <input type="radio" name="tipo" value={t.id} checked={tipo === t.id} onChange={() => setTipo(t.id)} className="sr-only" />
                  {t.label}
                </label>
              ))}
            </div>
          </fieldset>
          <Field label="Número de la orden (opcional)" htmlFor="prof-orden">
            <Input className="h-10" value={orden} onChange={(e) => setOrden(e.target.value)} maxLength={100} />
          </Field>
          <div className="flex items-end sm:justify-end">
            <Button type="submit" loading={pendiente} className="h-10 w-full sm:w-auto">
              Consultar profesiograma
            </Button>
          </div>
        </form>
      </Card>

      {error && <Alert variant="error">{error}</Alert>}

      {respuesta && (
        <Card role="region" aria-label="Resultado">
          <Resultado r={respuesta} />
          <div className="border-t border-border p-4 sm:px-6">
            {cerrada === "confirmada" ? (
              <Alert variant="success">Confirmado. Ahora regístralo en SGM y en la orden física.</Alert>
            ) : cerrada === "escalada" ? (
              <Alert variant="info">Escalado. Quedó registrado con el motivo.</Alert>
            ) : respuesta.confirmable && !escalando ? (
              <div className="flex flex-wrap items-center gap-2">
                <Button onClick={confirmar} loading={pendiente}>
                  Confirmar: coincide con la orden
                </Button>
                <Button variant="ghost" onClick={() => setEscalando(true)} disabled={pendiente}>
                  Algo no cuadra
                </Button>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-sm font-medium">Pásalo a una persona para que lo resuelva</p>
                <div className="flex flex-wrap gap-2">
                  <Input
                    aria-label="Motivo para escalar"
                    placeholder="Qué pasa: el cargo es otro, falta la edad…"
                    className="w-full sm:w-96"
                    value={motivo}
                    onChange={(e) => setMotivo(e.target.value)}
                    maxLength={500}
                  />
                  <Button variant="outline" onClick={escalar} loading={pendiente}>
                    Escalar
                  </Button>
                </div>
              </div>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}

function Resultado({ r }: { r: RespuestaDeProfesiograma }) {
  const estado = ESTADO_DE_CONSULTA[r.estado];
  return (
    <div className="space-y-5 p-4 sm:p-6">
      <div>
        <h2 className="text-lg font-semibold leading-snug">{r.cargoPedido}</h2>
        <p className="text-sm text-muted-foreground">
          {r.empresa}
          {r.tipo && ` · ${NOMBRE_DEL_TIPO[r.tipo]}`}
        </p>
      </div>

      {!r.confirmable && (
        <Alert variant={estado.variant} title={estado.label}>
          {r.mensaje}
        </Alert>
      )}

      {r.examenes.length > 0 && <Lista titulo="Exámenes" items={r.examenes} />}
      {r.condiciones.length > 0 && <Lista titulo="Condiciones, tal como están escritas" items={r.condiciones} />}
      {r.periodicidad.length > 0 && <Lista titulo="Cada cuánto" items={r.periodicidad} />}

      {r.cargosDisponibles.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-medium">Cargos que sí tiene esta empresa ({r.cargosDisponibles.length})</h3>
          <p className="text-sm text-muted-foreground">
            Si es uno de estos, la empresa debe confirmarlo por escrito. No se elige por parecido.
          </p>
          <ul className="max-h-60 divide-y divide-border overflow-y-auto rounded-xl border border-border text-sm">
            {r.cargosDisponibles.map((c) => (
              <li key={c} className="px-3.5 py-2">
                {c}
              </li>
            ))}
          </ul>
        </div>
      )}

      {r.avisos.map((a) => (
        <Alert key={a} variant="info">
          {a}
        </Alert>
      ))}

      <details className="text-sm">
        <summary className="w-fit cursor-pointer text-muted-foreground hover:text-foreground">De dónde sale esto</summary>
        <dl className="mt-2 space-y-1">
          {r.cargos.length > 0 && <Dato titulo="Cargo en el documento" valor={r.cargos.join(" · ")} />}
          <Dato titulo="Archivo" valor={`${r.archivo} (${r.origen === "MANUAL" ? "subido a mano" : "de la intranet"})`} />
          {r.versionId && <Dato titulo="Validado" valor={fechaCorta(r.validadaEn)} />}
          {r.origen === "CODESOFT" && <Dato titulo="Intranet comprobada" valor={fechaCorta(r.fuenteVerificadaEn)} />}
          {r.sha256 && <Dato titulo="Huella del archivo" valor={r.sha256.slice(0, 10)} />}
        </dl>
      </details>
    </div>
  );
}

function Lista({ titulo, items }: { titulo: string; items: ExamenDeProfesiograma[] }) {
  return (
    <div className="space-y-2">
      <h3 className="text-sm font-medium">
        {titulo} ({items.length})
      </h3>
      <ul className="divide-y divide-border rounded-xl border border-border text-sm">
        {items.map((x, i) => (
          <li key={`${x.celda ?? i}-${x.tipo}-${x.texto}`} className="px-3.5 py-2.5">
            <p className="whitespace-pre-line font-medium">{x.texto}</p>
            <p className="text-xs text-muted-foreground">
              {[x.grupo, x.marca && `marca «${x.marca}»`, fuenteDelDato(x)].filter(Boolean).join(" · ")}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Dato({ titulo, valor }: { titulo: string; valor: string }) {
  return (
    <div className="flex gap-2">
      <dt className="shrink-0 text-muted-foreground">{titulo}:</dt>
      <dd className="min-w-0 break-words">{valor}</dd>
    </div>
  );
}
