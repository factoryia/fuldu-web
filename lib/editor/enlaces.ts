import type { Storefront } from "@/types";

/** Tipos de destino para botones y enlaces, al estilo del editor de WordPress. */
export type TipoAccionEnlace = "URL" | "WHATSAPP" | "TELEFONO" | "EMAIL" | "ANCLA" | "CATALOGO" | "CARRITO";

export interface AccionEnlace {
  tipo: TipoAccionEnlace;
  valor?: string;
  nuevaPestana?: boolean;
}

export const ACCION_DEFECTO: AccionEnlace = { tipo: "URL", valor: "", nuevaPestana: false };

export const TIPOS_ACCION: { valor: TipoAccionEnlace; texto: string; ayuda: string }[] = [
  { valor: "URL", texto: "Pagina web", ayuda: "https://tusitio.com o /ruta-interna" },
  { valor: "WHATSAPP", texto: "WhatsApp", ayuda: "Abre un chat con tu numero conectado" },
  { valor: "TELEFONO", texto: "Telefono", ayuda: "Ej: +573001234567" },
  { valor: "EMAIL", texto: "Correo", ayuda: "Ej: hola@tunegocio.com" },
  { valor: "ANCLA", texto: "Seccion de la pagina", ayuda: "Ej: productos (sin #)" },
  { valor: "CATALOGO", texto: "Ir al catalogo", ayuda: "Baja a la seccion de productos" },
  { valor: "CARRITO", texto: "Abrir carrito", ayuda: "Muestra el sheet con los productos agregados" },
];

/** Acepta el formato nuevo (objeto) o el viejo (string con URL). */
export function normalizarAccion(valor: unknown): AccionEnlace {
  if (typeof valor === "string") {
    if (!valor.trim()) return { ...ACCION_DEFECTO };
    if (valor === "#catalogo" || valor === "#productos") return { tipo: "CATALOGO", valor: "" };
    if (valor.startsWith("#")) return { tipo: "ANCLA", valor: valor.slice(1) };
    if (valor.startsWith("tel:")) return { tipo: "TELEFONO", valor: valor.slice(4) };
    if (valor.startsWith("mailto:")) return { tipo: "EMAIL", valor: valor.slice(7) };
    if (/wa\.me/i.test(valor)) return { tipo: "WHATSAPP", valor: "" };
    return { tipo: "URL", valor, nuevaPestana: /^https?:\/\//i.test(valor) };
  }
  if (valor && typeof valor === "object" && "tipo" in valor) {
    const v = valor as AccionEnlace;
    return {
      tipo: v.tipo ?? "URL",
      valor: v.valor ?? "",
      nuevaPestana: v.nuevaPestana ?? false,
    };
  }
  return { ...ACCION_DEFECTO };
}

export function resolverEnlace(
  valor: unknown,
  tienda?: Pick<Storefront, "whatsapp" | "name">,
): { href: string; nuevaPestana: boolean } | null {
  const accion = normalizarAccion(valor);
  const texto = String(accion.valor ?? "").trim();

  switch (accion.tipo) {
    case "WHATSAPP": {
      if (!tienda?.whatsapp) return null;
      const msg = texto || `Hola ${tienda.name}`;
      return {
        href: `https://wa.me/${tienda.whatsapp}?text=${encodeURIComponent(msg)}`,
        nuevaPestana: true,
      };
    }
    case "TELEFONO":
      if (!texto) return null;
      return { href: `tel:${texto.replace(/\s/g, "")}`, nuevaPestana: false };
    case "EMAIL":
      if (!texto) return null;
      return { href: `mailto:${texto}`, nuevaPestana: false };
    case "ANCLA":
      if (!texto) return null;
      return { href: `#${texto.replace(/^#/, "")}`, nuevaPestana: false };
    case "CATALOGO":
      return { href: "#catalogo", nuevaPestana: false };
    case "CARRITO":
      return null;
    case "URL":
    default: {
      if (!texto) return null;
      const href =
        texto.startsWith("/") || texto.startsWith("#") || /^https?:\/\//i.test(texto)
          ? texto
          : `https://${texto}`;
      return { href, nuevaPestana: accion.nuevaPestana ?? /^https?:\/\//i.test(href) };
    }
  }
}

export function etiquetaAccion(valor: unknown): string {
  const accion = normalizarAccion(valor);
  const tipo = TIPOS_ACCION.find((t) => t.valor === accion.tipo);
  const base = tipo?.texto ?? "Enlace";
  if (accion.tipo === "CATALOGO" || accion.tipo === "CARRITO") return base;
  const v = String(accion.valor ?? "").trim();
  return v ? `${base}: ${v}` : base;
}
