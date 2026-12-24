"use client";

import { useMemo, useState, useTransition, type ReactNode } from "react";
import Link from "next/link";
import { MessageCircle, Plus, ShoppingCart } from "lucide-react";

import { confirmar, type Pregunta } from "@/lib/confirmar";
import {
  buscarClientesParaVincularAction,
  cambiarEstadoPedidoAction,
  fijarEnvioPedidoAction,
  pedidoAction,
  regularizarFaltanteAction,
  vincularClientePedidoAction,
} from "@/lib/actions/pedidos";
import { telefonoLegible } from "@/lib/admin/clientes";
import { centavosDe } from "@/lib/envios";
import { emailDateTime, formatCop } from "@/lib/format";
import {
  ESTADOS_DE_PEDIDO,
  ESTADO_FALTANTE_LABEL,
  ESTADO_PEDIDO_LABEL,
  ESTADO_PEDIDO_TONO,
  TRANSICION_LABEL,
  VINCULO_LABEL,
  descuentoDe,
  envioPorConfirmar,
  faltantesAbiertos,
  pagoDelPedido,
  filtrarPedidos,
  ordenarPedidos,
  origenDelPedido,
  tipoAlComprar,
  transicionesDe,
  unidadesDe,
  unidadesFaltantes,
  type TransicionDePedido,
} from "@/lib/pedidos";
import { toast } from "@/lib/toast";
import { AdminButton } from "@/components/admin/admin-button";
import { AdminEmptyState } from "@/components/admin/admin-empty-state";
import { AdminPageHeader, AdminToolbar } from "@/components/admin/admin-page-header";
import { AdminScroll } from "@/components/admin/admin-scroll";
import { CrearPedidoDialog } from "@/components/admin/crear-pedido-dialog";
import { PedidoEnLuciaSeccion } from "@/components/admin/lucia/pedido-en-lucia";
import { PedidoEnSiigoSeccion } from "@/components/admin/siigo/pedido-en-siigo";
import { PagoDelPedidoSeccion } from "@/components/admin/pago-del-pedido";
import { DespachoDelPedidoSeccion } from "@/components/admin/despacho-del-pedido";
import { Alert } from "@/components/ui/alert";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { SearchInput } from "@/components/ui/search-input";
import { SelectNative } from "@/components/ui/select-native";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/components/ui/table";
import type { Customer, Order, OrderShortfall, OrderStatus } from "@/types";

/**
 * Cancelar pide confirmacion. Confirmar un pago ya no es un boton con pregunta: va por la seccion Pago, con su
 * evidencia (bloque 01 de pagos).
 */
const CONFIRMACION: Partial<Record<TransicionDePedido, (p: Order) => Pregunta>> = {
  CANCELLED: (p) => ({
    titulo: `¿Cancelar el pedido ${p.numeroLegible}?`,
    detalle: "El cliente ya no podrá pagarlo y se le avisa por el chat.",
    accion: "Cancelar pedido",
    cancelar: "Volver",
    peligro: true,
  }),
};

function MetodoBadge({ pedido }: { pedido: Pick<Order, "paymentMethod" | "origin"> }) {
  return (
    <span className="inline-flex h-[22px] items-center rounded-full border border-border px-2.5 text-[11px] font-medium leading-none text-muted-foreground">
      {pagoDelPedido(pedido)}
    </span>
  );
}

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string | null | undefined }) {
  if (!valor) return null;
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{etiqueta}</dt>
      <dd className="mt-0.5 text-sm">{valor}</dd>
    </div>
  );
}

/** Una fila de cuentas bajo los productos: Productos, Descuentos, Envio, Total. */
function Cuenta({ etiqueta, valor, fuerte = false }: { etiqueta: string; valor: string; fuerte?: boolean }) {
  return (
    <tr>
      <td colSpan={3} className={`h-9 px-4 text-right text-sm ${fuerte ? "font-medium" : "text-muted-foreground"}`}>
        {etiqueta}
      </td>
      <td className={`h-9 px-4 text-right text-sm tabular-nums ${fuerte ? "font-semibold" : ""}`}>{valor}</td>
    </tr>
  );
}

/**
 * El envio de un pedido pendiente: se fija si quedo por confirmar (el
 * municipio no estaba en las tarifas) o se corrige. El backend vuelve a sumar.
 */
function FijarEnvio({
  pedido,
  guardando,
  onFijar,
}: {
  pedido: Order;
  guardando: boolean;
  onFijar: (cents: number) => void;
}) {
  const [valor, setValor] = useState("");
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      className="flex flex-wrap items-end gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        const cents = centavosDe(valor);
        if (cents === null) {
          setError("Escribe el valor en pesos, por ejemplo 8.800.");
          return;
        }
        setError(null);
        onFijar(cents);
      }}
    >
      <div className="space-y-1">
        <label htmlFor={`envio-${pedido.id}`} className="text-xs text-muted-foreground">
          {envioPorConfirmar(pedido) ? "Valor del envio" : "Corregir el envio"}
        </label>
        <Input
          id={`envio-${pedido.id}`}
          inputMode="numeric"
          placeholder="8.800"
          className="w-36"
          value={valor}
          aria-invalid={error ? true : undefined}
          onChange={(e) => setValor(e.target.value)}
        />
      </div>
      <AdminButton type="submit" size="sm" variant="secondary" loading={guardando} disabled={!valor.trim()}>
        {envioPorConfirmar(pedido) ? "Fijar envio" : "Guardar envio"}
      </AdminButton>
      {pedido.shippingDetail && (
        <p className="w-full text-xs text-muted-foreground">
          Como lo calculo la tabla de envios: {pedido.shippingDetail}
        </p>
      )}
      {error && (
        <p role="alert" className="w-full text-xs text-destructive">
          {error}
        </p>
      )}
    </form>
  );
}

