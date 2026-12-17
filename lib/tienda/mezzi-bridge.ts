import type { ItemCarrito } from "@/lib/tienda/carrito";
import type { Storefront, StorefrontProduct } from "@/types";

/** Mensajes del iframe hacia la tienda (React). */
export type MensajeIframe =
  | { source: "mezzi-iframe"; tipo: "LISTO" }
  | { source: "mezzi-iframe"; tipo: "AGREGAR"; payload: { ref: string | number; cantidad: number; reqId?: string } }
  | { source: "mezzi-iframe"; tipo: "ABRIR_CARRITO" }
  | { source: "mezzi-iframe"; tipo: "CERRAR_CARRITO" }
  | { source: "mezzi-iframe"; tipo: "CHECKOUT" }
  | { source: "mezzi-iframe"; tipo: "CAMBIAR_CANTIDAD"; payload: { titulo: string; cantidad: number } }
  | { source: "mezzi-iframe"; tipo: "QUITAR"; payload: { titulo: string } }
  | { source: "mezzi-iframe"; tipo: "NAVEGAR"; payload: { ruta: string } }
  | { source: "mezzi-iframe"; tipo: "PRODUCTOS"; payload?: { reqId?: string } }
  | { source: "mezzi-iframe"; tipo: "CARRITO"; payload?: { reqId?: string } };

/** Respuestas de la tienda hacia el iframe. */
export type MensajeParent =
  | { source: "mezzi-parent"; tipo: "INIT"; payload: PayloadInit }
  | { source: "mezzi-parent"; tipo: "CARRITO_ACTUALIZADO"; payload: PayloadCarrito & { abrirHtml?: boolean } }
  | { source: "mezzi-parent"; tipo: "CHECKOUT_RESULT"; payload: { ok: boolean; mensaje: string } }
  | { source: "mezzi-parent"; tipo: "RESPUESTA"; reqId: string; payload?: unknown; error?: string };

export interface PayloadInit {
  slug: string;
  nombre: string;
  whatsapp: string | null;
  productos: StorefrontProduct[];
  carrito: PayloadCarrito;
  rutas: { slug: string; titulo: string; url: string }[];
}

export interface PayloadCarrito {
  items: ItemCarrito[];
  total: number;
  cantidad: number;
}

export function esMensajeIframe(data: unknown): data is MensajeIframe {
  return Boolean(data && typeof data === "object" && (data as MensajeIframe).source === "mezzi-iframe");
}

export function productoPorRef(productos: StorefrontProduct[], ref: string | number) {
  if (typeof ref === "number") return productos[ref] ?? null;
  const t = String(ref).trim().toLowerCase();
  return (
    productos.find((p) => p.title.toLowerCase() === t) ??
    productos.find((p) => p.title.toLowerCase().includes(t)) ??
    null
  );
}

export function carritoAPayload(items: ItemCarrito[], total: number, cantidad: number): PayloadCarrito {
  return { items, total, cantidad };
}

