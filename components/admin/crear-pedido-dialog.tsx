"use client";

import { useId, useRef, useState } from "react";
import { Minus, Plus, Trash2 } from "lucide-react";

import {
  buscarClientesParaVincularAction,
  catalogoParaPedidoAction,
  cotizarPedidoDelPanelAction,
  crearPedidoDelPanelAction,
} from "@/lib/actions/pedidos";
import { telefonoLegible } from "@/lib/admin/clientes";
import {
  agregar,
  condicionAplicada,
  conCantidad,
  itemsDe,
  llaveNueva,
  variante,
  type LineaDelPedido,
  type PanelCatalogItem,
  type PanelQuote,
} from "@/lib/admin/pedido-del-panel";
import { formatCop } from "@/lib/format";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SearchInput } from "@/components/ui/search-input";
import type { Customer, Order } from "@/types";

type Paso = "armar" | "confirmar" | "creado";

/**
 * Tienda > Pedidos > Crear pedido (Fase 3A): un cliente del registro, sus
 * productos, la cotizacion del servidor y una confirmacion explicita.
 *
 * Nada de precios se calcula aqui: el subtotal, la condicion comercial, el
 * tramo, el descuento y el total salen de la cotizacion del backend, y
 * cualquier cambio (cliente, productos, cantidades, envio) la descarta hasta
 * volver a cotizar. La llave de idempotencia es una por intento: la misma
 * mientras se reintenta un resultado incierto, otra al cambiar el carrito o
 * despues de crear el pedido.
 */
