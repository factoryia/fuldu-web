import type { Product } from "@/types";

/** Agrupa productos por categoria para la vista de colecciones. */
export function categoriasDeProductos(productos: Product[]) {
  const map = new Map<string, { count: number; publicados: number }>();

  for (const p of productos) {
    const nombre = p.category?.trim() || "Sin categoria";
    const prev = map.get(nombre) ?? { count: 0, publicados: 0 };
    map.set(nombre, {
      count: prev.count + 1,
      publicados: prev.publicados + (p.published ? 1 : 0),
    });
  }

  return Array.from(map.entries())
    .map(([nombre, stats]) => ({ nombre, ...stats }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
}

export function inventarioDeProducto(p: Product) {
  // Agotado por el interruptor manual o porque el inventario llego a cero.
  // Null no es cero: es que no se lleva inventario.
  if (!p.available || p.stockQuantity === 0) return { label: "Agotado", tone: "out" as const };
  if (!p.published) return { label: "Oculto", tone: "hidden" as const };
  return { label: "Disponible", tone: "published" as const };
}

export type EstadoCliente = "comprador" | "interesado";

export interface ClienteDeTienda {
  id: string;
  nombre: string;
  ref: string;
  estado: EstadoCliente;
  ultimoContacto: string;
  /** A donde lleva su nombre: su chat, o sus pedidos si nunca escribio. */
  href: string;
  /** Pedidos de la tienda (cualquier estado) y lo que ya pago. */
  pedidos: number;
  totalPagadoCents: number;
}

const COMPRA =
  /\b(pedido|compra|compr[oa]|pag[oa]|checkout|quiero pedir|total:)\b/i;
const INTERES =
  /\b(interesad|precio|producto|catalogo|cotiz|stock|cuanto (cuesta|vale))\b/i;
const NO_CLIENTE = /\b(reclamo|pqrs|cita|soporte|queja)\b/i;

/**
 * Clientes de la tienda a partir de la bandeja.
 *
 * No es el directorio de quien escribio: eso vive en Chats. Aqui solo quien
 * pidio algo o mostro interes por un producto. Sin pedidos registrados en
 * backend, la senal sale de etiquetas y del ultimo mensaje (p. ej. el
 * checkout por WhatsApp: "quiero pedir" + total).
 */
export function clientesDeConversaciones(
  conversaciones: {
    id: string;
    contactRef: string;
    contactName: string | null;
    displayName: string;
    lastMessageAt: string;
    lastMessagePreview: string | null;
    tags: { name: string }[];
  }[],
): ClienteDeTienda[] {
  const map = new Map<string, ClienteDeTienda>();

  for (const c of conversaciones) {
    const estado = estadoDeCliente(c);
    if (!estado) continue;

    const prev = map.get(c.contactRef);
    const candidato: ClienteDeTienda = {
      id: c.id,
      nombre: c.contactName ?? c.displayName,
      ref: c.contactRef,
      estado,
      ultimoContacto: c.lastMessageAt,
      href: `/inbox/${c.id}`,
      pedidos: 0,
      totalPagadoCents: 0,
    };

    if (!prev) {
      map.set(c.contactRef, candidato);
      continue;
    }

    const masReciente = c.lastMessageAt > prev.ultimoContacto;
    const subeAComprador = estado === "comprador" && prev.estado !== "comprador";
    if (subeAComprador || masReciente) {
      map.set(c.contactRef, {
        ...candidato,
        estado: subeAComprador ? "comprador" : prev.estado,
        id: masReciente ? c.id : prev.id,
        ultimoContacto: masReciente ? c.lastMessageAt : prev.ultimoContacto,
        nombre: masReciente ? candidato.nombre : prev.nombre,
        href: masReciente ? candidato.href : prev.href,
      });
    }
  }

  return Array.from(map.values()).sort((a, b) =>
    b.ultimoContacto.localeCompare(a.ultimoContacto),
  );
}

function estadoDeCliente(c: {
  lastMessagePreview: string | null;
  tags: { name: string }[];
}): EstadoCliente | null {
  const texto = `${c.tags.map((t) => t.name).join(" ")} ${c.lastMessagePreview ?? ""}`;
  if (COMPRA.test(texto)) return "comprador";
  if (INTERES.test(texto)) return "interesado";
  if (NO_CLIENTE.test(texto)) return null;
  return null;
}

/** Los ultimos 10 digitos: +57 300..., 300... y 57300... son la misma persona. */
function claveDeTelefono(ref: string): string {
  const digitos = ref.replace(/\D/g, "");
  return digitos.length >= 10 ? digitos.slice(-10) : ref.trim().toLowerCase();
}

/**
 * Suma a los clientes los que compraron en la tienda (pedidos de la pagina o
 * de /t/<slug>). Antes solo salian los de los chats: quien pagaba en linea y
 * nunca escribia no aparecia (12-oct-2026). Se cruzan por telefono.
 *
 * Un pedido pagado o entregado lo vuelve "comprador"; uno pendiente o
 * cancelado, "interesado".
 */
export function clientesConPedidos(
  base: ClienteDeTienda[],
  pedidos: {
    status: string;
    totalCents: number;
    createdAt: string;
    customer: { name: string; phone: string };
  }[],
): ClienteDeTienda[] {
  const map = new Map<string, ClienteDeTienda>();
  for (const c of base) map.set(claveDeTelefono(c.ref), { ...c });

  for (const p of pedidos) {
    if (!p.customer?.phone) continue;
    const clave = claveDeTelefono(p.customer.phone);
    const pagado = p.status === "PAID" || p.status === "FULFILLED";
    const prev = map.get(clave) ?? {
      id: clave,
      nombre: p.customer.name || p.customer.phone,
      ref: p.customer.phone,
      estado: "interesado" as EstadoCliente,
      ultimoContacto: p.createdAt,
      href: `/admin/pedidos?q=${encodeURIComponent(clave)}`,
      pedidos: 0,
      totalPagadoCents: 0,
    };
    map.set(clave, {
      ...prev,
      estado: pagado ? "comprador" : prev.estado,
      ultimoContacto: p.createdAt > prev.ultimoContacto ? p.createdAt : prev.ultimoContacto,
      pedidos: prev.pedidos + 1,
      totalPagadoCents: prev.totalPagadoCents + (pagado ? p.totalCents : 0),
    });
  }

  return Array.from(map.values()).sort((a, b) => b.ultimoContacto.localeCompare(a.ultimoContacto));
}