/** Que paso con un faltante ya cerrado, en una frase. */
function cierreDelFaltante(f: OrderShortfall): string {
  const cuando = f.resolvedAt ? emailDateTime(f.resolvedAt) : "";
  const quien = f.resolvedByName ? ` por ${f.resolvedByName}` : "";
  switch (f.status) {
    case "FILLED":
      return `Despachado el ${cuando}${quien}: se desconto del stock en ese momento.`;
    case "WAIVED":
      return `Cerrado sin despachar el ${cuando}${quien}${f.note ? `: ${f.note}` : "."}`;
    case "CANCELLED":
      return `Se cancelo el pedido el ${cuando}: ya no se deben.`;
    default:
      return "";
  }
}

/**
 * Los productos que se quedaron cortos de stock al pagar el pedido (F-8):
 * cuanto se pidio, cuanto se desconto y cuanto falta, y que hacer con lo que
 * falta. Que el stock suba no los cierra: lo decide una persona.
 */
function FaltantesDelPedido({
  pedido,
  guardando,
  onRegularizar,
  puedeRegularizar = true,
}: {
  pedido: Order;
  guardando: boolean;
  onRegularizar: (productId: string, accion: "FILL" | "WAIVE", nota: string | null) => void;
  /** PUT_PEDIDOS: sin el se ven los faltantes, pero no los botones (permisos v2). */
  puedeRegularizar?: boolean;
}) {
  const [cerrando, setCerrando] = useState<string | null>(null);
  const [nota, setNota] = useState("");
  const faltantes = pedido.shortfalls ?? [];
  if (faltantes.length === 0) return null;
  const titulo = (productId: string) => pedido.items.find((i) => i.productId === productId)?.title ?? "Producto";
  const abiertos = faltantesAbiertos(pedido).length > 0;

  return (
    <section aria-label="Faltante de inventario" className="space-y-3">
      <h3 className="text-sm font-semibold">Faltante de inventario</h3>
      {abiertos && (
        <Alert variant="warning" title="Este pedido debe unidades que no habia en stock">
          Al pagarlo el inventario no alcanzo y no baja de cero. Decide que hacer con lo que falta: despacharlo cuando
          llegue el stock (se descuenta en ese momento) o cerrar el faltante sin despachar. Cerrarlo no devuelve dinero:
          eso se arregla con el cliente por fuera.
        </Alert>
      )}
      <div className="overflow-hidden rounded-xl border border-border">
        <Table>
          <TableHead>
            <tr>
              <TableHeaderCell>Producto</TableHeaderCell>
              <TableHeaderCell className="text-right">Pedidas</TableHeaderCell>
              <TableHeaderCell className="text-right">Descontadas</TableHeaderCell>
              <TableHeaderCell className="text-right">Faltan</TableHeaderCell>
              <TableHeaderCell>Estado</TableHeaderCell>
            </tr>
          </TableHead>
          <TableBody>
            {faltantes.map((f) => (
              <TableRow key={f.productId}>
                <TableCell className="h-11">
                  {titulo(f.productId)}
                  {f.status !== "OPEN" && <p className="text-xs text-muted-foreground">{cierreDelFaltante(f)}</p>}
                </TableCell>
                <TableCell className="h-11 text-right tabular-nums">{f.requested}</TableCell>
                <TableCell className="h-11 text-right tabular-nums">{f.discounted}</TableCell>
                <TableCell className="h-11 text-right font-medium tabular-nums">{f.missing}</TableCell>
                <TableCell className="h-11">
                  <StatusBadge
                    tone={f.status === "OPEN" ? "low" : f.status === "FILLED" ? "fulfilled" : "neutral"}
                    label={ESTADO_FALTANTE_LABEL[f.status]}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      {pedido.status === "PAID" &&
        faltantesAbiertos(pedido).map((f) =>
          cerrando === f.productId ? (
            <form
              key={f.productId}
              className="space-y-2 rounded-xl border border-border p-3"
              onSubmit={(e) => {
                e.preventDefault();
                onRegularizar(f.productId, "WAIVE", nota);
              }}
            >
              <label htmlFor={`nota-${f.productId}`} className="text-xs text-muted-foreground">
                Por que se cierra sin despachar {f.missing} de {titulo(f.productId)}
              </label>
              <textarea
                id={`nota-${f.productId}`}
                maxLength={300}
                rows={2}
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                placeholder="El cliente acepto el pedido incompleto"
                value={nota}
                onChange={(e) => setNota(e.target.value)}
              />
              <div className="flex flex-wrap justify-end gap-2">
                <AdminButton type="button" size="sm" variant="ghost" onClick={() => setCerrando(null)}>
                  Volver
                </AdminButton>
                <AdminButton type="submit" size="sm" variant="danger" loading={guardando} disabled={!nota.trim()}>
                  Cerrar sin despachar
                </AdminButton>
              </div>
            </form>
          ) : !puedeRegularizar ? (
            <p key={f.productId} className="text-xs text-muted-foreground">
              {titulo(f.productId)}: faltan {f.missing}
            </p>
          ) : (
            <div key={f.productId} className="flex flex-wrap items-center justify-end gap-2">
              <p className="mr-auto text-xs text-muted-foreground">
                {titulo(f.productId)}: faltan {f.missing}
              </p>
              <AdminButton
                type="button"
                size="sm"
                variant="secondary"
                loading={guardando}
                onClick={async () => {
                  if (
                    !(await confirmar({
                      titulo: `¿Despachar ${f.missing} de ${titulo(f.productId)}?`,
                      detalle: "Se descuentan del stock ahora; si no alcanza, no se descuenta nada.",
                      accion: "Despachar",
                    }))
                  )
                    return;
                  onRegularizar(f.productId, "FILL", null);
                }}
              >
                Despachar ahora
              </AdminButton>
              <AdminButton
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  setNota("");
                  setCerrando(f.productId);
                }}
              >
                Cerrar sin despachar
              </AdminButton>
            </div>
          ),
        )}
    </section>
  );
}

/**
 * El cliente del registro al que pertenece el pedido (V295) y como se verifico. Sin vinculo, lo dice: lo escrito en
 * el pedido (nombre, telefono) no prueba quien compro. Con PUT_PEDIDOS se puede vincular a mano a un cliente que ya
 * exista; un pedido ya vinculado no se cambia desde aqui.
 */
export function ClienteRegistradoDelPedido({
  businessId,
  pedido,
  puedeVincular,
  onVinculado,
}: {
  businessId: string;
  pedido: Order;
  puedeVincular: boolean;
  onVinculado: (pedido: Order) => void;
}) {
  const [buscando, setBuscando] = useState(false);
  const [texto, setTexto] = useState("");
  const [resultados, setResultados] = useState<Customer[] | null>(null);
  const [elegido, setElegido] = useState<Customer | null>(null);
  const [motivo, setMotivo] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [trabajando, iniciar] = useTransition();
  const cliente = pedido.commercialCustomer ?? null;

  function buscar() {
    setError(null);
    iniciar(async () => {
      const r = await buscarClientesParaVincularAction(businessId, texto);
      if (!r.ok) {
        setError(r.message);
        return;
      }
      setResultados(r.clientes);
    });
  }

  function vincular(c: Customer) {
    setError(null);
    iniciar(async () => {
      const r = await vincularClientePedidoAction(businessId, pedido.id, c.id, motivo);
      if (!r.ok) {
        setError(r.message);
        return;
      }
      setBuscando(false);
      setElegido(null);
      onVinculado(r.pedido);
      toast.success(`${pedido.numeroLegible} vinculado a ${c.name}`);
    });
  }

  return (
    <section aria-label="Cliente registrado" className="space-y-2">
      <h3 className="text-sm font-semibold">Cliente registrado</h3>
      {cliente ? (
        <dl className="grid gap-3 sm:grid-cols-2">
          <Dato etiqueta="Cliente" valor={cliente.name ?? "Cliente del registro"} />
          <Dato etiqueta="Telefono del registro" valor={telefonoLegible(cliente.phone)} />
          <Dato etiqueta="Como se verifico" valor={VINCULO_LABEL[cliente.link]} />
          <Dato etiqueta="Tipo con que compro" valor={tipoAlComprar(cliente)} />
          {cliente.currentTypeName !== cliente.typeNameAtPurchase && (
            <Dato etiqueta="Tipo hoy" valor={cliente.currentTypeName ?? "Sin tipo"} />
          )}
        </dl>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            Sin vincular. Los datos escritos en el pedido no prueban quien compro, asi que no se asocia a un cliente
            por su nombre, correo o telefono.
          </p>
          {puedeVincular && !buscando && (
            <AdminButton type="button" size="sm" variant="secondary" onClick={() => setBuscando(true)}>
              Vincular a un cliente
            </AdminButton>
          )}
          {puedeVincular && buscando && (
            <div className="space-y-3 rounded-xl border border-border p-3">
              {elegido ? (
                <form
                  className="space-y-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    vincular(elegido);
                  }}
                >
                  <p className="text-sm">
                    Vincular {pedido.numeroLegible} a <span className="font-medium">{elegido.name}</span>
                    {elegido.phone ? ` (${telefonoLegible(elegido.phone)})` : ""}. Queda en la bitacora y no se cambia despues desde
                    aqui.
                  </p>
                  <label htmlFor={`motivo-${pedido.id}`} className="text-xs text-muted-foreground">
                    Motivo (opcional)
                  </label>
                  <Input
                    id={`motivo-${pedido.id}`}
                    maxLength={200}
                    placeholder="Lo confirmo por telefono"
                    value={motivo}
                    onChange={(e) => setMotivo(e.target.value)}
                  />
                  <div className="flex flex-wrap justify-end gap-2">
                    <AdminButton type="button" size="sm" variant="ghost" onClick={() => setElegido(null)}>
                      Volver
                    </AdminButton>
                    <AdminButton type="submit" size="sm" variant="primary" loading={trabajando}>
                      Confirmar vinculo
                    </AdminButton>
                  </div>
                </form>
              ) : (
                <>
                  <form
                    className="flex flex-wrap items-end gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      buscar();
                    }}
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <label htmlFor={`buscar-cliente-${pedido.id}`} className="text-xs text-muted-foreground">
                        Buscar en Tienda &gt; Clientes
                      </label>
                      <Input
                        id={`buscar-cliente-${pedido.id}`}
                        placeholder="Nombre, telefono o documento"
                        value={texto}
                        onChange={(e) => setTexto(e.target.value)}
                      />
                    </div>
                    <AdminButton
                      type="submit"
                      size="sm"
                      variant="secondary"
                      loading={trabajando}
                      disabled={texto.trim().length < 2}
                    >
                      Buscar
                    </AdminButton>
                    <AdminButton type="button" size="sm" variant="ghost" onClick={() => setBuscando(false)}>
                      Cancelar
                    </AdminButton>
                  </form>
                  {resultados && resultados.length === 0 && (
                    <p className="text-xs text-muted-foreground">
                      Ningun cliente coincide. Registralo primero en Tienda &gt; Clientes.
                    </p>
                  )}
                  {resultados && resultados.length > 0 && (
                    <ul className="divide-y divide-border rounded-lg border border-border">
                      {resultados.map((c) => (
                        <li key={c.id} className="flex items-center justify-between gap-2 px-3 py-2">
                          <div className="min-w-0">
                            <p className="truncate text-sm">{c.name}</p>
                            <p className="truncate text-xs text-muted-foreground">
                              {[telefonoLegible(c.phone), c.document, c.type?.name].filter(Boolean).join(" · ") ||
                                "Sin datos de contacto"}
                            </p>
                          </div>
                          <AdminButton type="button" size="sm" variant="secondary" onClick={() => setElegido(c)}>
                            Elegir
                          </AdminButton>
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              )}
            </div>
          )}
        </>
      )}
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </section>
  );
}

/**
 * Lo que el paquete deja hacer con un pedido (permisos v2): pasarlo de estado
 * (STATUS_PEDIDOS), corregir el envio o un faltante (PUT_PEDIDOS) y mandarlo a
 * Lucia (POST_FACTURACION_TIENDA). El backend exige cada uno; esto solo evita
 * ensenar botones que responderian 403.
 */
export type PuedeEnPedidos = {
  cambiarEstado: boolean;
  modificar: boolean;
  mandarALucia: boolean;
  /** Registrar un pedido desde el panel (POST_PEDIDOS). Opcional: sin el, no se ofrece. */
  crear?: boolean;
  /** Ver comprobantes, confirmar el pago con evidencia y rechazar (CONFIRM_PAGO_PEDIDOS, bloque 01 de pagos). */
  validarPagos?: boolean;
};

const TODO_PERMITIDO: PuedeEnPedidos = {
  cambiarEstado: true,
  modificar: true,
  mandarALucia: true,
  validarPagos: true,
};

function PedidoDetalle({
  businessId,
  pedido,
  cambiando,
  onCambiar,
  onFijarEnvio,
  onRegularizar,
  onVinculado,
  onPagado,
  onClose,
  puede = TODO_PERMITIDO,
}: {
  businessId: string;
  pedido: Order;
  cambiando: boolean;
  onCambiar: (status: TransicionDePedido) => void;
  onPagado: () => void;
  onFijarEnvio: (cents: number) => void;
  onRegularizar: (productId: string, accion: "FILL" | "WAIVE", nota: string | null) => void;
  onVinculado: (pedido: Order) => void;
  onClose: () => void;
  puede?: PuedeEnPedidos;
}) {
  const transiciones = puede.cambiarEstado ? transicionesDe(pedido.status) : [];
  const faltan = unidadesFaltantes(pedido);
  const descuento = descuentoDe(pedido);
  const conEnvio = Boolean(pedido.shippingDestination);
  const porConfirmar = envioPorConfirmar(pedido);

  return (
    <Dialog
      title={`Pedido ${pedido.numeroLegible}`}
      description={`${emailDateTime(pedido.createdAt)} · ${pagoDelPedido(pedido)}`}
      onClose={onClose}
      size="lg"
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge
            tone={ESTADO_PEDIDO_TONO[pedido.status]}
            label={ESTADO_PEDIDO_LABEL[pedido.status]}
          />
          <MetodoBadge pedido={pedido} />
          {/* Los del chat lo cuentan en su seccion Origen, con el enlace a la conversacion. */}
          {!pedido.conversationId && (
            <span className="text-xs text-muted-foreground">Origen: {origenDelPedido(pedido)}</span>
          )}
          {pedido.paidAt && (
            <span className="text-xs text-muted-foreground">Pagado el {emailDateTime(pedido.paidAt)}</span>
          )}
        </div>

        <section aria-label="Productos" className="overflow-hidden rounded-xl border border-border">
          <Table>
            <TableHead>
              <tr>
                <TableHeaderCell>Producto</TableHeaderCell>
                <TableHeaderCell className="text-right">Cant.</TableHeaderCell>
                <TableHeaderCell className="text-right">Precio</TableHeaderCell>
                <TableHeaderCell className="text-right">Total</TableHeaderCell>
              </tr>
            </TableHead>
            <TableBody>
              {pedido.items.map((item) => (
                <TableRow key={`${item.productId}-${item.title}`}>
                  <TableCell className="h-11">
                    {item.title}
                    {item.promotionName && (
                      <p className="text-xs text-muted-foreground">Promocion: {item.promotionName}</p>
                    )}
                  </TableCell>
                  <TableCell className="h-11 text-right tabular-nums">{item.quantity}</TableCell>
                  <TableCell className="h-11 text-right tabular-nums">
                    {formatCop(item.unitPriceCents)}
                    {item.listUnitPriceCents != null && item.listUnitPriceCents > item.unitPriceCents && (
                      <p className="text-xs text-muted-foreground line-through">{formatCop(item.listUnitPriceCents)}</p>
                    )}
                  </TableCell>
                  <TableCell className="h-11 text-right tabular-nums">{formatCop(item.lineCents)}</TableCell>
                </TableRow>
              ))}
              {/* Con descuento, los productos van a precio de lista para que las cuentas sumen. */}
              {(descuento > 0 || conEnvio) && (
                <Cuenta etiqueta="Productos" valor={formatCop(pedido.subtotalCents + descuento)} />
              )}
              {descuento > 0 && <Cuenta etiqueta="Descuentos aplicados" valor={`- ${formatCop(descuento)}`} />}
              {pedido.commercialCondition && pedido.commercialCondition.cartDiscountCents > 0 && (
                <Cuenta
                  etiqueta={`Descuento ${pedido.commercialCondition.tierName ?? ""} de "${pedido.commercialCondition.name}"`}
                  valor={`- ${formatCop(pedido.commercialCondition.cartDiscountCents)}`}
                />
              )}
              {conEnvio && (
                <Cuenta
                  etiqueta={`Envio a ${pedido.shippingDestination}`}
                  valor={porConfirmar ? "Por confirmar" : formatCop(pedido.shippingCents ?? 0)}
                />
              )}
              <Cuenta
                etiqueta={porConfirmar ? "Total sin envio" : "Total"}
                valor={formatCop(pedido.totalCents)}
                fuerte
              />
            </TableBody>
          </Table>
        </section>

        {pedido.salesMode && (
          <p className="text-xs text-muted-foreground" aria-label="Modalidad de venta">
            Modalidad: {pedido.salesMode === "MAYORISTA" ? "compra mayorista" : "venta al detal"}
            {pedido.salesMode === "MAYORISTA" ? " (se paga por QR o llave, con comprobante)" : ""}.
          </p>
        )}
        {pedido.customerLinkPending && (
          <Alert variant="warning" title="Compra mayorista pendiente de vincular a un cliente">
            Este pedido no es todavia de ningun cliente del registro. Se puede cobrar y entregar igual, pero su pago no
            clasifica a nadie como mayorista hasta que lo vincules abajo, en Cliente del registro.
          </Alert>
        )}
        {pedido.commercialCondition && (
          <p className="text-xs text-muted-foreground" aria-label="Condicion comercial">
            Condicion comercial: {pedido.commercialCondition.name} (v{pedido.commercialCondition.version})
            {pedido.commercialCondition.tierName
              ? `, tramo ${pedido.commercialCondition.tierName}`
              : ", sin tramo"}
            , como quedo al crearlo.
          </p>
        )}

        {!pedido.conversationId && pedido.origin === "PANEL" && conEnvio && pedido.status === "PENDING" &&
          puede.modificar && <FijarEnvio pedido={pedido} guardando={cambiando} onFijar={onFijarEnvio} />}

        <FaltantesDelPedido
          pedido={pedido}
          guardando={cambiando}
          onRegularizar={onRegularizar}
          puedeRegularizar={puede.modificar}
        />

        <section aria-label="Cliente">
          <h3 className="text-sm font-semibold">Cliente</h3>
          <dl className="mt-2 grid gap-3 sm:grid-cols-2">
            <Dato etiqueta="Nombre" valor={pedido.customer.name} />
            <Dato etiqueta="NIT o cedula" valor={pedido.customer.document} />
            <Dato etiqueta="Telefono" valor={pedido.customer.phone} />
            <Dato etiqueta="Correo" valor={pedido.customer.email} />
            <Dato etiqueta="Direccion" valor={pedido.customer.address} />
            <Dato etiqueta="Notas" valor={pedido.customer.notes} />
          </dl>
        </section>

        <ClienteRegistradoDelPedido
          businessId={businessId}
          pedido={pedido}
          puedeVincular={puede.modificar}
          onVinculado={onVinculado}
        />

        {pedido.conversationId && (
          <section aria-label="Origen" className="space-y-3">
            <div>
              <h3 className="text-sm font-semibold">Origen</h3>
              <p className="mt-1 text-sm">
                {origenDelPedido(pedido)}: el cliente confirmo el pedido y el agente paso el chat a tu equipo para
                coordinar el pago{porConfirmar ? " y el envio" : ""}.
              </p>
              <Link
                href={`/inbox/${pedido.conversationId}`}
                className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
              >
                <MessageCircle className="size-4" aria-hidden />
                Abrir la conversacion
              </Link>
            </div>
            {conEnvio && pedido.status === "PENDING" && puede.modificar && (
              <FijarEnvio pedido={pedido} guardando={cambiando} onFijar={onFijarEnvio} />
            )}
          </section>
        )}

        {(pedido.providerReference || pedido.providerTransactionId) && !pedido.conversationId && (
          <section aria-label="Pago">
            <h3 className="text-sm font-semibold">Pago</h3>
            <dl className="mt-2 grid gap-3 sm:grid-cols-2">
              <Dato etiqueta="Referencia" valor={pedido.providerReference} />
              <Dato etiqueta="Transaccion" valor={pedido.providerTransactionId} />
            </dl>
          </section>
        )}

        <PagoDelPedidoSeccion
          businessId={businessId}
          pedido={pedido}
          puedeValidar={Boolean(puede.validarPagos)}
          puedeReintentarAvisos={puede.modificar}
          onPagado={onPagado}
        />

        <PedidoEnLuciaSeccion businessId={businessId} pedido={pedido} puedeMandar={puede.mandarALucia} />

        <PedidoEnSiigoSeccion businessId={businessId} pedido={pedido} puedeMandar={puede.mandarALucia} />

        <DespachoDelPedidoSeccion
          businessId={businessId}
          pedido={pedido}
          puede={{ decidir: puede.modificar, operar: puede.cambiarEstado }}
          onCambio={onPagado}
        />

        <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
          {transiciones.length === 0 && puede.cambiarEstado && (
            <p className="mr-auto text-xs text-muted-foreground">Este pedido ya esta cerrado.</p>
          )}
          {faltan > 0 && transiciones.includes("FULFILLED") && (
            <p className="mr-auto text-xs text-muted-foreground">
              Para marcarlo entregado, primero regulariza el faltante de {faltan} {faltan === 1 ? "unidad" : "unidades"}.
            </p>
          )}
          {transiciones.map((t) => (
            <AdminButton
              key={t}
              type="button"
              variant={t === "CANCELLED" ? "danger" : "primary"}
              loading={cambiando}
              disabled={t === "FULFILLED" && faltan > 0}
              onClick={async () => {
                const pregunta = CONFIRMACION[t];
                if (pregunta && !(await confirmar(pregunta(pedido)))) return;
                onCambiar(t);
              }}
            >
              {TRANSICION_LABEL[t]}
            </AdminButton>
          ))}
        </div>
      </div>
    </Dialog>
  );
}

export function PedidosAdmin({
  businessId,
  pedidos,
  tiendaUrl = null,
  error = null,
  busquedaInicial = "",
  estadoInicial = "",
  soloFaltantesInicial = false,
  puede = TODO_PERMITIDO,
  alFinal = null,
}: {
  businessId: string;
  pedidos: Order[];
  /** Lo que va debajo de la lista, dentro de la pantalla (las plantillas de los avisos del pedido). */
  alFinal?: ReactNode;
  puede?: PuedeEnPedidos;
  /** Enlace real de la tienda (sandbox e2b o /t/<slug>). */
  tiendaUrl?: string | null;
  /** Desde Clientes: llega filtrado por el telefono del comprador. */
  busquedaInicial?: string;
  /** Desde las alertas de pendientes: llega filtrado por estado. */
  estadoInicial?: OrderStatus | "";
  /** Llega mostrando solo los pedidos que deben unidades por falta de stock. */
  soloFaltantesInicial?: boolean;
  /** Cuando el backend no respondio: la pantalla lo dice en vez de fingir que no hay pedidos. */
  error?: string | null;
}) {
  const [lista, setLista] = useState<Order[]>(() => ordenarPedidos(pedidos));
  const [estado, setEstado] = useState<OrderStatus | "">(estadoInicial);
  const [busqueda, setBusqueda] = useState(busquedaInicial);
  const [abiertoId, setAbiertoId] = useState<string | null>(null);
  const [soloFaltantes, setSoloFaltantes] = useState(soloFaltantesInicial);
  const [cambiando, iniciar] = useTransition();
  const [creando, setCreando] = useState(false);

  /** El pedido recien creado desde el panel entra a la lista sin recargar; con abrir, se ve su detalle. */
  function creado(pedido: Order, abrir: boolean) {
    setLista((prev) => ordenarPedidos([pedido, ...prev.filter((p) => p.id !== pedido.id)]));
    if (abrir) {
      setCreando(false);
      setAbiertoId(pedido.id);
    }
  }

  const botonCrear = puede.crear ? (
    <AdminButton type="button" onClick={() => setCreando(true)}>
      <Plus className="size-4" aria-hidden />
      Crear pedido
    </AdminButton>
  ) : undefined;

  const conFaltante = useMemo(() => lista.filter((p) => unidadesFaltantes(p) > 0), [lista]);
  // Compras mayoristas sin cliente del registro (Fase 3 del programa mayorista abierto).
  const [soloSinVincular, setSoloSinVincular] = useState(false);
  const sinVincular = useMemo(() => lista.filter((p) => p.customerLinkPending), [lista]);
  const visibles = useMemo(
    () =>
      filtrarPedidos(lista, { status: estado, q: busqueda })
        .filter((p) => !soloFaltantes || unidadesFaltantes(p) > 0)
        .filter((p) => !soloSinVincular || p.customerLinkPending),
    [lista, estado, busqueda, soloFaltantes, soloSinVincular],
  );
  const abierto = abiertoId ? (lista.find((p) => p.id === abiertoId) ?? null) : null;

  function fijarEnvio(pedido: Order, cents: number) {
    iniciar(async () => {
      const r = await fijarEnvioPedidoAction(businessId, pedido.id, cents);
      if (!r.ok) {
        toast.error(r.message);
        return;
      }
      setLista((prev) => prev.map((p) => (p.id === r.pedido.id ? r.pedido : p)));
      toast.success(`${pedido.numeroLegible}: envio de ${formatCop(cents)}, total ${formatCop(r.pedido.totalCents)}`);
    });
  }

  function regularizar(pedido: Order, productId: string, accion: "FILL" | "WAIVE", nota: string | null) {
    iniciar(async () => {
      const r = await regularizarFaltanteAction(businessId, pedido.id, productId, accion, nota);
      if (!r.ok) {
        toast.error(r.message);
        return;
      }
      setLista((prev) => prev.map((p) => (p.id === r.pedido.id ? r.pedido : p)));
      toast.success(
        `${pedido.numeroLegible}: ${accion === "FILL" ? "faltante despachado" : "faltante cerrado sin despachar"}`,
      );
    });
  }

  /** Tras confirmar el pago: el pedido como quedo (pagado, con sus faltantes si los hubo). */
  function refrescar(pedido: Order) {
    iniciar(async () => {
      const r = await pedidoAction(businessId, pedido.id);
      if (r.ok) setLista((prev) => prev.map((p) => (p.id === r.pedido.id ? r.pedido : p)));
    });
  }

  function cambiar(pedido: Order, status: TransicionDePedido) {
    iniciar(async () => {
      const r = await cambiarEstadoPedidoAction(businessId, pedido.id, status);
      if (!r.ok) {
        toast.error(r.message);
        return;
      }
      setLista((prev) => prev.map((p) => (p.id === r.pedido.id ? r.pedido : p)));
      toast.success(`${pedido.numeroLegible}: ${ESTADO_PEDIDO_LABEL[r.pedido.status].toLowerCase()}`);
    });
  }

  const sinPedidos = lista.length === 0;

  return (
    <AdminScroll>
      <AdminPageHeader
        title="Pedidos"
        description="Lo que tus clientes compran en la tienda o le confirman a tu agente en el chat, pagado en linea o por WhatsApp."
        actions={botonCrear}
        toolbar={
          sinPedidos ? undefined : (
            <AdminToolbar>
              <SearchInput
                placeholder="Buscar por numero, cliente o telefono"
                className="w-full sm:max-w-xs"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                aria-label="Buscar pedidos"
              />
              <SelectNative
                aria-label="Filtrar por estado"
                className="w-auto min-w-[160px]"
                value={estado}
                onChange={(e) => setEstado(e.target.value as OrderStatus | "")}
              >
                <option value="">Todos los estados</option>
                {ESTADOS_DE_PEDIDO.map((s) => (
                  <option key={s} value={s}>
                    {ESTADO_PEDIDO_LABEL[s]}
                  </option>
                ))}
              </SelectNative>
            </AdminToolbar>
          )
        }
      />

      {!error && (conFaltante.length > 0 || soloFaltantes) && (
        <Alert
          variant="warning"
          className="mt-6"
          title={
            conFaltante.length === 0
              ? "Ningun pedido debe unidades por falta de stock"
              : conFaltante.length === 1
                ? "1 pedido pagado debe unidades que no habia en stock"
                : `${conFaltante.length} pedidos pagados deben unidades que no habia en stock`
          }
        >
          <p>Necesitan que alguien decida: despacharlas cuando llegue el stock o cerrar el faltante.</p>
          <button
            type="button"
            className="mt-1 font-medium underline"
            onClick={() => setSoloFaltantes((v) => !v)}
          >
            {soloFaltantes ? "Ver todos los pedidos" : "Ver solo esos pedidos"}
          </button>
        </Alert>
      )}

      {!error && (sinVincular.length > 0 || soloSinVincular) && (
        <Alert
          variant="warning"
          className="mt-6"
          title={
            sinVincular.length === 0
              ? "Ninguna compra mayorista esta pendiente de vincular"
              : sinVincular.length === 1
                ? "1 compra mayorista esta pendiente de vincular a un cliente"
                : `${sinVincular.length} compras mayoristas estan pendientes de vincular a un cliente`
          }
        >
          <p>
            Llegaron sin un cliente verificado (la tienda, un sitio, Instagram o Messenger). Al vincularlas, el cliente
            de una que ya este pagada queda clasificado como mayorista.
          </p>
          <button type="button" className="mt-1 font-medium underline" onClick={() => setSoloSinVincular((v) => !v)}>
            {soloSinVincular ? "Ver todos los pedidos" : "Ver solo esos pedidos"}
          </button>
        </Alert>
      )}

      {error ? (
        <p role="alert" className="mt-6 rounded-xl border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {error}
        </p>
      ) : sinPedidos ? (
        <AdminEmptyState
          icon={ShoppingCart}
          title="Aun no hay pedidos"
          description="Cuando un cliente compre en tu tienda, pague en linea, pida por WhatsApp o le confirme un pedido a tu agente en el chat, el pedido aparece aqui con su numero."
          action={
            tiendaUrl ? (
              <a
                href={tiendaUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-10 items-center rounded-full bg-primary-solid px-4 text-sm font-medium text-primary-foreground"
              >
                Ver tienda publica
              </a>
            ) : undefined
          }
        />
      ) : visibles.length === 0 ? (
        <p className="mt-6 text-sm text-muted-foreground">Ningun pedido coincide con el filtro.</p>
      ) : (
        <div className="mt-6 overflow-hidden rounded-xl border border-border bg-background">
          <Table>
            <TableHead>
              <tr>
                <TableHeaderCell>Pedido</TableHeaderCell>
                <TableHeaderCell>Cliente</TableHeaderCell>
                <TableHeaderCell className="text-right">Total</TableHeaderCell>
                <TableHeaderCell>Pago</TableHeaderCell>
                <TableHeaderCell>Estado</TableHeaderCell>
                <TableHeaderCell>Fecha</TableHeaderCell>
              </tr>
            </TableHead>
            <TableBody>
              {visibles.map((p) => (
                <TableRow key={p.id} className="cursor-pointer" onClick={() => setAbiertoId(p.id)}>
                  <TableCell>
                    <button
                      type="button"
                      className="font-medium hover:underline"
                      onClick={(e) => {
                        e.stopPropagation();
                        setAbiertoId(p.id);
                      }}
                    >
                      {p.numeroLegible}
                    </button>
                    <p className="text-xs text-muted-foreground">
                      {unidadesDe(p)} {unidadesDe(p) === 1 ? "producto" : "productos"}
                      {p.conversationId ? " · desde el chat" : ` · ${origenDelPedido(p).toLowerCase()}`}
                    </p>
                    {unidadesFaltantes(p) > 0 && (
                      <p className="mt-1">
                        <StatusBadge tone="low" label={`Faltan ${unidadesFaltantes(p)} sin stock`} />
                      </p>
                    )}
                    {p.salesMode === "MAYORISTA" && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        Mayorista{p.customerLinkPending ? " · pendiente de vincular" : ""}
                      </p>
                    )}
                  </TableCell>
                  <TableCell>
                    <p className="truncate">{p.customer.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{p.customer.phone}</p>
                    {p.commercialCustomer && (
                      <p className="truncate text-xs text-muted-foreground">
                        Registrado: {p.commercialCustomer.name ?? "cliente del registro"}
                      </p>
                    )}
                  </TableCell>
                  <TableCell className="text-right font-medium tabular-nums">
                    {formatCop(p.totalCents)}
                    {envioPorConfirmar(p) && (
                      <p className="text-xs font-normal text-muted-foreground">+ envio por confirmar</p>
                    )}
                  </TableCell>
                  <TableCell>
                    <MetodoBadge pedido={p} />
                  </TableCell>
                  <TableCell>
                    <StatusBadge tone={ESTADO_PEDIDO_TONO[p.status]} label={ESTADO_PEDIDO_LABEL[p.status]} />
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">
                    {emailDateTime(p.createdAt)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {creando && (
        <CrearPedidoDialog businessId={businessId} onCerrar={() => setCreando(false)} onCreado={creado} />
      )}

      {abierto && (
        <PedidoDetalle
          businessId={businessId}
          pedido={abierto}
          cambiando={cambiando}
          onCambiar={(status) => cambiar(abierto, status)}
          onFijarEnvio={(cents) => fijarEnvio(abierto, cents)}
          onRegularizar={(productId, accion, nota) => regularizar(abierto, productId, accion, nota)}
          onVinculado={(vinculado) => setLista((prev) => prev.map((p) => (p.id === vinculado.id ? vinculado : p)))}
          onPagado={() => refrescar(abierto)}
          onClose={() => setAbiertoId(null)}
          puede={puede}
        />
      )}
      {alFinal}
    </AdminScroll>
  );
}
