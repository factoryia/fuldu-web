"use client";

import { useState, useTransition } from "react";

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
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SelectConBusqueda } from "@/components/ui/select-con-busqueda";
import { SelectNative } from "@/components/ui/select-native";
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
  const [error, setError] = useState<string | null>(null);
  const [pendiente, start] = useTransition();

  const opciones = documentos
    .filter((d) => d.activoEnFuente)
    .map((d) => ({ value: d.id, label: d.empresa + (d.codigo ? ` · ${d.codigo}` : "") }));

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
      if (r.ok) setRespuesta(r.valor);
      else setError(r.message);
    });
  }

  function confirmar() {
    if (!respuesta) return;
    start(async () => {
      const r = await confirmarConsultaAction(businessId, respuesta.consultaId);
      if (r.ok) setCerrada("confirmada");
      else setError(r.message);
    });
  }

  function escalar() {
    if (!respuesta) return;
    if (!motivo.trim()) return setError("Escribe por qué lo escalas.");
    start(async () => {
      const r = await escalarConsultaAction(businessId, respuesta.consultaId, motivo.trim());
      if (r.ok) setCerrada("escalada");
      else setError(r.message);
    });
  }

  return (
    <div className="space-y-5">
      <form onSubmit={consultar} className="grid gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="space-y-1 sm:col-span-2">
          <span className="block text-xs font-medium text-muted-foreground">Empresa de la orden</span>
          <SelectConBusqueda
            aria-label="Empresa"
            value={documentoId}
            opciones={opciones}
            onChange={setDocumentoId}
            placeholder="Escribe parte del nombre"
          />
        </label>
        <label className="space-y-1 sm:col-span-2">
          <span className="block text-xs font-medium text-muted-foreground">Cargo (como viene en la orden)</span>
          <Input aria-label="Cargo" value={cargo} onChange={(e) => setCargo(e.target.value)} maxLength={300} />
        </label>
        <label className="space-y-1">
          <span className="block text-xs font-medium text-muted-foreground">Tipo de evaluación</span>
          <SelectNative aria-label="Tipo de evaluación" value={tipo} onChange={(e) => setTipo(e.target.value)}>
            {TIPOS_DE_EVALUACION.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </SelectNative>
        </label>
        <label className="space-y-1">
          <span className="block text-xs font-medium text-muted-foreground">Orden de servicio (opcional)</span>
          <Input aria-label="Orden de servicio" value={orden} onChange={(e) => setOrden(e.target.value)} maxLength={100} />
        </label>
        <div className="flex items-end sm:col-span-2">
          <Button type="submit" loading={pendiente}>
            Consultar profesiograma
          </Button>
        </div>
      </form>

      {error && <Alert variant="error">{error}</Alert>}

      {respuesta && <Resultado r={respuesta} />}

      {respuesta && !cerrada && (
        <div className="flex flex-wrap items-end gap-2 rounded-xl border border-border p-4">
          {respuesta.confirmable && (
            <Button onClick={confirmar} loading={pendiente}>
              Confirmar: lo revisé contra la orden
            </Button>
          )}
          <Input
            aria-label="Motivo para escalar"
            placeholder="Motivo para escalar (cargo distinto, falta la edad…)"
            className="w-full sm:w-80"
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            maxLength={500}
          />
          <Button variant="outline" onClick={escalar} disabled={pendiente}>
            Escalar
          </Button>
        </div>
      )}
      {cerrada === "confirmada" && (
        <Alert variant="success">Confirmado. Ahora regístralo en SGM y en la orden física.</Alert>
      )}
      {cerrada === "escalada" && <Alert variant="info">Escalado. Quedó registrado con el motivo.</Alert>}
    </div>
  );
}

function Resultado({ r }: { r: RespuestaDeProfesiograma }) {
  const estado = ESTADO_DE_CONSULTA[r.estado];
  return (
    <section className="space-y-4 rounded-xl border border-border bg-card p-4" aria-label="Resultado">
      <Alert variant={estado.variant} title={estado.label}>
        {r.mensaje}
      </Alert>

      <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
        <Dato titulo="Empresa" valor={r.empresa} />
        <Dato titulo="Cargo pedido" valor={r.cargoPedido} />
        {r.cargos.length > 0 && <Dato titulo="Cargo en el documento" valor={r.cargos.join(" · ")} />}
        {r.tipo && <Dato titulo="Evaluación" valor={NOMBRE_DEL_TIPO[r.tipo]} />}
        <Dato titulo="Archivo" valor={`${r.archivo} (${r.origen === "MANUAL" ? "cargado a mano" : "intranet"})`} />
        {r.versionId && (
          <Dato
            titulo="Versión"
            valor={`validada ${fechaCorta(r.validadaEn)} · huella ${r.sha256?.slice(0, 10) ?? "—"}`}
          />
        )}
        {r.origen === "CODESOFT" && <Dato titulo="Intranet comprobada" valor={fechaCorta(r.fuenteVerificadaEn)} />}
      </dl>

      {r.examenes.length > 0 && (
        <Lista titulo="Exámenes" items={r.examenes} />
      )}
      {r.condiciones.length > 0 && <Lista titulo="Condiciones y observaciones (texto literal)" items={r.condiciones} />}
      {r.periodicidad.length > 0 && <Lista titulo="Periodicidad" items={r.periodicidad} />}

      {r.cargosDisponibles.length > 0 && (
        <div className="space-y-1">
          <h3 className="text-sm font-medium">Cargos que tiene este profesiograma ({r.cargosDisponibles.length})</h3>
          <p className="text-xs text-muted-foreground">
            Si el de la orden es uno de estos, la empresa debe confirmarlo por escrito. No se elige por parecido.
          </p>
          <ul className="max-h-60 overflow-y-auto rounded-lg border border-border text-sm">
            {r.cargosDisponibles.map((c) => (
              <li key={c} className="border-b border-border px-3 py-1.5 last:border-b-0">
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
    </section>
  );
}

function Lista({ titulo, items }: { titulo: string; items: ExamenDeProfesiograma[] }) {
  return (
    <div className="space-y-1">
      <h3 className="text-sm font-medium">
        {titulo} ({items.length})
      </h3>
      <ul className="divide-y divide-border rounded-lg border border-border text-sm">
        {items.map((x, i) => (
          <li key={`${x.celda ?? i}-${x.tipo}-${x.texto}`} className="flex flex-col gap-0.5 px-3 py-2 sm:flex-row sm:justify-between">
            <span className="min-w-0">
              {x.grupo && <span className="text-muted-foreground">{x.grupo}: </span>}
              <span className="whitespace-pre-line font-medium">{x.texto}</span>
              {x.marca && <span className="text-muted-foreground"> · marca «{x.marca}»</span>}
            </span>
            <span className="shrink-0 text-xs text-muted-foreground">{fuenteDelDato(x)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Dato({ titulo, valor }: { titulo: string; valor: string }) {
  return (
    <div className="flex gap-2">
      <dt className="text-muted-foreground">{titulo}:</dt>
      <dd className="min-w-0 break-words">{valor}</dd>
    </div>
  );
}
