import { formatCop } from "@/lib/format";
import { centavos } from "@/lib/precio-del-formulario";
import type { ProductPromotion, PromotionInput, TipoDePromocion } from "@/types";

/**
 * La promocion que se modifica al cambiar un precio, como se escribe: la
 * comparten el formulario del producto (F5) y la revision del CSV (F6). Solo
 * se lee lo escrito; los rangos, las fechas y el tipo con su valor los valida
 * el backend al simular y al guardar.
 *
 * Aqui y no junto al componente: un modulo "use client" no se puede llamar
 * desde el servidor, y esto no tiene nada de cliente.
 */

/** La promocion modificada como se escribe en el formulario. */
export interface Cambios {
  tipo: TipoDePromocion;
  /** Porcentaje entero, o el descuento por unidad en pesos ("2.000"). */
  valor: string;
  minima: string;
  desde: string;
  hasta: string;
  acepto: boolean;
}

export function cambiosDe(p: ProductPromotion): Cambios {
  return {
    tipo: p.type,
    valor:
      p.type === "PORCENTAJE"
        ? String(p.percent ?? "")
        : p.amountCents == null
          ? ""
          : new Intl.NumberFormat("es-CO").format(p.amountCents / 100),
    minima: p.minQuantity == null ? "" : String(p.minQuantity),
    desde: p.startsOn ?? "",
    hasta: p.endsOn ?? "",
    acepto: false,
  };
}

type Reglas = Pick<PromotionInput, "type" | "percent" | "amountCents" | "minQuantity" | "startsOn" | "endsOn">;

/** Las reglas como se escribieron, leidas como numeros; o que no se pudo leer. */
function reglasDe(c: Cambios): Reglas | string {
  let percent: number | null = null;
  let amountCents: number | null = null;
  if (c.tipo === "PORCENTAJE") {
    if (!/^\d+$/.test(c.valor.trim())) return "Escribe el porcentaje como un numero entero, por ejemplo 20";
    percent = Number(c.valor.trim());
  } else {
    const leido = centavos(c.valor);
    if (leido === "invalido" || leido === null) return "Escribe el descuento por unidad, por ejemplo 2.000";
    amountCents = leido;
  }
  let minQuantity: number | null = null;
  if (c.minima.trim() !== "") {
    if (!/^\d+$/.test(c.minima.trim())) return "La cantidad minima es un numero entero, o dejala vacia";
    minQuantity = Number(c.minima.trim());
  }
  return { type: c.tipo, percent, amountCents, minQuantity, startsOn: c.desde || null, endsOn: c.hasta || null };
}

/**
 * La promocion para SET, con el nombre y la descripcion de la que habia. Las
 * reglas (rangos, fechas, tipo con su valor) las valida el backend; aqui solo
 * se lee lo escrito. version: la que se leyo al simular, o null.
 */
export function promocionDe(
  p: ProductPromotion,
  c: Cambios,
  version: string | null,
): PromotionInput | string {
  const reglas = reglasDe(c);
  if (typeof reglas === "string") return reglas;
  return {
    name: p.name,
    description: p.description,
    ...reglas,
    active: p.active,
    acceptance: c.acepto ? { accepted: true, version } : null,
  };
}

/**
 * La promocion entera como se escribe en el formulario del producto (F8):
 * ademas de las reglas, su nombre, su descripcion y si esta activa.
 */
export interface Borrador extends Cambios {
  nombre: string;
  descripcion: string;
  activa: boolean;
}

/** Para editar la que hay, o una nueva en blanco (inactiva: un borrador no pide aceptar nada). */
export function borradorDe(p: ProductPromotion | null): Borrador {
  if (!p) {
    return {
      nombre: "",
      descripcion: "",
      activa: false,
      tipo: "PORCENTAJE",
      valor: "",
      minima: "",
      desde: "",
      hasta: "",
      acepto: false,
    };
  }
  return { ...cambiosDe(p), nombre: p.name, descripcion: p.description ?? "", activa: p.active };
}

/**
 * La promocion para SET desde el borrador. Los textos van como se escribieron
 * (sin espacios a los lados): si faltan o son muy largos lo dice el backend.
 */
export function promocionDelBorrador(b: Borrador, version: string | null): PromotionInput | string {
  const reglas = reglasDe(b);
  if (typeof reglas === "string") return reglas;
  return {
    name: b.nombre.trim(),
    description: b.descripcion.trim() === "" ? null : b.descripcion.trim(),
    ...reglas,
    active: b.activa,
    acceptance: b.acepto ? { accepted: true, version } : null,
  };
}

/** Lo que una unidad cuesta con la promocion, contado sin recalcular nada. */
export function conLaPromocion(p: ProductPromotion): string {
  if (p.unitPriceCents == null) return "sin un precio valido";
  const precio = formatCop(p.unitPriceCents);
  return p.minQuantity ? `${precio} por unidad desde ${p.minQuantity} unidades` : precio;
}