export function CrearPedidoDialog({
  businessId,
  onCerrar,
  onCreado,
}: {
  businessId: string;
  onCerrar: () => void;
  /** El pedido recien creado, para ponerlo en la lista; con abrir, para ver su detalle. */
  onCreado: (pedido: Order, abrir: boolean) => void;
}) {
  const id = useId();
  const [paso, setPaso] = useState<Paso>("armar");
  const [cliente, setCliente] = useState<Customer | null>(null);
  const [textoCliente, setTextoCliente] = useState("");
  const [clientes, setClientes] = useState<Customer[]>([]);
  const [lineas, setLineas] = useState<LineaDelPedido[]>([]);
  const [textoProducto, setTextoProducto] = useState("");
  const [productos, setProductos] = useState<PanelCatalogItem[]>([]);
  const [conEnvio, setConEnvio] = useState(false);
  const [destino, setDestino] = useState("");
  const [direccion, setDireccion] = useState("");
  const [notas, setNotas] = useState("");
  const [cotizacion, setCotizacion] = useState<PanelQuote | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [trabajando, setTrabajando] = useState<"clientes" | "productos" | "cotizando" | "creando" | null>(null);
  const [creado, setCreado] = useState<Order | null>(null);
  const llave = useRef(llaveNueva());

  /** Cualquier cambio de lo que decide el precio o el pedido: la cotizacion ya no vale y es otro intento. */
  function cambio() {
    setCotizacion(null);
    setPaso("armar");
    llave.current = llaveNueva();
  }

  async function buscarClientes(texto: string) {
    setTextoCliente(texto);
    if (texto.trim().length < 2) {
      setClientes([]);
      return;
    }
    setTrabajando("clientes");
    const r = await buscarClientesParaVincularAction(businessId, texto);
    setTrabajando(null);
    if (r.ok) setClientes(r.clientes);
    else setAviso(r.message);
  }

  async function buscarProductos(texto: string) {
    setTextoProducto(texto);
    setTrabajando("productos");
    const r = await catalogoParaPedidoAction(businessId, texto);
    setTrabajando(null);
    if (r.ok) setProductos(r.pagina.items);
    else setAviso(r.message);
  }

  async function cotizar() {
    if (!cliente) {
      setAviso("Elige el cliente del pedido.");
      return;
    }
    if (lineas.length === 0) {
      setAviso("Agrega al menos un producto.");
      return;
    }
    if (conEnvio && !destino.trim()) {
      setAviso("Escribe a donde se envia, o quita el envio.");
      return;
    }
    setAviso(null);
    setTrabajando("cotizando");
    const r = await cotizarPedidoDelPanelAction(businessId, cliente.id, itemsDe(lineas));
    setTrabajando(null);
    if (!r.ok) {
      setAviso(r.message);
      return;
    }
    setCotizacion(r.cotizacion);
  }

  async function crear() {
    if (!cliente || !cotizacion?.quoteToken || trabajando === "creando") return;
    setTrabajando("creando");
    const r = await crearPedidoDelPanelAction(businessId, {
      customerId: cliente.id,
      items: itemsDe(lineas),
      quoteToken: cotizacion.quoteToken,
      idempotencyKey: llave.current,
      shippingDestination: conEnvio ? destino.trim() : null,
      address: direccion.trim() || null,
      notes: notas.trim() || null,
    });
    setTrabajando(null);
    if (r.ok) {
      setAviso(null);
      setCreado(r.pedido);
      setPaso("creado");
      llave.current = llaveNueva();
      onCreado(r.pedido, false);
      return;
    }
    if (r.codigo === "TOTAL_CAMBIO") {
      // Nada se creo: se ensena lo de ahora y se pide confirmar otra vez.
      setCotizacion(r.cotizacion);
      setPaso("armar");
      setAviso(`${r.message} Revisa los valores de ahora y vuelve a confirmar.`);
      return;
    }
    if (r.codigo === "incierto") {
      // Puede que se haya creado: se reintenta con la MISMA llave y el backend devuelve el mismo pedido.
      setAviso(r.message);
      return;
    }
    if (r.codigo === "IDEMPOTENCY_KEY_REUSED") {
      llave.current = llaveNueva();
      setAviso("Este intento ya habia creado un pedido con otros datos. Revisa el listado antes de crear otro.");
      return;
    }
    if (r.codigo === "COTIZACION_INVALIDA") cambio();
    setAviso(r.message);
  }

  const total = cotizacion ? formatCop(cotizacion.totalCents) : null;

  return (
    <Dialog
      title="Crear pedido"
      description="Para un cliente registrado en Tienda > Clientes. El precio lo calcula el servidor con las condiciones de ese cliente."
      size="xl"
      onClose={onCerrar}
      footer={
        paso === "creado" ? (
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={onCerrar}>
              Cerrar
            </Button>
            {creado && <Button onClick={() => onCreado(creado, true)}>Ver el pedido</Button>}
          </div>
        ) : paso === "confirmar" ? (
          <div className="flex justify-end gap-2">
            <Button variant="ghost" disabled={trabajando === "creando"} onClick={() => setPaso("armar")}>
              Volver
            </Button>
            <Button loading={trabajando === "creando"} onClick={() => void crear()}>
              Crear pedido
            </Button>
          </div>
        ) : (
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={onCerrar}>
              Cancelar
            </Button>
            <Button variant="outline" loading={trabajando === "cotizando"} onClick={() => void cotizar()}>
              {cotizacion ? "Volver a cotizar" : "Cotizar"}
            </Button>
            <Button disabled={!cotizacion?.orderable || !cotizacion.quoteToken} onClick={() => setPaso("confirmar")}>
              Revisar y confirmar
            </Button>
          </div>
        )
      }
    >
      <div className="space-y-6">
        {aviso && <Alert variant={paso === "creado" ? "info" : "error"}>{aviso}</Alert>}

        {paso === "creado" && creado ? (
          <section aria-label="Pedido creado" className="space-y-2">
            <p className="text-lg font-semibold">Pedido {creado.numeroLegible} creado</p>
            <p className="text-sm text-muted-foreground">
              Para {creado.commercialCustomer?.name ?? creado.customer.name}, por {formatCop(creado.totalCents)}
              {creado.shippingDestination && creado.shippingCents == null ? " mas el envio por confirmar" : ""}.
            </p>
            <p className="text-sm">
              Quedo <strong>pendiente de pago</strong>. Cuando el cliente pague, marcalo pagado desde el pedido.
            </p>
          </section>
        ) : paso === "confirmar" && cotizacion && cliente ? (
          <section aria-label="Revisar y confirmar" className="space-y-3">
            <p className="text-sm">
              Vas a crear un pedido para <strong>{cliente.name}</strong>
              {cotizacion.customerType ? ` (${cotizacion.customerType})` : ""} por <strong>{total}</strong>
              {conEnvio ? `, con envio a ${destino.trim()} por confirmar` : ", sin envio"}.
            </p>
            <p className="text-sm text-muted-foreground">{condicionAplicada(cotizacion)}</p>
            <p className="text-sm text-muted-foreground">
              Queda pendiente de pago. El pago lo confirma tu equipo despues, desde el pedido: crearlo no lo marca
              pagado ni descuenta inventario.
            </p>
            <ResumenDeCotizacion cotizacion={cotizacion} conEnvio={conEnvio} />
          </section>
        ) : (
          <>
            <section aria-label="Cliente" className="space-y-2">
              <h3 className="text-sm font-semibold">1. Cliente</h3>
              {cliente ? (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border p-3">
                  <div>
                    <p className="font-medium">{cliente.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {telefonoLegible(cliente.phone) || "Sin telefono"}
                      {" · "}
                      {cliente.type ? `Tipo: ${cliente.type.name}` : "Sin tipo"}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setCliente(null);
                      cambio();
                    }}
                  >
                    Cambiar cliente
                  </Button>
                </div>
              ) : (
                <>
                  <SearchInput
                    aria-label="Buscar cliente"
                    placeholder="Nombre, telefono, correo o documento"
                    value={textoCliente}
                    onChange={(e) => void buscarClientes(e.target.value)}
                  />
                  {clientes.length > 0 && (
                    <ul className="divide-y divide-border rounded-xl border border-border" aria-label="Clientes encontrados">
                      {clientes.map((c) => (
                        <li key={c.id} className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
                          <span>
                            {c.name}
                            <span className="block text-xs text-muted-foreground">
                              {telefonoLegible(c.phone) || "Sin telefono"} · {c.type ? c.type.name : "Sin tipo"}
                            </span>
                          </span>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setCliente(c);
                              setClientes([]);
                              cambio();
                            }}
                          >
                            Elegir
                          </Button>
                        </li>
                      ))}
                    </ul>
                  )}
                  <p className="text-xs text-muted-foreground">
                    Si no esta, registralo primero en Tienda &gt; Clientes. Desde aqui no se crean clientes.
                  </p>
                </>
              )}
            </section>

            {cliente && (
              <section aria-label="Productos" className="space-y-2">
                <h3 className="text-sm font-semibold">2. Productos</h3>
                <SearchInput
                  aria-label="Buscar productos"
                  placeholder="Nombre o SKU"
                  value={textoProducto}
                  onChange={(e) => void buscarProductos(e.target.value)}
                />
                {productos.length > 0 && (
                  <ul className="divide-y divide-border rounded-xl border border-border" aria-label="Productos encontrados">
                    {productos.map((p) => (
                      <li key={p.id} className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
                        <span className="min-w-0">
                          {p.title}
                          <span className="block text-xs text-muted-foreground">
                            {[p.sku, variante(p), `${formatCop(p.priceCents)} (referencia)`,
                              p.stock == null ? null : `${p.stock} en stock`].filter(Boolean).join(" · ")}
                          </span>
                        </span>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={!p.orderable}
                          aria-label={`Agregar ${p.title}`}
                          onClick={() => {
                            setLineas((ls) => agregar(ls, p));
                            cambio();
                          }}
                        >
                          {p.orderable ? "Agregar" : "No disponible"}
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
                {lineas.length > 0 && (
                  <ul className="divide-y divide-border rounded-xl border border-border" aria-label="Lineas del pedido">
                    {lineas.map((l) => (
                      <li key={l.productId} className="flex flex-wrap items-center gap-2 px-3 py-2 text-sm">
                        <span className="min-w-0 flex-1">
                          {l.title}
                          <span className="block text-xs text-muted-foreground">{l.sku}</span>
                        </span>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Quitar una unidad de ${l.title}`}
                          disabled={l.quantity <= 1}
                          onClick={() => {
                            setLineas((ls) => conCantidad(ls, l.productId, String(l.quantity - 1)));
                            cambio();
                          }}
                        >
                          <Minus aria-hidden />
                        </Button>
                        <Input
                          aria-label={`Cantidad de ${l.title}`}
                          inputMode="numeric"
                          className="w-20 text-right"
                          value={String(l.quantity)}
                          onChange={(e) => {
                            setLineas((ls) => conCantidad(ls, l.productId, e.target.value));
                            cambio();
                          }}
                        />
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Sumar una unidad de ${l.title}`}
                          disabled={l.quantity >= 999}
                          onClick={() => {
                            setLineas((ls) => conCantidad(ls, l.productId, String(l.quantity + 1)));
                            cambio();
                          }}
                        >
                          <Plus aria-hidden />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Quitar ${l.title}`}
                          onClick={() => {
                            setLineas((ls) => ls.filter((x) => x.productId !== l.productId));
                            cambio();
                          }}
                        >
                          <Trash2 aria-hidden />
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}

            {cliente && (
              <section aria-label="Entrega" className="space-y-3">
                <h3 className="text-sm font-semibold">3. Entrega</h3>
                <label className="flex items-center gap-2 text-sm">
                  <Checkbox
                    checked={conEnvio}
                    onChange={(e) => {
                      setConEnvio(e.target.checked);
                      cambio();
                    }}
                  />
                  Se envia
                </label>
                {conEnvio && (
                  <Field
                    label="A donde se envia"
                    htmlFor={`${id}-destino`}
                    hint="El valor del envio queda por confirmar: lo fija tu equipo despues, desde el pedido."
                  >
                    <Input
                      value={destino}
                      maxLength={210}
                      placeholder="Municipio, departamento"
                      onChange={(e) => {
                        setDestino(e.target.value);
                        cambio();
                      }}
                    />
                  </Field>
                )}
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Direccion de entrega (opcional)" htmlFor={`${id}-direccion`} hint="Sin escribirla, la de su ficha.">
                    <Input value={direccion} maxLength={300} onChange={(e) => setDireccion(e.target.value)} />
                  </Field>
                  <Field label="Notas para el equipo (opcional)" htmlFor={`${id}-notas`}>
                    <Input value={notas} maxLength={500} onChange={(e) => setNotas(e.target.value)} />
                  </Field>
                </div>
              </section>
            )}

            {cotizacion && (
              <section aria-label="Cotizacion" className="space-y-2">
                <h3 className="text-sm font-semibold">4. Cotizacion del servidor</h3>
                <p className="text-sm text-muted-foreground">{condicionAplicada(cotizacion)}</p>
                <ResumenDeCotizacion cotizacion={cotizacion} conEnvio={conEnvio} />
              </section>
            )}
          </>
        )}
      </div>
    </Dialog>
  );
}

/** Lo que calculo el servidor, tal cual: lineas, condicion, minimo, tramo, descuento y total. */
function ResumenDeCotizacion({ cotizacion: q, conEnvio }: { cotizacion: PanelQuote; conEnvio: boolean }) {
  return (
    <div className="space-y-3">
      {!q.orderable && q.issues.length > 0 && (
        <Alert variant="error" title="No se puede crear asi">
          <ul className="list-disc pl-4">
            {q.issues.map((i) => (
              <li key={`${i.code}-${i.message}`}>{i.message}</li>
            ))}
          </ul>
        </Alert>
      )}
      <table className="w-full text-sm" aria-label="Lineas cotizadas">
        <tbody>
          {q.lines.map((l) => (
            <tr key={l.productId} className="border-b border-border">
              <td className="py-1.5">
                {l.title ?? "Producto no disponible"} x {l.quantity}
                {l.promotionName && <span className="block text-xs text-muted-foreground">Promocion: {l.promotionName}</span>}
                {l.issue && <span className="block text-xs text-destructive">{l.issue}</span>}
              </td>
              <td className="py-1.5 text-right tabular-nums">{l.lineCents == null ? "-" : formatCop(l.lineCents)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm" aria-label="Totales cotizados">
        <dt className="text-muted-foreground">Subtotal</dt>
        <dd className="text-right tabular-nums">{formatCop(q.subtotalCents)}</dd>
        {q.salesMode && (
          <>
            <dt className="text-muted-foreground">Modalidad</dt>
            <dd className="text-right">
              {q.salesMode === "MAYORISTA" ? "Compra mayorista" : "Venta al detal"}
            </dd>
          </>
        )}
        {q.salesMode === "DETAL" && (q.wholesaleMissingCents ?? 0) > 0 && (
          <>
            <dt className="text-muted-foreground">Le falta para ser mayorista</dt>
            <dd className="text-right tabular-nums">{formatCop(q.wholesaleMissingCents ?? 0)}</dd>
          </>
        )}
        {q.condition && q.salesMode !== "DETAL" && (
          <>
            <dt className="text-muted-foreground">Cuenta para la condicion</dt>
            <dd className="text-right tabular-nums">{formatCop(q.eligibleSubtotalCents)}</dd>
            <dt className="text-muted-foreground">Compra minima</dt>
            <dd className="text-right tabular-nums">{q.minimumCents ? formatCop(q.minimumCents) : "Sin minimo"}</dd>
          </>
        )}
        {q.missingCents > 0 && !q.salesMode && (
          <>
            <dt className="text-muted-foreground">Le falta</dt>
            <dd className="text-right tabular-nums text-destructive">{formatCop(q.missingCents)}</dd>
          </>
        )}
        {q.tier && q.salesMode !== "DETAL" && (
          <>
            <dt className="text-muted-foreground">
              Descuento {q.tier.name} ({q.tier.discountLabel})
            </dt>
            <dd className="text-right tabular-nums">- {formatCop(q.cartDiscountCents)}</dd>
          </>
        )}
        <dt className="font-medium">{conEnvio ? "Total sin envio (por confirmar)" : "Total"}</dt>
        <dd className="text-right font-medium tabular-nums">{formatCop(q.totalCents)}</dd>
      </dl>
      {q.salesMode === "MAYORISTA" && (
        <p className="text-xs text-muted-foreground">
          Compra mayorista: se paga solo por QR o llave, con comprobante que valida el equipo. Al confirmarse el pago,
          el cliente queda clasificado como mayorista.
        </p>
      )}
    </div>
  );
}
