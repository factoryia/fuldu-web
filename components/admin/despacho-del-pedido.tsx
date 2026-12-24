"use client";

import { useEffect, useMemo, useState, useTransition } from "react";

import { confirmar } from "@/lib/confirmar";
import {
  aceptarDespachoAction,
  confirmarDespachoAction,
  decidirDespachoAction,
  despachoDelPedidoAction,
  iniciarPreparacionAction,
  modalidadDePagoAction,
  recalcularDespachoAction,
  registrarDevolucionAction,
  registrarEntregaAction,
  reintentarLuciaDelDespachoAction,
  type DespachoResult,
} from "@/lib/actions/despacho-del-pedido";
import {
  ESTADO_DE_ASIGNACION,
  ESTADO_EN_LUCIA,
  FINANCIERO,
  MOTIVO_PENDIENTE,
  asignadoEn,
  borradorDe,
  decisionDe,
  problemasDelBorrador,
  type Borrador,
  type DespachoDelPedido,
  type EstadoDeAsignacion,
} from "@/lib/admin/despacho-del-pedido";
import type { StatusTone } from "@/lib/admin/nav";
import { emailDateTime } from "@/lib/format";
import { toast } from "@/lib/toast";
import { AdminButton } from "@/components/admin/admin-button";
import { ResolucionDeLucia } from "@/components/admin/lucia/resolucion-de-lucia";
import { Alert } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/ui/status-badge";
import type { Order } from "@/types";

const TONO: Record<EstadoDeAsignacion, StatusTone> = {
  PENDIENTE: "neutral",
  RECOMENDADA: "pending",
  MODIFICADA: "draft",
  CONFIRMADA: "active",
  EN_PREPARACION: "paid",
  DESPACHADA: "delivered",
  ENTREGADA: "fulfilled",
  CANCELADA: "cancelled",
};

export type PuedeEnDespacho = {
  /** Cambiar y confirmar la asignacion, la modalidad (PUT_PEDIDOS). */
  decidir: boolean;
  /** Preparar, despachar, devolver y reintentar Lucia (STATUS_PEDIDOS). */
  operar: boolean;
};

/**
 * Asignacion de inventario y despacho de un pedido (motor de despacho, Fase 2). El motor recomienda de que ubicaciones
 * sale cada unidad; el administrador la acepta o la cambia, la confirma, inicia la preparacion y confirma la salida.
 * Un negocio sin el motor encendido no ve nada aqui (todo sigue como siempre).
 */
