import type { Branch } from "@/types";

/**
 * Reglas puras de la pantalla de Sedes: como se comparan los textos, como se
 * leen los barrios escritos a mano y en que orden se listan.
 *
 * Viven aparte del componente para que la importacion CSV y el formulario
 * usen exactamente las mismas, y para probarlas sin pintar nada.
 */

/** Minusculas y sin tildes: "Bogotá" y "bogota" son la misma ciudad. */
export function sinTildes(texto: string): string {
  return texto.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
}

/**
 * Convierte los barrios escritos a mano en una lista limpia.
 *
 * El formulario acepta uno por linea o separados por ";". La importacion
 * acepta ademas "/", que es como vienen en el Excel de Al Carbon. Se recortan
 * los espacios, se quitan los vacios y los repetidos (sin tildes ni
 * mayusculas), conservando como se escribio el primero.
 */
export function separarBarrios(texto: string, separador: RegExp = /[;\n\r]+/): string[] {
  const vistos = new Set<string>();
  const barrios: string[] = [];
  for (const crudo of texto.split(separador)) {
    const barrio = crudo.replace(/\s+/g, " ").trim();
    if (!barrio) continue;
    const clave = sinTildes(barrio);
    if (vistos.has(clave)) continue;
    vistos.add(clave);
    barrios.push(barrio);
  }
  return barrios;
}

export interface CiudadConSedes {
  ciudad: string;
  sedes: Branch[];
}

/**
 * Agrupa por ciudad: ciudades en orden alfabetico y, dentro de cada una, la
 * principal primero y las demas por nombre. Es el mismo orden en que el
 * agente las lista, para que lo que ve el dueno sea lo que oye el cliente.
 */
export function agruparPorCiudad(sedes: readonly Branch[]): CiudadConSedes[] {
  const grupos = new Map<string, CiudadConSedes>();
  for (const sede of sedes) {
    const clave = sinTildes(sede.city);
    const grupo = grupos.get(clave);
    if (grupo) grupo.sedes.push(sede);
    else grupos.set(clave, { ciudad: sede.city.trim(), sedes: [sede] });
  }

  const porNombre = (a: string, b: string) => a.localeCompare(b, "es", { sensitivity: "base" });
  return [...grupos.values()]
    .map((g) => ({
      ciudad: g.ciudad,
      sedes: [...g.sedes].sort(
        (a, b) => Number(b.main) - Number(a.main) || porNombre(a.name, b.name),
      ),
    }))
    .sort((a, b) => porNombre(a.ciudad, b.ciudad));
}

/** Si la sede coincide con lo buscado: nombre, ciudad, direccion o barrio. */
export function coincideBusqueda(sede: Branch, busqueda: string): boolean {
  const q = sinTildes(busqueda);
  if (!q) return true;
  return [sede.name, sede.city, sede.address ?? "", ...sede.neighborhoods].some((t) =>
    sinTildes(t).includes(q),
  );
}

/**
 * Un link pegado sin "https://" ("maps.app.goo.gl/...") se completa: es como
 * lo copia la mayoria desde el celular, y guardarlo asi lo dejaria sin abrir.
 */
export function completarLink(link: string): string | null {
  const limpio = link.trim();
  if (!limpio) return null;
  return /^[a-z][a-z0-9+.-]*:/i.test(limpio) ? limpio : `https://${limpio}`;
}
