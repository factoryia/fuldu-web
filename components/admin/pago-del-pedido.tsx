"use client";

import { useEffect, useState, useTransition } from "react";
import { ExternalLink } from "lucide-react";

import {
  confirmarPagoAction,
  enlaceDelComprobanteAction,
  pagoDelPedidoAction,
  rechazarComprobanteAction,
  reintentarAvisoAction,
} from "@/lib/actions/pedidos";
import { emailDateTime, formatCop } from "@/lib/format";
import {
  AVISO_LABEL,
  ESTADO_DEL_AVISO_LABEL,
  ESTADO_DEL_COMPROBANTE_LABEL,
  ESTADO_DEL_PAGO_LABEL,
  ESTADO_DEL_PAGO_TONO,
  MEDIO_DE_PAGO_LABEL,
  MINIMO_DE_LA_JUSTIFICACION,
  MOTIVO_DE_RECHAZO_LABEL,
  centavosDelPago,
  faltaParaConfirmar,
} from "@/lib/pagos";
import { toast } from "@/lib/toast";
import { AdminButton } from "@/components/admin/admin-button";
import { Alert } from "@/components/ui/alert";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { SelectNative } from "@/components/ui/select-native";
import { StatusBadge } from "@/components/ui/status-badge";
import type {
  ManualPaymentMethod,
  Order,
  OrderCustomerNotice,
  OrderPayment,
  PaymentProof,
  PaymentRejectionReason,
} from "@/types";

const TEXTAREA =
  "admin-control min-h-[72px] w-full resize-y py-2 text-sm leading-relaxed placeholder:text-muted-foreground";

/**
 * El pago de un pedido en su detalle (bloque 01 de pagos): en que va, los comprobantes que mando el cliente con su
 * historial, los avisos que se le mandaron, y confirmar o rechazar.
 *
 * Confirmar no es un clic: pide el medio, el valor recibido (tiene que ser el total), la evidencia (un comprobante o,
 * sin el, la referencia y como se verifico) y la declaracion de que el dinero llego. El backend vuelve a exigir todo y
 * el permiso de validar pagos; esto solo evita mostrar lo que responderia 403.
 */
