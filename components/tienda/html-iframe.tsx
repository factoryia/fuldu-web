"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";

import { useCarritoOpcional } from "@/components/tienda/carrito-context";
import { prepararDocumentoIframe } from "@/lib/editor/html";
import { rutasPublicas, type SitioGuardado } from "@/lib/editor/sitio";
import { formatCop } from "@/lib/format";
import { toast } from "@/lib/toast";
import {
  carritoAPayload,
  esMensajeIframe,
  productoPorRef,
  type MensajeParent,
  type PayloadInit,
} from "@/lib/tienda/mezzi-bridge";
import type { Storefront } from "@/types";

export type UiCarritoHtml = "HTML" | "PLATAFORMA";

/**
 * HTML completo en iframe. Con `mezzi` conecta productos, carrito y subpaginas.
 * `uiCarrito`: HTML = carrito del diseno; PLATAFORMA = sheet lateral de Mezzi.
 */
export function HtmlIframe({
  html,
  tienda,
  sitio,
  mezzi = true,
  uiCarrito = "HTML",
  vista = "tienda",
}: {
  html: string;
  tienda?: Storefront;
  sitio?: SitioGuardado;
  mezzi?: boolean;
  uiCarrito?: UiCarritoHtml;
  vista?: "editor" | "tienda";
}) {
  const ref = useRef<HTMLIFrameElement>(null);
  const carrito = useCarritoOpcional();
  const router = useRouter();
  const abrirHtmlRef = useRef(false);
  const conectado = Boolean(mezzi && tienda);
  const carritoHtml = uiCarrito === "HTML";
  const srcDoc = useMemo(
    () => prepararDocumentoIframe(html, { mezzi: conectado, tomarControl: conectado, carritoHtml }),
    [html, conectado, carritoHtml],
  );

  const payloadInit = useMemo((): PayloadInit | null => {
    if (!tienda) return null;
    const rutas = sitio ? rutasPublicas(tienda.slug, sitio) : [];
    return {
      slug: tienda.slug,
      nombre: tienda.name,
      whatsapp: tienda.whatsapp,
      productos: tienda.products,
      carrito: carritoAPayload(carrito?.items ?? [], carrito?.total ?? 0, carrito?.cantidad ?? 0),
      rutas,
    };
  }, [tienda, sitio, carrito?.items, carrito?.total, carrito?.cantidad]);

  const postear = useCallback((msg: MensajeParent) => {
    ref.current?.contentWindow?.postMessage(msg, "*");
  }, []);

  useEffect(() => {
    if (!conectado || !payloadInit) return;
    postear({
      source: "mezzi-parent",
      tipo: "CARRITO_ACTUALIZADO",
      payload: { ...payloadInit.carrito, abrirHtml: abrirHtmlRef.current },
    });
    abrirHtmlRef.current = false;
  }, [conectado, payloadInit, postear]);

  useEffect(() => {
    const iframe = ref.current;
    if (!iframe || !conectado || !tienda) return;

    function responder(reqId: string | undefined, payload?: unknown, error?: string) {
      if (!reqId) return;
      postear({ source: "mezzi-parent", tipo: "RESPUESTA", reqId, payload, error });
    }

    function notificarCheckout(ok: boolean, mensaje: string) {
      postear({ source: "mezzi-parent", tipo: "CHECKOUT_RESULT", payload: { ok, mensaje } });
      if (ok) toast.success(mensaje);
      else toast.error(mensaje);
    }

    function checkoutWhatsapp() {
      if (!carrito?.items.length || !tienda) {
        notificarCheckout(false, "Agrega productos al carrito antes de finalizar.");
        return;
      }
      const lineas = carrito.items
        .map((i) => `• ${i.titulo} x${i.cantidad} — ${formatCop(i.precioCents * i.cantidad)}`)
        .join("\n");
      const texto = `Hola ${tienda.name}, quiero pedir:\n\n${lineas}\n\nTotal: ${formatCop(carrito.total)}`;
      if (tienda.whatsapp) {
        const ventana = window.open(
          `https://wa.me/${tienda.whatsapp}?text=${encodeURIComponent(texto)}`,
          "_blank",
        );
        if (ventana) {
          notificarCheckout(true, "Pedido enviado a WhatsApp. Completa tu compra alli.");
        } else {
          notificarCheckout(
            false,
            "Permite ventanas emergentes para abrir WhatsApp, o escribenos desde Ajustes.",
          );
        }
      } else {
        notificarCheckout(false, "Conecta WhatsApp en Ajustes para recibir pedidos.");
        carrito.abrir();
      }
    }

    const contentWindow = iframe.contentWindow;

    function onMessage(event: MessageEvent) {
      if (event.source !== contentWindow || !esMensajeIframe(event.data)) return;

      const msg = event.data;
      const t = tienda!;
      switch (msg.tipo) {
        case "LISTO":
          if (payloadInit) postear({ source: "mezzi-parent", tipo: "INIT", payload: payloadInit });
          break;
        case "PRODUCTOS":
          responder(msg.payload?.reqId, t.products);
          break;
        case "CARRITO":
          responder(
            msg.payload?.reqId,
            carritoAPayload(carrito?.items ?? [], carrito?.total ?? 0, carrito?.cantidad ?? 0),
          );
          break;
        case "AGREGAR": {
          const producto = productoPorRef(t.products, msg.payload.ref);
          if (!producto) {
            responder(msg.payload.reqId, undefined, "Producto no encontrado");
            return;
          }
          if (carritoHtml) abrirHtmlRef.current = true;
          carrito?.agregar(producto, msg.payload.cantidad || 1, !carritoHtml);
          break;
        }
        case "ABRIR_CARRITO":
          if (carritoHtml) {
            postear({
              source: "mezzi-parent",
              tipo: "CARRITO_ACTUALIZADO",
              payload: {
                ...carritoAPayload(carrito?.items ?? [], carrito?.total ?? 0, carrito?.cantidad ?? 0),
                abrirHtml: true,
              },
            });
          } else {
            carrito?.abrir();
          }
          break;
        case "CERRAR_CARRITO":
          if (!carritoHtml) carrito?.cerrar();
          break;
        case "CAMBIAR_CANTIDAD": {
          const item = carrito?.items.find((i) => i.titulo === msg.payload.titulo);
          if (item) carrito?.cambiarCantidad(msg.payload.titulo, item.cantidad + msg.payload.cantidad);
          break;
        }
        case "QUITAR":
          carrito?.quitar(msg.payload.titulo);
          break;
        case "CHECKOUT":
          checkoutWhatsapp();
          break;
        case "NAVEGAR": {
          const ruta = (msg.payload?.ruta ?? "").replace(/^\//, "");
          if (!ruta || ruta === "inicio") router.push(`/t/${t.slug}`);
          else router.push(`/t/${t.slug}/${ruta}`);
          break;
        }
      }
    }

    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [carrito, carritoHtml, conectado, payloadInit, postear, router, tienda]);

  useEffect(() => {
    const iframe = ref.current;
    if (!iframe) return;

    function ajustarAlto() {
      const el = ref.current;
      if (!el) return;
      try {
        const doc = el.contentDocument;
        const h = doc?.documentElement?.scrollHeight ?? doc?.body?.scrollHeight;
        if (h && h > 0) {
          const max = vista === "editor" ? Math.min(h, window.innerHeight * 0.85) : h;
          el.style.height = `${max}px`;
        }
      } catch {
        /* sandbox */
      }
    }

    iframe.addEventListener("load", ajustarAlto);
    const t = window.setTimeout(ajustarAlto, 400);
    return () => {
      iframe.removeEventListener("load", ajustarAlto);
      window.clearTimeout(t);
    };
  }, [srcDoc, vista]);

  return (
    <iframe
      ref={ref}
      srcDoc={srcDoc}
      title="Pagina HTML personalizada"
      className={`block w-full border-0 ${vista === "editor" ? "max-h-[min(85vh,56rem)]" : "min-h-[32rem]"}`}
      sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
    />
  );
}