/** Script que se inyecta en el iframe para conectar HTML custom con la tienda. */
export function scriptMezziSdk(opciones?: { tomarControl?: boolean; carritoHtml?: boolean }) {
  const tomarControl = opciones?.tomarControl !== false;
  const carritoHtml = opciones?.carritoHtml !== false;
  return `<script>
(function () {
  var pendientes = {};

  function enviar(tipo, payload) {
    window.parent.postMessage({ source: "mezzi-iframe", tipo: tipo, payload: payload || {} }, "*");
  }

  function solicitar(tipo) {
    return new Promise(function (resolve, reject) {
      var id = Math.random().toString(36).slice(2);
      pendientes[id] = { resolve: resolve, reject: reject };
      enviar(tipo, { reqId: id });
      setTimeout(function () {
        if (!pendientes[id]) return;
        delete pendientes[id];
        reject(new Error("Sin respuesta de la tienda"));
      }, 12000);
    });
  }

  window.addEventListener("message", function (e) {
    var d = e.data;
    if (!d || d.source !== "mezzi-parent") return;
    if (d.tipo === "RESPUESTA" && d.reqId && pendientes[d.reqId]) {
      var p = pendientes[d.reqId];
      delete pendientes[d.reqId];
      if (d.error) p.reject(new Error(d.error));
      else p.resolve(d.payload);
    }
    if (d.tipo === "INIT") {
      window.__MEZZI_INIT__ = d.payload;
      document.dispatchEvent(new CustomEvent("mezzi:ready", { detail: d.payload }));
      ${tomarControl ? "programarTomarControl();" : "pintarCatalogos();"}
    }
    if (d.tipo === "CHECKOUT_RESULT") {
      mostrarAvisoCheckout(d.payload && d.payload.mensaje, !(d.payload && d.payload.ok));
    }
    if (d.tipo === "CARRITO_ACTUALIZADO") {
      if (window.__MEZZI_INIT__) window.__MEZZI_INIT__.carrito = d.payload;
      document.dispatchEvent(new CustomEvent("mezzi:carrito", { detail: d.payload }));
      actualizarContadores(d.payload.cantidad);
      ${carritoHtml ? "pintarCarritoHtml(d.payload); if (d.payload.abrirHtml) abrirCarritoHtml();" : ""}
    }
  });

  function actualizarContadores(n) {
    var txt = "(" + n + ")";
    document.querySelectorAll("[data-mezzi-cart-count], #cartCount, #cart-count").forEach(function (el) {
      el.textContent = txt;
    });
  }

  function formatoPrecio(cents) {
    return (cents / 100).toLocaleString("es-CO", { style: "currency", currency: "COP" });
  }

  function abrirCarritoHtml() {
    var cart = document.querySelector("#cart");
    var overlay = document.querySelector("#overlay");
    if (cart) cart.classList.add("open");
    if (overlay) {
      overlay.classList.remove("hidden");
      overlay.style.removeProperty("display");
    }
  }

  function cerrarCarritoHtml() {
    var cart = document.querySelector("#cart");
    var overlay = document.querySelector("#overlay");
    if (cart) cart.classList.remove("open");
    if (overlay) overlay.classList.add("hidden");
  }

  function mostrarAvisoCheckout(mensaje, esError) {
    if (!mensaje) return;
    var el = document.getElementById("mezzi-aviso");
    if (!el) {
      el = document.createElement("div");
      el.id = "mezzi-aviso";
      el.style.cssText =
        "position:fixed;bottom:1.25rem;left:50%;transform:translateX(-50%);z-index:9999;max-width:24rem;padding:.75rem 1rem;border-radius:.75rem;font-size:.875rem;font-weight:600;box-shadow:0 8px 30px rgba(0,0,0,.15);";
      document.body.appendChild(el);
    }
    el.style.background = esError ? "#fef2f2" : "#ecfdf5";
    el.style.color = esError ? "#991b1b" : "#065f46";
    el.textContent = mensaje;
    el.style.display = "block";
    setTimeout(function () { el.style.display = "none"; }, 5000);
  }

  function esBotonCheckout(el) {
    if (!el) return false;
    var txt = (el.textContent || "").toLowerCase().replace(/\s+/g, " ").trim();
    return /finalizar compra|pagar|realizar pedido|comprar ahora|checkout|pedir por whatsapp|confirmar pedido/.test(txt);
  }

  function conectarBotonesCheckout() {
    document.querySelectorAll("button, a, [role=button]").forEach(function (btn) {
      if (btn.hasAttribute("data-mezzi-checkout")) return;
      if (
        btn.id === "checkout" ||
        btn.id === "checkoutBtn" ||
        btn.id === "btn-checkout" ||
        btn.id === "finalizar" ||
        esBotonCheckout(btn)
      ) {
        btn.setAttribute("data-mezzi-checkout", "");
      }
    });
  }

  function actualizarTotalesCarrito(carrito) {
    var total = carrito.total || 0;
    var subtotal = Math.round(total / 1.19);
    var iva = total - subtotal;
    var map = {
      total: formatoPrecio(total),
      subtotal: formatoPrecio(subtotal),
      iva: formatoPrecio(iva),
      tax: formatoPrecio(iva),
    };
    Object.keys(map).forEach(function (key) {
      document.querySelectorAll("#" + key + ", [data-mezzi-" + key + "]").forEach(function (el) {
        el.textContent = map[key];
      });
    });
  }

  function pintarCarritoHtml(carrito) {
    var items = carrito.items || [];
    actualizarTotalesCarrito(carrito);
    var cartItems = document.querySelector("#cartItems");
    if (!cartItems) return;
    if (!items.length) {
      cartItems.innerHTML = '<div class="flex h-full items-center justify-center opacity-50">Tu carrito esta vacio.</div>';
      return;
    }
    cartItems.innerHTML = items
      .map(function (item) {
        var sub = (item.precioCents || 0) * (item.cantidad || 1);
        return (
          '<div class="flex gap-3 border-b border-current/10 py-4">' +
          (item.imageUrl
            ? '<img src="' + item.imageUrl + '" alt="" class="h-16 w-16 rounded-xl object-cover"/>'
            : '<div class="h-16 w-16 rounded-xl bg-black/5"></div>') +
          '<div class="flex-1">' +
          '<div class="flex justify-between gap-2"><b>' + item.titulo + "</b><b>" + formatoPrecio(sub) + "</b></div>" +
          '<div class="mt-3 flex items-center gap-3 text-sm">' +
          '<button type="button" data-mezzi-qty="' + item.titulo.replace(/"/g, "&quot;") + '" data-mezzi-delta="-1" class="h-6 w-6 rounded-full border">−</button>' +
          "<span>" + item.cantidad + "</span>" +
          '<button type="button" data-mezzi-qty="' + item.titulo.replace(/"/g, "&quot;") + '" data-mezzi-delta="1" class="h-6 w-6 rounded-full border">+</button>' +
          '<button type="button" data-mezzi-quitar="' + item.titulo.replace(/"/g, "&quot;") + '" class="ml-auto text-sm opacity-60 hover:opacity-100">Quitar</button>' +
          "</div></div></div>"
        );
      })
      .join("");
  }

  function pintarCatalogos() {
    var init = window.__MEZZI_INIT__;
    if (!init || !init.productos) return;
    document.querySelectorAll("[data-mezzi-products]").forEach(function (el) {
      var cat = el.getAttribute("data-mezzi-category");
      var cols = el.getAttribute("data-mezzi-cols") || "4";
      var lista = init.productos.filter(function (p) {
        return !cat || cat === "Todos" || (p.category || "") === cat;
      });
      if (!lista.length) {
        el.innerHTML = '<p class="text-sm opacity-60">No hay productos publicados en tu tienda.</p>';
        return;
      }
      var gridClass =
        cols === "2"
          ? "grid gap-5 sm:grid-cols-2"
          : cols === "3"
            ? "grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
            : "grid gap-5 sm:grid-cols-2 lg:grid-cols-4";
      el.innerHTML =
        '<div class="' + gridClass + '">' +
        lista
          .map(function (p) {
            var cents = p.salePriceCents != null ? p.salePriceCents : p.priceCents;
            var precio = (cents / 100).toLocaleString("es-CO", { style: "currency", currency: p.currency || "COP" });
            var catLabel = p.category
              ? '<p class="text-xs font-bold uppercase tracking-widest opacity-45">' + p.category + "</p>"
              : "";
            return (
              '<article class="product flex flex-col">' +
              '<div class="overflow-hidden rounded-2xl bg-white shadow-sm">' +
              (p.imageUrl
                ? '<img src="' + p.imageUrl + '" alt="" class="aspect-square w-full object-cover transition-transform duration-300 hover:scale-105"/>'
                : '<div class="aspect-square w-full bg-black/5"></div>') +
              "</div>" +
              '<div class="mt-3 flex justify-between gap-2">' +
              "<div>" +
              catLabel +
              '<h3 class="mt-1 font-bold">' + p.title + "</h3>" +
              (p.description ? '<p class="mt-1 text-sm opacity-60 line-clamp-2">' + p.description + "</p>" : "") +
              "</div>" +
              '<p class="shrink-0 font-black">' + precio + "</p>" +
              "</div>" +
              '<button type="button" data-mezzi-add="' + p.title.replace(/"/g, "&quot;") +
              '" class="mt-3 w-full rounded-full border border-current/20 py-2 text-sm font-bold hover:bg-black hover:text-white">Agregar al carrito</button>' +
              "</article>"
            );
          })
          .join("") +
        "</div>";
    });
  }

  var SELECTORES_CATALOGO = ["#products", "#productos", "#product-grid", "#catalogo", "#tienda", ".product-grid"];

  function marcarCatalogosParaMezzi() {
    SELECTORES_CATALOGO.forEach(function (sel) {
      try {
        document.querySelectorAll(sel).forEach(function (el) {
          if (!el.getAttribute("data-mezzi-products")) el.setAttribute("data-mezzi-products", "");
        });
      } catch (e) {}
    });
  }

  function tomarControlCarrito() {
    ${carritoHtml ? `
    conectarBotonesCheckout();
    document.querySelectorAll("#cartBtn, [data-mezzi-cart]").forEach(function (btn) {
      btn.addEventListener("click", function (e) { e.preventDefault(); abrirCarritoHtml(); }, true);
    });
    document.querySelectorAll("#closeCart, [data-mezzi-close-cart]").forEach(function (btn) {
      btn.addEventListener("click", function (e) { e.preventDefault(); cerrarCarritoHtml(); }, true);
    });
    var overlay = document.querySelector("#overlay");
    if (overlay) overlay.addEventListener("click", function () { cerrarCarritoHtml(); }, true);
    document.querySelectorAll("#checkout, #checkoutBtn, #btn-checkout, #finalizar, [data-mezzi-checkout]").forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        e.preventDefault();
        e.stopImmediatePropagation();
        Mezzi.checkout();
      }, true);
    });
    ` : `
    ["#cart", "#overlay"].forEach(function (sel) {
      var el = document.querySelector(sel);
      if (el) el.style.setProperty("display", "none", "important");
    });
    document.querySelectorAll("#cartBtn, #closeCart, #checkout, [data-mezzi-cart], [data-mezzi-checkout]").forEach(function (btn) {
      btn.addEventListener(
        "click",
        function (e) {
          e.preventDefault();
          e.stopImmediatePropagation();
          if (btn.id === "checkout" || btn.hasAttribute("data-mezzi-checkout")) Mezzi.checkout();
          else Mezzi.abrirCarrito();
        },
        true
      );
    });
    `}
    window.addToCart = function (ref) {
      if (typeof ref === "number" && window.__MEZZI_INIT__ && window.__MEZZI_INIT__.productos[ref]) {
        Mezzi.agregarAlCarrito(window.__MEZZI_INIT__.productos[ref].title);
        return;
      }
      Mezzi.agregarAlCarrito(ref);
    };
    if (typeof window.renderProducts === "function") {
      window.renderProducts = function () {
        marcarCatalogosParaMezzi();
        pintarCatalogos();
      };
    }
    if (typeof window.renderCart === "function") {
      window.renderCart = function () {
        var c = window.__MEZZI_INIT__ && window.__MEZZI_INIT__.carrito;
        if (c) pintarCarritoHtml(c);
        actualizarContadores((c && c.cantidad) || 0);
      };
    }
  }

  function aplicarTomarControl() {
    marcarCatalogosParaMezzi();
    pintarCatalogos();
    tomarControlCarrito();
    var n = (window.__MEZZI_INIT__ && window.__MEZZI_INIT__.carrito && window.__MEZZI_INIT__.carrito.cantidad) || 0;
    actualizarContadores(n);
    ${carritoHtml ? "if (window.__MEZZI_INIT__ && window.__MEZZI_INIT__.carrito) pintarCarritoHtml(window.__MEZZI_INIT__.carrito);" : ""}
  }

  ${tomarControl ? `
  function programarTomarControl() {
    aplicarTomarControl();
    [100, 400, 1000, 2500].forEach(function (ms) {
      setTimeout(aplicarTomarControl, ms);
    });
  }
  ` : ""}

  document.addEventListener("click", function (e) {
    var add = e.target.closest("[data-mezzi-add]");
    if (add) {
      e.preventDefault();
      Mezzi.agregarAlCarrito(add.getAttribute("data-mezzi-add"), Number(add.getAttribute("data-mezzi-cantidad") || 1));
    }
    var cart = e.target.closest("[data-mezzi-cart]");
    if (cart) {
      e.preventDefault();
      Mezzi.abrirCarrito();
    }
    var pay = e.target.closest("[data-mezzi-checkout]");
    if (pay) {
      e.preventDefault();
      e.stopImmediatePropagation();
      Mezzi.checkout();
      return;
    }
    var btnCheckout = e.target.closest("button, a, [role=button]");
    if (btnCheckout && esBotonCheckout(btnCheckout)) {
      e.preventDefault();
      e.stopImmediatePropagation();
      Mezzi.checkout();
      return;
    }
    var qty = e.target.closest("[data-mezzi-qty]");
    if (qty) {
      e.preventDefault();
      Mezzi.cambiarCantidad(qty.getAttribute("data-mezzi-qty"), Number(qty.getAttribute("data-mezzi-delta")));
    }
    var quitar = e.target.closest("[data-mezzi-quitar]");
    if (quitar) {
      e.preventDefault();
      Mezzi.quitar(quitar.getAttribute("data-mezzi-quitar"));
    }
    var link = e.target.closest("[data-mezzi-page]");
    if (link) {
      e.preventDefault();
      Mezzi.ir(link.getAttribute("data-mezzi-page") || "");
    }
  });

  window.Mezzi = {
    productos: function () {
      return solicitar("PRODUCTOS");
    },
    carrito: function () {
      return solicitar("CARRITO");
    },
    agregarAlCarrito: function (ref, cantidad) {
      enviar("AGREGAR", { ref: ref, cantidad: cantidad || 1 });
    },
    abrirCarrito: function () {
      ${carritoHtml ? "abrirCarritoHtml();" : "enviar(\"ABRIR_CARRITO\");"}
    },
    checkout: function () {
      enviar("CHECKOUT");
    },
    cambiarCantidad: function (titulo, delta) {
      enviar("CAMBIAR_CANTIDAD", { titulo: titulo, cantidad: delta });
    },
    quitar: function (titulo) {
      enviar("QUITAR", { titulo: titulo });
    },
    ir: function (ruta) {
      enviar("NAVEGAR", { ruta: ruta || "" });
    },
  };

  enviar("LISTO");
})();
</script>`;
}