export function PagoDelPedidoSeccion({
  businessId,
  pedido,
  puedeValidar,
  puedeReintentarAvisos = false,
  onPagado,
}: {
  businessId: string;
  pedido: Order;
  puedeValidar: boolean;
  /** Reenviar un aviso que no salio (PUT_PEDIDOS): solo el mensaje, sin tocar el pago. */
  puedeReintentarAvisos?: boolean;
  /** El pedido quedo pagado: la lista se actualiza sin recargar. */
  onPagado: (pago: OrderPayment) => void;
}) {
  const [pago, setPago] = useState<OrderPayment | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  const [rechazandoId, setRechazandoId] = useState<string | null>(null);
  /** Pedidos donde ya se uso la referencia (409 del backend): confirmar pide revisarlo y anotarlo. */
  const [referenciaRepetida, setReferenciaRepetida] = useState<string[] | null>(null);
  const [ocupado, iniciar] = useTransition();

  useEffect(() => {
    let vivo = true;
    pagoDelPedidoAction(businessId, pedido.id).then((r) => {
      if (!vivo) return;
      if (r.ok) setPago(r.pago);
      else setError(r.message);
    });
    return () => {
      vivo = false;
    };
  }, [businessId, pedido.id, pedido.status, pedido.totalCents]);

  if (error) {
    return (
      <section aria-label="Pago" className="space-y-2">
        <h3 className="text-sm font-semibold">Pago</h3>
        <Alert variant="error">{error}</Alert>
      </section>
    );
  }
  if (!pago) {
    return (
      <section aria-label="Pago" className="space-y-2">
        <h3 className="text-sm font-semibold">Pago</h3>
        <p className="text-sm text-muted-foreground">Cargando el pago…</p>
      </section>
    );
  }

  const pendiente = pago.orderStatus === "PENDING";
  // Solo un comprobante por validar es evidencia: uno rechazado no sirve para confirmar (el backend lo exige igual).
  const evidencias = pago.proofs.filter((p) => p.status === "PENDIENTE");

  function reintentar(evento: OrderCustomerNotice["event"]) {
    iniciar(async () => {
      const r = await reintentarAvisoAction(businessId, pedido.id, evento);
      if (!r.ok) {
        toast.error(r.message);
        return;
      }
      setPago(r.pago);
      const aviso = r.pago.notices.find((n) => n.event === evento);
      if (aviso?.status === "ENVIADO") toast.success(`${pedido.numeroLegible}: aviso enviado al cliente.`);
      else toast.error(`${pedido.numeroLegible}: el aviso tampoco salio esta vez. Revisa el detalle.`);
    });
  }

  function abrir(proof: PaymentProof) {
    iniciar(async () => {
      const r = await enlaceDelComprobanteAction(businessId, pedido.id, proof.id);
      if (!r.ok) {
        toast.error(r.message);
        return;
      }
      window.open(r.url, "_blank", "noopener,noreferrer");
    });
  }

  function rechazar(proof: PaymentProof, motivo: PaymentRejectionReason, nota: string) {
    iniciar(async () => {
      const r = await rechazarComprobanteAction(businessId, pedido.id, proof.id, motivo, nota || null);
      if (!r.ok) {
        toast.error(r.message);
        return;
      }
      setPago(r.pago);
      setRechazandoId(null);
      toast.success(`${pedido.numeroLegible}: comprobante rechazado. El pedido sigue pendiente de pago.`);
    });
  }

  return (
    <section aria-label="Pago" className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-sm font-semibold">Pago</h3>
        <StatusBadge tone={ESTADO_DEL_PAGO_TONO[pago.status]} label={ESTADO_DEL_PAGO_LABEL[pago.status]} />
      </div>

      <dl className="grid gap-3 sm:grid-cols-4">
        <Cifra etiqueta="Productos" valor={formatCop(pago.subtotalCents + pago.discountCents)} />
        {pago.discountCents > 0 && <Cifra etiqueta="Descuentos" valor={`- ${formatCop(pago.discountCents)}`} />}
        <Cifra
          etiqueta="Envio"
          valor={pago.shippingPending ? "Por confirmar" : pago.shippingCents == null ? "Sin envio" : formatCop(pago.shippingCents)}
        />
        <Cifra etiqueta={pago.shippingPending ? "Total sin envio" : "Total a pagar"} valor={formatCop(pago.totalCents)} fuerte />
      </dl>

      {pendiente && pago.shippingPending && (
        <Alert variant="warning">
          El envio esta por confirmar: fijalo para que el cliente conozca el total. Hasta entonces el agente no le pide
          el pago y no se puede confirmar.
        </Alert>
      )}
      {pendiente && pago.pendingTotal && (
        <Alert variant="info">
          Se le aviso al cliente el nuevo total ({formatCop(pago.pendingTotal.totalCents)}) el{" "}
          {emailDateTime(pago.pendingTotal.notifiedAt)}. Todavia no lo confirma: el agente no le da los datos de pago
          hasta que lo haga.
        </Alert>
      )}

      <div className="space-y-2">
        <h4 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Comprobantes del cliente</h4>
        {pago.proofs.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            El cliente todavia no ha enviado un comprobante por el chat.
          </p>
        ) : (
          <ul className="divide-y divide-border rounded-xl border border-border">
            {pago.proofs.map((proof) => (
              <li key={proof.id} className="space-y-2 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm">
                    <span className="font-medium">{ESTADO_DEL_COMPROBANTE_LABEL[proof.status]}</span>
                    <span className="text-muted-foreground"> · recibido el {emailDateTime(proof.receivedAt)}</span>
                    {(proof.declaredAmountCents != null || proof.reference) && (
                      <p className="text-xs text-muted-foreground">
                        Leido en el comprobante:{" "}
                        {proof.declaredAmountCents != null ? formatCop(proof.declaredAmountCents) : "sin valor"}
                        {proof.reference ? ` · ref. ${proof.reference}` : ""}
                        {proof.declaredAmountCents != null && proof.declaredAmountCents !== pago.totalCents
                          ? " · no coincide con el total"
                          : ""}
                      </p>
                    )}
                    {proof.referenceUsedBy.length > 0 && (
                      <p className="text-xs font-medium text-destructive">
                        Esta referencia ya se uso como pago de {proof.referenceUsedBy.join(", ")}. Revisa que sea otra
                        transaccion antes de confirmar.
                      </p>
                    )}
                    {proof.status === "RECHAZADO" && proof.rejectionReason && (
                      <p className="text-xs text-muted-foreground">
                        Rechazado por {proof.reviewedByName ?? "una persona del equipo"}
                        {proof.reviewedAt ? ` el ${emailDateTime(proof.reviewedAt)}` : ""}:{" "}
                        {MOTIVO_DE_RECHAZO_LABEL[proof.rejectionReason]}
                        {proof.rejectionNote ? ` (nota interna: ${proof.rejectionNote})` : ""}
                      </p>
                    )}
                    {proof.status === "APROBADO" && (
                      <p className="text-xs text-muted-foreground">
                        Aprobado por {proof.reviewedByName ?? "una persona del equipo"}
                        {proof.reviewedAt ? ` el ${emailDateTime(proof.reviewedAt)}` : ""}
                      </p>
                    )}
                  </div>
                  {puedeValidar && (
                    <div className="flex gap-2">
                      <AdminButton type="button" size="sm" variant="secondary" loading={ocupado} onClick={() => abrir(proof)}>
                        <ExternalLink className="size-3.5" aria-hidden />
                        Ver
                      </AdminButton>
                      {pendiente && proof.status === "PENDIENTE" && rechazandoId !== proof.id && (
                        <AdminButton
                          type="button"
                          size="sm"
                          variant="secondary"
                          onClick={() => setRechazandoId(proof.id)}
                        >
                          Rechazar
                        </AdminButton>
                      )}
                    </div>
                  )}
                </div>
                {rechazandoId === proof.id && (
                  <RechazarComprobante
                    ocupado={ocupado}
                    onCancelar={() => setRechazandoId(null)}
                    onRechazar={(motivo, nota) => rechazar(proof, motivo, nota)}
                  />
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {pago.confirmation && (
        <div className="rounded-xl border border-border p-3 text-sm">
          <p className="font-medium">
            Pago confirmado por {pago.confirmation.confirmedByName ?? "una persona del equipo"} el{" "}
            {emailDateTime(pago.confirmation.confirmedAt)}
          </p>
          <p className="text-muted-foreground">
            {MEDIO_DE_PAGO_LABEL[pago.confirmation.method]} · recibido {formatCop(pago.confirmation.amountReceivedCents)}
            {pago.confirmation.reference ? ` · ref. ${pago.confirmation.reference}` : ""}
            {pago.confirmation.proofId ? " · con el comprobante del cliente" : " · sin comprobante"}
          </p>
          {pago.confirmation.alternativeEvidence && (
            <p className="text-muted-foreground">Como se verifico: {pago.confirmation.alternativeEvidence}</p>
          )}
          {pago.confirmation.note && <p className="text-muted-foreground">Observaciones: {pago.confirmation.note}</p>}
          {pago.confirmation.referenceReuseAcknowledged && (
            <p className="text-muted-foreground">
              La referencia ya estaba en otro pedido: quien confirmo reviso que era otra transaccion.
            </p>
          )}
        </div>
      )}

      {pago.notices.length > 0 && (
        <div className="space-y-1">
          <h4 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Avisos al cliente</h4>
          <ul className="space-y-1 text-sm">
            {pago.notices.map((n) => (
              <li key={`${n.event}-${n.createdAt}`} className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  {AVISO_LABEL[n.event]}: {ESTADO_DEL_AVISO_LABEL[n.status]}
                  {n.route === "PLANTILLA" ? " (plantilla)" : ""}
                  <span className="text-muted-foreground">
                    {" "}
                    · {emailDateTime(n.updatedAt ?? n.createdAt)}
                    {n.attempts > 1 ? ` · ${n.attempts} intentos` : ""}
                  </span>
                  {n.status === "FALLIDO" && n.detail && <p className="text-xs text-destructive">{n.detail}</p>}
                </div>
                {n.status === "FALLIDO" && puedeReintentarAvisos && (
                  <AdminButton
                    type="button"
                    size="sm"
                    variant="secondary"
                    loading={ocupado}
                    onClick={() => reintentar(n.event)}
                  >
                    Reenviar aviso
                  </AdminButton>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {pendiente && puedeValidar && !confirmando && (
        <div className="flex justify-end">
          <AdminButton type="button" disabled={pago.shippingPending} onClick={() => setConfirmando(true)}>
            Confirmar pago
          </AdminButton>
        </div>
      )}

      {pendiente && puedeValidar && confirmando && (
        <ConfirmarPago
          pedido={pedido}
          pago={pago}
          evidencias={evidencias}
          ocupado={ocupado}
          referenciaRepetida={referenciaRepetida}
          onCancelar={() => {
            setConfirmando(false);
            setReferenciaRepetida(null);
          }}
          onConfirmar={(datos) =>
            iniciar(async () => {
              const r = await confirmarPagoAction(businessId, pedido.id, datos);
              if (!r.ok) {
                if (r.referenciaRepetida) setReferenciaRepetida(r.referenciaRepetida);
                toast.error(r.message);
                return;
              }
              setReferenciaRepetida(null);
              setPago(r.pago);
              setConfirmando(false);
              onPagado(r.pago);
              toast.success(`${pedido.numeroLegible}: pago confirmado. Se desconto el inventario y se le aviso al cliente.`);
            })
          }
        />
      )}
    </section>
  );
}

function Cifra({ etiqueta, valor, fuerte = false }: { etiqueta: string; valor: string; fuerte?: boolean }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{etiqueta}</dt>
      <dd className={`mt-0.5 text-sm tabular-nums ${fuerte ? "font-semibold" : ""}`}>{valor}</dd>
    </div>
  );
}

function RechazarComprobante({
  ocupado,
  onCancelar,
  onRechazar,
}: {
  ocupado: boolean;
  onCancelar: () => void;
  onRechazar: (motivo: PaymentRejectionReason, nota: string) => void;
}) {
  const [motivo, setMotivo] = useState<PaymentRejectionReason>("TRANSFERENCIA_NO_IDENTIFICADA");
  const [nota, setNota] = useState("");
  return (
    <form
      className="space-y-2 rounded-lg bg-muted/40 p-3"
      onSubmit={(e) => {
        e.preventDefault();
        onRechazar(motivo, nota.trim());
      }}
    >
      <label className="block text-xs font-medium" htmlFor="motivo-rechazo">
        Motivo (el cliente recibe una explicacion amable de este motivo)
      </label>
      <SelectNative
        id="motivo-rechazo"
        value={motivo}
        onChange={(e) => setMotivo(e.target.value as PaymentRejectionReason)}
      >
        {(Object.keys(MOTIVO_DE_RECHAZO_LABEL) as PaymentRejectionReason[]).map((m) => (
          <option key={m} value={m}>
            {MOTIVO_DE_RECHAZO_LABEL[m]}
          </option>
        ))}
      </SelectNative>
      <label className="block text-xs font-medium" htmlFor="nota-rechazo">
        Nota interna (opcional, no se le envia al cliente)
      </label>
      <textarea
        id="nota-rechazo"
        className={TEXTAREA}
        maxLength={500}
        value={nota}
        onChange={(e) => setNota(e.target.value)}
      />
      <p className="text-xs text-muted-foreground">
        El pedido sigue pendiente de pago y el cliente puede enviar otro comprobante.
      </p>
      <div className="flex justify-end gap-2">
        <AdminButton type="button" size="sm" variant="ghost" onClick={onCancelar}>
          Cancelar
        </AdminButton>
        <AdminButton type="submit" size="sm" variant="danger" loading={ocupado}>
          Rechazar comprobante
        </AdminButton>
      </div>
    </form>
  );
}

function ConfirmarPago({
  pedido,
  pago,
  evidencias,
  ocupado,
  referenciaRepetida,
  onCancelar,
  onConfirmar,
}: {
  pedido: Order;
  pago: OrderPayment;
  evidencias: PaymentProof[];
  ocupado: boolean;
  referenciaRepetida: string[] | null;
  onCancelar: () => void;
  onConfirmar: (datos: {
    method: ManualPaymentMethod;
    amountReceivedCents: number;
    reference: string | null;
    proofId: string | null;
    alternativeEvidence: string | null;
    note: string | null;
    verified: boolean;
    referenceReuseReviewed: boolean;
  }) => void;
}) {
  const sugerido = evidencias.find((p) => p.status === "PENDIENTE") ?? null;
  const [metodo, setMetodo] = useState<ManualPaymentMethod>("TRANSFERENCIA");
  const [valor, setValor] = useState("");
  const [referencia, setReferencia] = useState(sugerido?.reference ?? "");
  const [comprobante, setComprobante] = useState<string>(sugerido?.id ?? "");
  const [justificacion, setJustificacion] = useState("");
  const [nota, setNota] = useState("");
  const [verificado, setVerificado] = useState(false);
  const [reusoRevisado, setReusoRevisado] = useState(false);

  // La referencia ya usada en otro pedido: la advierte el comprobante elegido o el backend al intentar confirmar.
  const usadaEn = referenciaRepetida ?? evidencias.find((p) => p.id === comprobante)?.referenceUsedBy ?? [];
  const recibido = centavosDelPago(valor);
  const falta =
    faltaParaConfirmar({
      totalCents: pago.totalCents,
      recibidoCents: recibido,
      conComprobante: Boolean(comprobante),
      referencia,
      justificacion,
      verificado,
    }) ??
    (usadaEn.length > 0 && !reusoRevisado
      ? "La referencia ya se uso en otro pedido: marca que revisaste que es otra transaccion."
      : usadaEn.length > 0 && !nota.trim()
        ? "Explica en las observaciones por que es otra transaccion."
        : null);

  return (
    <form
      aria-label="Confirmar pago"
      className="space-y-3 rounded-xl border border-border p-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (falta || recibido == null) return;
        onConfirmar({
          method: metodo,
          amountReceivedCents: recibido,
          reference: referencia.trim() || null,
          proofId: comprobante || null,
          alternativeEvidence: comprobante ? null : justificacion.trim(),
          note: nota.trim() || null,
          verified: verificado,
          referenceReuseReviewed: usadaEn.length > 0 && reusoRevisado,
        });
      }}
    >
      <h4 className="text-sm font-semibold">Confirmar el pago de {pedido.numeroLegible}</h4>
      <p className="text-sm">
        Total que debe pagar el cliente: <strong className="tabular-nums">{formatCop(pago.totalCents)}</strong>
        {recibido != null && (
          <>
            {" · "}Estas registrando: <strong className="tabular-nums">{formatCop(recibido)}</strong>
          </>
        )}
      </p>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <label className="text-xs font-medium" htmlFor="medio-pago">
            Medio de pago
          </label>
          <SelectNative id="medio-pago" value={metodo} onChange={(e) => setMetodo(e.target.value as ManualPaymentMethod)}>
            {(Object.keys(MEDIO_DE_PAGO_LABEL) as ManualPaymentMethod[]).map((m) => (
              <option key={m} value={m}>
                {MEDIO_DE_PAGO_LABEL[m]}
              </option>
            ))}
          </SelectNative>
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium" htmlFor="valor-recibido">
            Valor recibido
          </label>
          <Input
            id="valor-recibido"
            inputMode="numeric"
            placeholder={formatCop(pago.totalCents)}
            value={valor}
            onChange={(e) => setValor(e.target.value)}
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium" htmlFor="comprobante-usado">
            Evidencia
          </label>
          <SelectNative id="comprobante-usado" value={comprobante} onChange={(e) => setComprobante(e.target.value)}>
            {evidencias.map((p) => (
              <option key={p.id} value={p.id}>
                Comprobante del {emailDateTime(p.receivedAt)}
              </option>
            ))}
            <option value="">Sin comprobante: lo verifique directo en el banco</option>
          </SelectNative>
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium" htmlFor="referencia-pago">
            Referencia de la transaccion{comprobante ? " (opcional)" : ""}
          </label>
          <Input
            id="referencia-pago"
            maxLength={80}
            value={referencia}
            onChange={(e) => setReferencia(e.target.value)}
          />
        </div>
      </div>

      {!comprobante && (
        <div className="space-y-1">
          <label className="text-xs font-medium" htmlFor="justificacion-pago">
            Como verificaste el pago (obligatorio sin comprobante, al menos {MINIMO_DE_LA_JUSTIFICACION} caracteres)
          </label>
          <textarea
            id="justificacion-pago"
            className={TEXTAREA}
            maxLength={500}
            placeholder="Transferencia vista en Bancolombia el 30 de noviembre a las 10:15, desde la cuenta de Laura Perez"
            value={justificacion}
            onChange={(e) => setJustificacion(e.target.value)}
          />
        </div>
      )}

      <div className="space-y-1">
        <label className="text-xs font-medium" htmlFor="nota-pago">
          Observaciones (opcional)
        </label>
        <textarea id="nota-pago" className={TEXTAREA} maxLength={500} value={nota} onChange={(e) => setNota(e.target.value)} />
      </div>

      <label className="flex items-start gap-2 text-sm">
        <Checkbox
          className="mt-0.5"
          checked={verificado}
          onChange={(e) => setVerificado(e.target.checked)}
          aria-label="Verifique la recepcion del dinero"
        />
        <span>
          Verifique que el dinero llego a la cuenta del negocio. Al confirmar se descuenta el inventario, se registra la
          venta y se le avisa al cliente.
        </span>
      </label>

      {usadaEn.length > 0 && (
        <div className="space-y-2 rounded-lg bg-muted/40 p-3">
          <Alert variant="warning">
            Esta referencia ya se uso como pago de {usadaEn.join(", ")}. Confirma solo si revisaste en el banco que es
            otra transaccion, y explica por que en las observaciones.
          </Alert>
          <label className="flex items-start gap-2 text-sm">
            <Checkbox
              className="mt-0.5"
              checked={reusoRevisado}
              onChange={(e) => setReusoRevisado(e.target.checked)}
              aria-label="Revise que es otra transaccion"
            />
            <span>Revise que es otra transaccion (queda anotado con mi nombre).</span>
          </label>
        </div>
      )}

      {falta && recibido != null && recibido !== pago.totalCents && <Alert variant="error">{falta}</Alert>}

      <div className="flex justify-end gap-2">
        <AdminButton type="button" variant="ghost" onClick={onCancelar}>
          Cancelar
        </AdminButton>
        <AdminButton type="submit" loading={ocupado} disabled={Boolean(falta)} title={falta ?? undefined}>
          Confirmar pago
        </AdminButton>
      </div>
    </form>
  );
}