export function DespachoDelPedidoSeccion({
  businessId,
  pedido,
  puede,
  onCambio,
}: {
  businessId: string;
  pedido: Order;
  puede: PuedeEnDespacho;
  onCambio?: () => void;
}) {
  const [d, setD] = useState<DespachoDelPedido | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editando, setEditando] = useState(false);
  const [borrador, setBorrador] = useState<Borrador>({});
  const [ocupado, iniciar] = useTransition();

  useEffect(() => {
    let vivo = true;
    despachoDelPedidoAction(businessId, pedido.id).then((r) => {
      if (!vivo) return;
      if (r.ok) {
        setD(r.despacho);
        setError(null);
      } else setError(r.message);
    });
    return () => {
      vivo = false;
    };
  }, [businessId, pedido.id, pedido.status, pedido.updatedAt]);

  const problemas = useMemo(() => (d && editando ? problemasDelBorrador(d, borrador) : []), [d, editando, borrador]);

  function aplicar(r: DespachoResult, exito: string) {
    if (r.ok) {
      setD(r.despacho);
      setEditando(false);
      toast(exito, "success");
      onCambio?.();
      return;
    }
    if (r.code === "dispatch_allocation_changed") {
      // Otra persona cambio la asignacion: se vuelve a leer lo vigente.
      toast(r.message, "error");
      despachoDelPedidoAction(businessId, pedido.id).then((x) => x.ok && setD(x.despacho));
      setEditando(false);
      return;
    }
    toast(r.message, "error");
  }

  if (error) {
    return (
      <section aria-label="Asignacion de inventario y despacho" className="space-y-2">
        <h3 className="text-sm font-semibold">Asignacion de inventario y despacho</h3>
        <Alert variant="error">{error}</Alert>
      </section>
    );
  }
  if (!d) return null;
  // Sin el motor encendido y sin nada pendiente de antes, la seccion no existe: el pedido funciona como siempre.
  if (!d.operando && !d.devolucionPendiente && d.estado === "PENDIENTE") return null;

  const puedeAccion = (a: DespachoDelPedido["acciones"][number]) => d.acciones.includes(a);
  const contraEntrega = d.modalidad === "CONTRA_ENTREGA";

  return (
    <section aria-label="Asignacion de inventario y despacho" className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="mr-auto text-sm font-semibold">Asignacion de inventario y despacho</h3>
        <StatusBadge tone={TONO[d.estado]} label={ESTADO_DE_ASIGNACION[d.estado]} />
        <StatusBadge tone="neutral" label={contraEntrega ? "Contra entrega" : "Pago anticipado"} />
        <StatusBadge tone={d.financiero === "PAGADO" ? "paid" : d.financiero === "CANCELADO" ? "cancelled" : "pending"}
          label={FINANCIERO[d.financiero]} />
      </div>
      <p className="text-xs text-muted-foreground">
        Solo lo ve el equipo: al cliente nunca se le dice de que sede sale su pedido.
      </p>

      <dl className="grid gap-3 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-xs text-muted-foreground">Destino</dt>
          <dd>{d.destino ?? "Sin destino confirmado"}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Regla aplicada</dt>
          <dd>{d.regla ?? "Sin recomendacion todavia"}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Unidades</dt>
          <dd>{d.unidadesAseguradas ? "Aseguradas en sus ubicaciones" : "Sin reservar (solo recomendacion)"}</dd>
        </div>
      </dl>
      {d.explicacion && <p className="text-xs text-muted-foreground">{d.explicacion}</p>}

      {d.incidencia && <Alert variant="warning" title="Revisa">{d.incidencia}</Alert>}
      {d.devolucionPendiente && (
        <Alert variant="warning" title="Devolucion pendiente">
          El pedido se cancelo despues de salir de la sede. Sus unidades siguen afuera hasta que registres que volvieron.
        </Alert>
      )}
      {d.sugerenciaDeModalidad && puede.decidir && puedeAccion("CAMBIAR_MODALIDAD") && (
        <Alert variant="info" title="Contra entrega">
          {d.sugerenciaDeModalidad}{" "}
          <button
            type="button"
            className="underline"
            disabled={ocupado}
            onClick={() =>
              iniciar(async () =>
                aplicar(await modalidadDePagoAction(businessId, pedido.id, "CONTRA_ENTREGA"), "Quedo contra entrega."),
              )
            }
          >
            Marcarlo contra entrega
          </button>
        </Alert>
      )}

      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 text-left text-xs text-muted-foreground">
            <tr>
              <th className="px-3 py-2 font-medium">Producto</th>
              <th className="px-3 py-2 font-medium">Pedido</th>
              <th className="px-3 py-2 font-medium">{editando ? "Unidades por ubicacion" : "Sale de"}</th>
              <th className="px-3 py-2 font-medium">Pendiente</th>
            </tr>
          </thead>
          <tbody>
            {d.productos.map((p) => {
              const asignado = editando ? asignadoEn(borrador, p.producto) : p.asignado;
              const pendiente = Math.max(0, p.solicitado - asignado);
              return (
                <tr key={p.producto} className="border-t border-border align-top">
                  <td className="px-3 py-2">
                    <span className="block">{p.titulo}</span>
                    {p.sku && <span className="block text-xs text-muted-foreground">{p.sku}</span>}
                    {p.kit && <span className="block text-xs text-muted-foreground">Kit: sale por sus componentes</span>}
                  </td>
                  <td className="px-3 py-2 tabular-nums">{p.solicitado}</td>
                  <td className="px-3 py-2">
                    {editando && !p.kit ? (
                      <ul className="space-y-1">
                        {p.existencias.filter((e) => e.elegible).map((e) => (
                          <li key={e.ubicacion} className="flex items-center gap-2">
                            <Input
                              aria-label={`Unidades de ${p.titulo} desde ${e.nombre}`}
                              type="number"
                              min={0}
                              max={p.solicitado}
                              className="w-20"
                              value={borrador[p.producto]?.[e.ubicacion] ?? 0}
                              onChange={(ev) => {
                                const n = Math.max(0, Math.floor(Number(ev.target.value) || 0));
                                setBorrador((b) => ({ ...b, [p.producto]: { ...b[p.producto], [e.ubicacion]: n } }));
                              }}
                            />
                            <span className="min-w-0 flex-1 truncate">{e.nombre}</span>
                            <span className="text-xs tabular-nums text-muted-foreground">hay {e.cantidad}</span>
                          </li>
                        ))}
                      </ul>
                    ) : p.tomas.length === 0 ? (
                      <span className="text-muted-foreground">Sin ubicacion</span>
                    ) : (
                      <ul className="space-y-0.5">
                        {p.tomas.map((t) => {
                          const hay = p.existencias.find((e) => e.ubicacion === t.ubicacion)?.cantidad;
                          return (
                            <li key={t.ubicacion}>
                              {t.cantidad} de {t.nombre}
                              {hay !== undefined && !d.unidadesAseguradas && (
                                <span className="text-xs text-muted-foreground"> (hay {hay})</span>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    {pendiente > 0 ? (
                      <span className="text-[var(--warning,#b45309)]">
                        {pendiente}
                        {!editando && p.motivo && (
                          <span className="block text-xs">{MOTIVO_PENDIENTE[p.motivo] ?? p.motivo}</span>
                        )}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">0</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {!editando && d.porUbicacion.length > 0 && (
        <p className="text-xs text-muted-foreground">
          Por sede: {d.porUbicacion.map((u) => `${u.nombre} ${u.unidades}`).join(" · ")}
        </p>
      )}
      {editando && (
        <p className="text-xs text-muted-foreground">
          {d.variasUbicaciones ? "Puede salir de varias ubicaciones" : "Todo el pedido sale de una sola ubicacion"}
          {" · "}
          {d.dividirUnidades ? "las unidades de un producto se pueden repartir" : "cada producto sale entero de una ubicacion"}
          . Lo que no asignes queda pendiente: nunca se inventan existencias.
        </p>
      )}
      {problemas.length > 0 && (
        <Alert variant="warning" title="Antes de guardar">
          <ul className="list-disc space-y-0.5 pl-4">
            {problemas.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </Alert>
      )}

      {d.lucia.conectado && (
        <div className="rounded-lg border border-border p-3 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-auto font-medium">Lucia</span>
            <StatusBadge
              tone={d.lucia.estado === "REGISTRADO" ? "paid" : d.lucia.estado === "ERROR" || d.lucia.estado === "BLOQUEADO"
                ? "cancelled" : "neutral"}
              label={ESTADO_EN_LUCIA[d.lucia.estado]}
            />
          </div>
          {d.lucia.momento && <p className="mt-1 text-xs text-muted-foreground">Este pedido {d.lucia.momento}.</p>}
          {d.lucia.sucursal != null && (
            <p className="mt-1 text-xs text-muted-foreground">Sucursal de Lucia segun la asignacion: {d.lucia.sucursal}</p>
          )}
          {d.lucia.consecutivo && <p className="mt-1 text-xs">Consecutivo {d.lucia.consecutivo}</p>}
          {d.lucia.aviso && <p className="mt-1 text-xs text-[var(--warning,#b45309)]">{d.lucia.aviso}</p>}
          {d.lucia.bloqueo && <p className="mt-1 text-xs text-[var(--warning,#b45309)]">{d.lucia.bloqueo}</p>}
          {d.lucia.estado === "INCIERTO" && (
            <p className="mt-1 text-xs text-[var(--warning,#b45309)]">
              Se mando a Lucia y no se sabe si entro: no se reenvia solo para no duplicar la venta.
            </p>
          )}
          {d.lucia.manual && <p className="mt-1 text-xs text-muted-foreground">Resuelto a mano en Lucia.</p>}
          {puede.operar && puedeAccion("RESOLVER_LUCIA") && (
            <ResolucionDeLucia
              businessId={businessId}
              orderId={pedido.id}
              onResuelto={() => despachoDelPedidoAction(businessId, pedido.id).then((x) => x.ok && setD(x.despacho))}
            />
          )}
          {d.lucia.error && <p className="mt-1 text-xs text-[var(--warning,#b45309)]">{d.lucia.error}</p>}
          {d.lucia.anulacionPendiente && (
            <p className="mt-1 text-xs text-[var(--warning,#b45309)]">
              El pedido se cancelo despues de registrarse en Lucia: anula el documento alla. fuldu no lo anula.
            </p>
          )}
        </div>
      )}

      {(d.confirmadaEn || d.preparacionEn || d.despachadaEn) && (
        <p className="text-xs text-muted-foreground">
          {d.confirmadaEn && `Confirmada ${emailDateTime(d.confirmadaEn)}`}
          {d.preparacionEn && ` · Preparacion ${emailDateTime(d.preparacionEn)}`}
          {d.despachadaEn && ` · Salio ${emailDateTime(d.despachadaEn)}`}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2">
        {editando ? (
          <>
            <AdminButton type="button" variant="ghost" size="sm" disabled={ocupado} onClick={() => setEditando(false)}>
              Descartar cambios
            </AdminButton>
            <AdminButton
              type="button"
              variant="secondary"
              size="sm"
              loading={ocupado}
              onClick={() =>
                iniciar(async () =>
                  aplicar(
                    await decidirDespachoAction(businessId, pedido.id, decisionDe(d, borrador, false)),
                    "Cambios guardados sin confirmar.",
                  ),
                )
              }
            >
              Guardar sin confirmar
            </AdminButton>
            <AdminButton
              type="button"
              size="sm"
              loading={ocupado}
              disabled={problemas.length > 0}
              onClick={async () => {
                if (d.unidadesAseguradas && !(await confirmar({
                  titulo: "¿Cambiar la asignación?",
                  detalle: "Las unidades ya están aseguradas: volverán a sus ubicaciones y saldrán de las nuevas.",
                  accion: "Cambiar asignación",
                }))) return;
                iniciar(async () =>
                  aplicar(
                    await decidirDespachoAction(businessId, pedido.id, decisionDe(d, borrador, true)),
                    "Asignacion confirmada.",
                  ),
                );
              }}
            >
              Confirmar asignacion
            </AdminButton>
          </>
        ) : (
          <>
            {puede.decidir && puedeAccion("CAMBIAR_MODALIDAD") && (
              <AdminButton
                type="button"
                variant="ghost"
                size="sm"
                loading={ocupado}
                onClick={() =>
                  iniciar(async () =>
                    aplicar(
                      await modalidadDePagoAction(businessId, pedido.id, contraEntrega ? "ANTICIPADO" : "CONTRA_ENTREGA"),
                      contraEntrega ? "Quedo con pago anticipado." : "Quedo contra entrega.",
                    ),
                  )
                }
              >
                {contraEntrega ? "Cambiar a pago anticipado" : "Cambiar a contra entrega"}
              </AdminButton>
            )}
            {puede.decidir && puedeAccion("RECALCULAR") && (
              <AdminButton
                type="button"
                variant="ghost"
                size="sm"
                loading={ocupado}
                onClick={() =>
                  iniciar(async () =>
                    aplicar(await recalcularDespachoAction(businessId, pedido.id), "Recomendacion recalculada."),
                  )
                }
              >
                Recalcular
              </AdminButton>
            )}
            {puede.decidir && puedeAccion("MODIFICAR") && (
              <AdminButton
                type="button"
                variant="secondary"
                size="sm"
                disabled={ocupado}
                onClick={() => {
                  setBorrador(borradorDe(d));
                  setEditando(true);
                }}
              >
                Modificar
              </AdminButton>
            )}
            {puede.decidir && puedeAccion("ACEPTAR") && (
              <AdminButton
                type="button"
                size="sm"
                loading={ocupado}
                onClick={() =>
                  iniciar(async () =>
                    aplicar(await aceptarDespachoAction(businessId, pedido.id, d.version), "Recomendacion aceptada."),
                  )
                }
              >
                Aceptar recomendacion
              </AdminButton>
            )}
            {puede.operar && puedeAccion("INICIAR_PREPARACION") && (
              <AdminButton
                type="button"
                size="sm"
                loading={ocupado}
                onClick={async () => {
                  if (!(await confirmar({
                    titulo: "¿Iniciar la preparación?",
                    detalle: contraEntrega
                      ? "Las unidades salen de sus ubicaciones y la asignación ya no se cambia."
                      : "La asignación ya no se cambia y el pedido se registra en Lucia.",
                    accion: "Iniciar preparación",
                  }))) return;
                  iniciar(async () =>
                    aplicar(await iniciarPreparacionAction(businessId, pedido.id, d.version), "Preparacion iniciada."),
                  );
                }}
              >
                Iniciar preparacion
              </AdminButton>
            )}
            {puede.operar && puedeAccion("DESPACHAR") && (
              <AdminButton
                type="button"
                size="sm"
                loading={ocupado}
                onClick={async () => {
                  if (!(await confirmar({
                    titulo: "¿La mercancía ya salió?",
                    detalle: contraEntrega
                      ? "Se registra en Lucia como contra entrega; el pago se confirma después."
                      : undefined,
                    accion: "Sí, ya salió",
                  }))) return;
                  iniciar(async () =>
                    aplicar(await confirmarDespachoAction(businessId, pedido.id, d.version), "Salida confirmada."),
                  );
                }}
              >
                Confirmar despacho
              </AdminButton>
            )}
            {puede.operar && puedeAccion("REGISTRAR_ENTREGA") && (
              <AdminButton
                type="button"
                variant="secondary"
                size="sm"
                loading={ocupado}
                onClick={() =>
                  iniciar(async () =>
                    aplicar(
                      await registrarEntregaAction(businessId, pedido.id, d.version),
                      contraEntrega && d.financiero !== "PAGADO"
                        ? "Entrega registrada. El pago se confirma aparte."
                        : "Entrega registrada.",
                    ),
                  )
                }
              >
                Registrar entrega
              </AdminButton>
            )}
            {puede.operar && puedeAccion("REGISTRAR_DEVOLUCION") && (
              <AdminButton
                type="button"
                variant="secondary"
                size="sm"
                loading={ocupado}
                onClick={async () => {
                  if (!(await confirmar({
                    titulo: "¿La mercancía ya volvió a la sede?",
                    detalle: "Sus unidades vuelven a las ubicaciones de donde salieron.",
                    accion: "Registrar devolución",
                  })))
                    return;
                  iniciar(async () =>
                    aplicar(await registrarDevolucionAction(businessId, pedido.id), "Devolucion registrada."),
                  );
                }}
              >
                Registrar devolucion
              </AdminButton>
            )}
            {puede.operar && puedeAccion("REINTENTAR_LUCIA") && d.lucia.conectado && (
              <AdminButton
                type="button"
                variant="secondary"
                size="sm"
                loading={ocupado}
                onClick={() =>
                  iniciar(async () =>
                    aplicar(await reintentarLuciaDelDespachoAction(businessId, pedido.id), "Registro en Lucia reintentado."),
                  )
                }
              >
                Reintentar en Lucia
              </AdminButton>
            )}
          </>
        )}
      </div>
    </section>
  );
}
