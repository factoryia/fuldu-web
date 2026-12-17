import { formatCop } from "@/lib/format";
import { precioDeLaTienda } from "@/lib/tienda/carrito";
import type { Storefront, StorefrontFont, StorefrontProduct } from "@/types";

/**
 * Lo que TODAS las plantillas comparten.
 *
 * Aqui vive el motor: el precio, el enlace de pedido y los tokens de estilo.
 * Las plantillas solo deciden la forma. Si el enlace de pedido viviera en
 * cada una, en tres meses habria tres embudos distintos y el dia que uno
 * falle no se sabria cual. Una plantilla nunca cambia como se comporta el
 * pedido: esa es la regla que sostiene todo esto.
 */

const ACENTO_POR_DEFECTO = "#2563eb";

const FUENTES: Record<StorefrontFont, string> = {
  SISTEMA: "var(--font-sans, ui-sans-serif, system-ui, sans-serif)",
  SERIF: "Georgia, 'Times New Roman', serif",
  REDONDEADA: "'Trebuchet MS', 'Segoe UI', ui-rounded, sans-serif",
};

/** Los colores del negocio, como variables CSS que heredan todas las plantillas. */
export function tokens(tienda: Storefront): React.CSSProperties {
  const oscuro = tienda.theme.background === "OSCURO";
  return {
    ["--acento" as string]: tienda.theme.accentColor ?? tienda.accentColor ?? ACENTO_POR_DEFECTO,
    ["--fondo" as string]: oscuro ? "#0b0d12" : "#ffffff",
    // El fondo de las secciones "suaves" de la pagina armada en el editor.
    ["--fondo-suave" as string]: oscuro ? "#141821" : "#f4f5f7",
    ["--tinta" as string]: oscuro ? "#f3f4f6" : "#111827",
    ["--suave" as string]: oscuro ? "#9ca3af" : "#6b7280",
    ["--linea" as string]: oscuro ? "#232833" : "#e5e7eb",
    ["--tarjeta" as string]: oscuro ? "#141821" : "#ffffff",
    fontFamily: FUENTES[tienda.theme.font],
  };
}

/** Lo que de verdad paga el cliente, y el precio de lista tachado si paga menos. */
export function Precio({ p, grande = false }: { p: StorefrontProduct; grande?: boolean }) {
  const paga = precioDeLaTienda(p);
  return (
    <p className={grande ? "text-xl" : "text-lg"}>
      {paga < p.priceCents ? (
        <>
          <span className="font-semibold">{formatCop(paga)}</span>
          <span className="ml-2 text-sm line-through" style={{ color: "var(--suave)" }}>
            {formatCop(p.priceCents)}
          </span>
        </>
      ) : (
        <span className="font-semibold">{formatCop(paga)}</span>
      )}
    </p>
  );
}

/**
 * El boton de pedido. Uno solo, para las tres plantillas.
 *
 * Que el mensaje traiga el producto y el precio es lo que hace que esto
 * sirva: un "Hola" suelto obliga al negocio a preguntar por cual de veinte
 * productos escribe, y al cliente a repetirlo. El precio va para que ninguno
 * de los dos discuta despues cual estaba publicado.
 */
export function BotonPedir({
  tienda,
  p,
  ancho = true,
}: {
  tienda: Storefront;
  p: StorefrontProduct;
  ancho?: boolean;
}) {
  if (!tienda.whatsapp) return null;

  const precio = formatCop(precioDeLaTienda(p));
  const texto = `Hola ${tienda.name}, me interesa "${p.title}" (${precio}). ¿Me das mas informacion?`;
  const href = `https://wa.me/${tienda.whatsapp}?text=${encodeURIComponent(texto)}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className={`${ancho ? "mt-4 w-full" : ""} inline-flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90`}
      style={{ backgroundColor: "var(--acento)" }}
    >
      Pedir por WhatsApp
    </a>
  );
}

/** Los productos agrupados por categoria, respetando el orden en que llegaron. */
export function porCategoria(products: StorefrontProduct[]) {
  const grupos = new Map<string, StorefrontProduct[]>();
  for (const p of products) {
    const clave = p.category ?? "";
    grupos.set(clave, [...(grupos.get(clave) ?? []), p]);
  }
  return [...grupos.entries()];
}
