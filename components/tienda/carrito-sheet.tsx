"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { ArrowLeft, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";

import { Drawer } from "@/components/ui/drawer";
import { useCarrito } from "@/components/tienda/carrito-context";
import { formatCop } from "@/lib/format";
import { itemsPagables, lineasDePedido } from "@/lib/tienda/carrito";
import {
  cotizarCarrito,
  esCompraMayorista,
  nuevaLlave,
  pedirCotizado,
  porcentajeLegible,
  problemasDe,
  sePuedePagarCon,
  type Cotizacion,
} from "@/lib/tienda/cotizacion";
import type { StorefrontPayment } from "@/types";

const NOMBRE_PASARELA: Record<StorefrontPayment, string> = { WOMPI: "Wompi", BOLD: "Bold" };

const FORM_PAGO = "form-pago-en-linea";

function Campo({
  id,
  label,
  children,
}: {
  id: string;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="text-xs font-medium">
        {label}
      </label>
      {children}
    </div>
  );
}

const CLASE_INPUT =
  "w-full rounded-lg border bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--acento)]";

export function CarritoSheet({ contained = false }: { contained?: boolean }) {
  const { items, total, cantidad, abierto, cerrar, cambiarCantidad, quitar, vaciar, tienda } = useCarrito();
  const [modo, setModo] = useState<"carrito" | "datos">("carrito");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Lo que cobra el pedido lo dice la cotizacion del servidor, no la suma del
  // carrito: con ella se crea el pedido y la llave hace que un reintento
  // devuelva el mismo, sin cobrar dos veces (spec de promociones, F4).
  const [cotizacion, setCotizacion] = useState<Cotizacion | null>(null);
  const [llave, setLlave] = useState<string | null>(null);
  const [cotizando, setCotizando] = useState(false);

  const pasarelas = tienda.payments ?? [];
  const hayPasarela = pasarelas.length > 0;
  const pagable = itemsPagables(items);

  // Programa mayorista abierto: la modalidad de la compra la decide el servidor
  // por el valor del carrito. El carrito se cotiza cada vez que cambia y ensena
  // esos numeros; aqui no se calcula minimo, tramo ni descuento.
  const porImporte = tienda.wholesaleByAmount === true;
  const claveDelCarrito = lineasDePedido(items)
    .map((l) => `${l.productId}:${l.quantity}`)
    .join("|");
  const [vista, setVista] = useState<{ clave: string; cotizacion: Cotizacion } | null>(null);
  useEffect(() => {
    if (!porImporte || !abierto || modo !== "carrito" || !pagable || items.length === 0) return;
    let vigente = true;
    const espera = setTimeout(async () => {
      const r = await cotizarCarrito(tienda.slug, items);
      if (vigente) setVista(r.ok ? { clave: claveDelCarrito, cotizacion: r.cotizacion } : null);
    }, 350);
    return () => {
      vigente = false;
      clearTimeout(espera);
    };
    // items entra por su clave: mismas lineas y cantidades, misma cotizacion.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [porImporte, abierto, modo, pagable, claveDelCarrito, tienda.slug]);

  /** La cotizacion del carrito tal como esta ahora; null mientras llega o si no aplica. */
  const comercialDelCarrito = porImporte && vista?.clave === claveDelCarrito ? vista.cotizacion : null;
  const calculandoCarrito = porImporte && pagable && items.length > 0 && !comercialDelCarrito;
  const carritoMayorista = esCompraMayorista(comercialDelCarrito);
  const condiciones = comercialDelCarrito?.commercial ?? null;

  const mensajeWhatsapp = items
    .map((i) => `• ${i.titulo} x${i.cantidad} — ${formatCop(i.precioCents * i.cantidad)}`)
    .join("\n");

  const lineaMayorista = (c: Cotizacion) => {
    const k = c.commercial;
    if (!k || k.salesMode !== "MAYORISTA") return "";
    return k.wholesaleDiscountCents > 0
      ? `\nDescuento mayorista${k.tier ? ` ${k.tier}` : ""}: -${formatCop(k.wholesaleDiscountCents)}`
      : "\nCompra mayorista";
  };

  const hrefWhatsapp = tienda.whatsapp
    ? `https://wa.me/${tienda.whatsapp}?text=${encodeURIComponent(
        `Hola ${tienda.name}, quiero pedir:\n\n${mensajeWhatsapp}${
          comercialDelCarrito ? lineaMayorista(comercialDelCarrito) : ""
        }\n\nTotal: ${formatCop(comercialDelCarrito ? comercialDelCarrito.totalCents : total)}`,
      )}`
    : null;

  function volver() {
    setModo("carrito");
    setError(null);
    setCotizacion(null);
    setLlave(null);
  }

  function cerrarTodo() {
    volver();
    cerrar();
  }

  /** La cotizacion de ahora y una llave nueva: otro precio es otro intento de pago. */
  async function cotizar() {
    setCotizando(true);
    try {
      const r = await cotizarCarrito(tienda.slug, items);
      if (!r.ok) {
        setCotizacion(null);
        setError(r.mensaje);
        return;
      }
      setCotizacion(r.cotizacion);
      setLlave(nuevaLlave());
    } finally {
      setCotizando(false);
    }
  }

  function irAPagar() {
    setError(null);
    setModo("datos");
    void cotizar();
  }

  async function pagar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (enviando || cotizando || !cotizacion || !llave) return;
    const datos = new FormData(e.currentTarget);
    const texto = (k: string) => String(datos.get(k) ?? "").trim();
    const metodo = (texto("paymentMethod") || pasarelas[0]) as StorefrontPayment;

    setError(null);
    setEnviando(true);
    try {
      const r = await pedirCotizado(
        tienda.slug,
        {
          items: lineasDePedido(items),
          customer: {
            name: texto("name"),
            phone: texto("phone"),
            email: texto("email") || undefined,
            address: texto("address") || undefined,
          },
          paymentMethod: metodo,
        },
        cotizacion,
        llave,
      );
      if (r.tipo === "cambio") {
        setCotizacion(r.cotizacion);
        setLlave(nuevaLlave());
        setError(r.mensaje);
        return;
      }
      if (r.tipo === "error") {
        setError(r.mensaje);
        if (r.recotizar) await cotizar();
        return;
      }
      if (!r.pedido.checkoutUrl) {
        setError("No se pudo iniciar el pago. Intenta de nuevo o pide por WhatsApp.");
        return;
      }
      window.location.href = r.pedido.checkoutUrl;
    } finally {
      setEnviando(false);
    }
  }

  const problemas = cotizacion ? problemasDe(cotizacion) : [];
  // Una compra mayorista no se paga por pasarela: el servidor la rechaza y aqui
  // no se ofrece. Se paga por QR o llave, con comprobante, por WhatsApp.
  const pagoMayorista = esCompraMayorista(cotizacion);
  const sePuedePagar =
    !!cotizacion &&
    cotizacion.orderable &&
    !cotizando &&
    pasarelas.some((p) => sePuedePagarCon(cotizacion, p));

  const NOTA_MAYORISTA = "Compra mayorista: se paga por QR o llave, con comprobante. Te los enviamos por WhatsApp.";

  const filasMayoristas = (c: Cotizacion) => {
    const k = c.commercial;
    if (!k) return null;
    return (
      <>
        {k.salesMode === "MAYORISTA" && (
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>
              {k.wholesaleDiscountCents > 0
                ? `Descuento mayorista${k.tier ? ` ${k.tier}` : ""}${
                    k.tierDiscountBps ? ` (${porcentajeLegible(k.tierDiscountBps)})` : ""
                  }`
                : `Compra mayorista${k.tier ? `, tramo ${k.tier}` : ""}`}
            </span>
            {k.wholesaleDiscountCents > 0 && (
              <span className="tabular-nums">-{formatCop(k.wholesaleDiscountCents)}</span>
            )}
          </div>
        )}
        {k.salesMode === "DETAL" && k.missingForWholesaleCents > 0 && (
          <p className="text-xs text-muted-foreground">
            Te faltan {formatCop(k.missingForWholesaleCents)} para precios mayoristas. Puedes comprar asi.
          </p>
        )}
        {k.salesMode === "MAYORISTA" && k.nextTier && (
          <p className="text-xs text-muted-foreground">
            Te faltan {formatCop(k.nextTier.missingCents)} para el tramo {k.nextTier.name} (
            {porcentajeLegible(k.nextTier.discountBps)}).
          </p>
        )}
      </>
    );
  };

  const pieCarrito = (
    <div className="flex flex-col gap-3">
      {comercialDelCarrito && filasMayoristas(comercialDelCarrito)}
      <div className="flex items-center justify-between text-sm font-medium">
        <span>Total</span>
        <span className="tabular-nums">
          {calculandoCarrito
            ? "Calculando..."
            : formatCop(comercialDelCarrito ? comercialDelCarrito.totalCents : total)}
        </span>
      </div>
      {carritoMayorista && <p className="text-xs text-muted-foreground">{NOTA_MAYORISTA}</p>}
      {carritoMayorista && !hrefWhatsapp && (
        <p role="alert" className="text-center text-xs text-destructive">
          Esta compra se coordina por WhatsApp y la tienda aun no lo tiene conectado.
        </p>
      )}
      {hayPasarela && pagable && !carritoMayorista && !calculandoCarrito && (
        <button
          type="button"
          onClick={irAPagar}
          className="inline-flex w-full items-center justify-center rounded-lg px-4 py-3 text-sm font-medium text-white transition-opacity hover:opacity-90"
          style={{ backgroundColor: "var(--acento)" }}
        >
          Pagar en linea
        </button>
      )}
      {hayPasarela && !pagable && (
        <p className="text-center text-xs text-muted-foreground">
          Para pagar en linea, vuelve a agregar los productos al carrito.
        </p>
      )}
      {hrefWhatsapp ? (
        <a
          href={hrefWhatsapp}
          target="_blank"
          rel="noreferrer"
          className={
            hayPasarela && pagable && !carritoMayorista
              ? "inline-flex w-full items-center justify-center rounded-lg border px-4 py-3 text-sm font-medium transition-colors hover:opacity-90"
              : "inline-flex w-full items-center justify-center rounded-lg px-4 py-3 text-sm font-medium text-white transition-opacity hover:opacity-90"
          }
          style={
            hayPasarela && pagable && !carritoMayorista
              ? { borderColor: "var(--linea)", color: "var(--tinta)" }
              : { backgroundColor: "var(--acento)" }
          }
        >
          Pedir por WhatsApp
        </a>
      ) : (
        !hayPasarela && (
          <p className="text-center text-xs text-muted-foreground">
            Conecta WhatsApp en Ajustes para enviar el pedido.
          </p>
        )
      )}
      <button
        type="button"
        onClick={vaciar}
        className="text-center text-xs text-muted-foreground hover:text-destructive"
      >
        Vaciar carrito
      </button>
    </div>
  );

  const pieDatos = (
    <div className="flex flex-col gap-3">
      {cotizacion && cotizacion.discountCents > 0 && (
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>Descuento por promociones</span>
          <span className="tabular-nums">-{formatCop(cotizacion.discountCents)}</span>
        </div>
      )}
      {cotizacion && !cotizando && filasMayoristas(cotizacion)}
      <div className="flex items-center justify-between text-sm font-medium">
        <span>Total a pagar</span>
        <span className="tabular-nums">
          {cotizando || !cotizacion ? "Calculando..." : formatCop(cotizacion.totalCents)}
        </span>
      </div>
      {problemas.map((p) => (
        <p key={p} role="alert" className="text-xs text-destructive">
          {p}
        </p>
      ))}
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
      {pagoMayorista && !cotizando && (
        <>
          <p role="status" className="text-xs text-muted-foreground">
            {NOTA_MAYORISTA}
          </p>
          {tienda.whatsapp && cotizacion && (
            <a
              href={`https://wa.me/${tienda.whatsapp}?text=${encodeURIComponent(
                `Hola ${tienda.name}, quiero pedir:\n\n${mensajeWhatsapp}${lineaMayorista(cotizacion)}\n\nTotal: ${formatCop(cotizacion.totalCents)}`,
              )}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex w-full items-center justify-center rounded-lg px-4 py-3 text-sm font-medium text-white transition-opacity hover:opacity-90"
              style={{ backgroundColor: "var(--acento)" }}
            >
              Pedir por WhatsApp
            </a>
          )}
        </>
      )}
      <button
        type="submit"
        form={FORM_PAGO}
        hidden={pagoMayorista && !cotizando}
        disabled={enviando || !sePuedePagar}
        className="inline-flex w-full items-center justify-center rounded-lg px-4 py-3 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60"
        style={{ backgroundColor: "var(--acento)" }}
      >
        {enviando ? "Abriendo el pago..." : cotizando ? "Calculando el total..." : "Ir a pagar"}
      </button>
      <p className="text-center text-[11px] text-muted-foreground">
        Te llevamos a la pasarela a terminar el pago. Al volver veras tu numero de pedido.
      </p>
    </div>
  );

  return (
    <Drawer
      open={abierto}
      onClose={cerrarTodo}
      title={modo === "datos" ? "Tus datos" : `Tu carrito (${cantidad})`}
      contained={contained}
      footer={items.length > 0 ? (modo === "datos" ? pieDatos : pieCarrito) : undefined}
    >
      {items.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-12 text-center">
          <ShoppingBag className="size-10 text-muted-foreground" aria-hidden />
          <p className="text-sm text-muted-foreground">Tu carrito esta vacio.</p>
          <p className="text-xs text-muted-foreground">Agrega productos desde el catalogo.</p>
        </div>
      ) : modo === "datos" ? (
        <form id={FORM_PAGO} onSubmit={pagar} className="flex flex-col gap-4">
          <button
            type="button"
            onClick={volver}
            className="inline-flex items-center gap-1 self-start text-xs text-muted-foreground hover:underline"
          >
            <ArrowLeft className="size-3" aria-hidden />
            Volver al carrito
          </button>

          <Campo id="pago-name" label="Nombre">
            <input
              id="pago-name"
              name="name"
              required
              autoComplete="name"
              className={CLASE_INPUT}
              style={{ borderColor: "var(--linea)" }}
            />
          </Campo>
          <Campo id="pago-phone" label="Telefono">
            <input
              id="pago-phone"
              name="phone"
              type="tel"
              required
              autoComplete="tel"
              inputMode="tel"
              className={CLASE_INPUT}
              style={{ borderColor: "var(--linea)" }}
            />
          </Campo>
          <Campo id="pago-email" label="Correo (opcional)">
            <input
              id="pago-email"
              name="email"
              type="email"
              autoComplete="email"
              className={CLASE_INPUT}
              style={{ borderColor: "var(--linea)" }}
            />
          </Campo>
          <Campo id="pago-address" label="Direccion de entrega">
            <input
              id="pago-address"
              name="address"
              required
              autoComplete="street-address"
              className={CLASE_INPUT}
              style={{ borderColor: "var(--linea)" }}
            />
          </Campo>

          {pasarelas.length > 1 ? (
            <Campo id="pago-metodo" label="Pagar con">
              <select
                id="pago-metodo"
                name="paymentMethod"
                defaultValue={pasarelas[0]}
                className={CLASE_INPUT}
                style={{ borderColor: "var(--linea)" }}
              >
                {pasarelas.map((p) => (
                  <option key={p} value={p}>
                    {NOMBRE_PASARELA[p]}
                  </option>
                ))}
              </select>
            </Campo>
          ) : (
            <input type="hidden" name="paymentMethod" value={pasarelas[0] ?? ""} />
          )}

          {/* Las lineas como las cotizo el servidor: su precio y, si aplica, su promocion. */}
          <ul className="mt-2 divide-y text-sm" style={{ borderColor: "var(--linea)" }}>
            {(cotizacion?.lines ?? []).map((l, i) => (
              <li key={`${l.productId}-${i}`} className="flex justify-between gap-3 py-2">
                <span className="min-w-0">
                  <span className="block truncate">
                    {l.title ?? "Producto"} <span className="text-muted-foreground">x{l.quantity}</span>
                  </span>
                  {l.promotion?.applied && (
                    <span className="block truncate text-xs text-muted-foreground">{l.promotion.name}</span>
                  )}
                </span>
                <span className="shrink-0 tabular-nums">
                  {l.lineCents === null ? "—" : formatCop(l.lineCents)}
                </span>
              </li>
            ))}
          </ul>
        </form>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((item) => (
            <li key={item.titulo} className="flex gap-3 rounded-xl border p-3" style={{ borderColor: "var(--linea)" }}>
              <div className="relative size-16 shrink-0 overflow-hidden rounded-lg" style={{ backgroundColor: "var(--linea)" }}>
                {item.imageUrl ? (
                  <Image src={item.imageUrl} alt="" fill sizes="64px" unoptimized className="object-cover" />
                ) : (
                  <div className="flex size-full items-center justify-center">
                    <ShoppingBag className="size-5 opacity-40" aria-hidden />
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{item.titulo}</p>
                <p className="mt-0.5 text-sm font-semibold">{formatCop(item.precioCents)}</p>
                <div className="mt-2 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => cambiarCantidad(item.titulo, item.cantidad - 1)}
                    className="rounded border p-1 hover:bg-muted"
                    style={{ borderColor: "var(--linea)" }}
                    aria-label="Menos"
                  >
                    <Minus className="size-3" aria-hidden />
                  </button>
                  <span className="min-w-6 text-center text-sm">{item.cantidad}</span>
                  <button
                    type="button"
                    onClick={() => cambiarCantidad(item.titulo, item.cantidad + 1)}
                    className="rounded border p-1 hover:bg-muted"
                    style={{ borderColor: "var(--linea)" }}
                    aria-label="Mas"
                  >
                    <Plus className="size-3" aria-hidden />
                  </button>
                  <button
                    type="button"
                    onClick={() => quitar(item.titulo)}
                    className="ml-auto rounded p-1 text-muted-foreground hover:text-destructive"
                    aria-label="Quitar"
                  >
                    <Trash2 className="size-3.5" aria-hidden />
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Drawer>
  );
}
