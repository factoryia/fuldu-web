import { completarLink, separarBarrios, sinTildes } from "@/lib/sedes";
import type { BranchInput } from "@/types";

/**
 * Lectura del CSV de sedes (SED-08).
 *
 * El archivo sale casi siempre de un Excel guardado como CSV, y eso trae sus
 * manias: Excel en espanol separa con ";" y no con ",", los encabezados
 * llegan con tildes o mayusculas ("Dirección", "Link domicilio"), y los
 * barrios vienen con ";" o "/" entre ellos. Aqui se acepta todo eso y se
 * devuelve la lista lista para mandar, mas los errores por fila para
 * ensenarlos ANTES de importar.
 *
 * Es puro: no toca la red ni el DOM, asi se prueba con texto.
 */

/** Las columnas que se entienden y los nombres con que pueden venir. */
const COLUMNAS = {
  ciudad: ["ciudad", "city", "municipio"],
  sede: ["sede", "nombre", "nombre_sede", "name", "local"],
  direccion: ["direccion", "address", "dir"],
  barrios: ["barrios", "barrio", "zonas", "zona", "barrios_que_atiende", "neighborhoods"],
  principal: ["principal", "main", "sede_principal"],
  telefono: ["telefono", "tel", "celular", "phone", "whatsapp"],
  mapa: ["mapa", "link_mapa", "ubicacion", "google_maps", "maps", "map"],
  domicilio: ["domicilio", "domicilios", "hace_domicilios", "hace_domicilio", "delivers"],
  link_domicilio: [
    "link_domicilio",
    "link_de_domicilio",
    "link_domicilios",
    "url_domicilio",
    "domicilio_link",
    "delivery",
  ],
  notas: ["notas", "nota", "notas_para_el_agente", "observaciones", "notes"],
} as const;

type Columna = keyof typeof COLUMNAS;

export interface ErrorDeFila {
  /** La fila como la ve quien abre el archivo en Excel: el encabezado es la 1. */
  fila: number;
  mensaje: string;
}

export interface SedesDelCsv {
  sedes: BranchInput[];
  errores: ErrorDeFila[];
}

/** Encabezado comparable: sin tildes, minusculas, espacios y guiones como "_". */
function claveDeEncabezado(h: string): string {
  return sinTildes(h.replace(/^﻿/, ""))
    .replace(/[\s\-.]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function columnaDe(encabezado: string): Columna | null {
  const clave = claveDeEncabezado(encabezado);
  for (const [columna, nombres] of Object.entries(COLUMNAS) as [Columna, readonly string[]][]) {
    if (nombres.includes(clave)) return columna;
  }
  return null;
}

/** "si", "sí", "x", "true", "1": lo que alguien marca en Excel para decir que si. */
export function esVerdadero(valor: string): boolean {
  return ["si", "s", "x", "true", "1", "yes", "y", "verdadero"].includes(sinTildes(valor));
}

/**
 * El separador se decide por el encabezado, no por el archivo entero: en un
 * CSV con comas los barrios traen ";" dentro, y contar en todo el texto
 * elegiria mal.
 */
export function detectarSeparador(texto: string): "," | ";" | "\t" {
  let comas = 0;
  let puntoYComa = 0;
  let tabs = 0;
  let enComillas = false;
  for (const c of texto.replace(/^﻿/, "")) {
    if (c === '"') enComillas = !enComillas;
    else if (!enComillas && (c === "\n" || c === "\r")) break;
    else if (!enComillas && c === ",") comas++;
    else if (!enComillas && c === ";") puntoYComa++;
    else if (!enComillas && c === "\t") tabs++;
  }
  if (tabs > comas && tabs > puntoYComa) return "\t";
  return puntoYComa > comas ? ";" : ",";
}

/**
 * Parte el texto en filas y celdas al estilo RFC 4180: comillas dobles para
 * campos con separadores o saltos de linea dentro, y "" para una comilla.
 */
export function leerFilas(texto: string, separador: string): string[][] {
  const filas: string[][] = [];
  let fila: string[] = [];
  let celda = "";
  let enComillas = false;
  const t = texto.replace(/^﻿/, "");

  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (enComillas) {
      if (c === '"') {
        if (t[i + 1] === '"') {
          celda += '"';
          i++;
        } else {
          enComillas = false;
        }
      } else {
        celda += c;
      }
      continue;
    }
    if (c === '"') {
      enComillas = true;
    } else if (c === separador) {
      fila.push(celda);
      celda = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && t[i + 1] === "\n") i++;
      fila.push(celda);
      filas.push(fila);
      fila = [];
      celda = "";
    } else {
      celda += c;
    }
  }
  if (celda !== "" || fila.length > 0) {
    fila.push(celda);
    filas.push(fila);
  }
  return filas;
}

/**
 * Excel en Windows guarda el CSV en Windows-1252 si no se le pide UTF-8, y
 * leerlo como UTF-8 convierte "Simón Bolívar" en "Sim�n Bol�var". Se intenta
 * UTF-8 estricto y, si falla, se lee como Windows-1252.
 */
export function decodificarCsv(bytes: ArrayBuffer | Uint8Array): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

/** Lee el CSV completo: encabezado, sedes validas y errores por fila. */
export function leerSedesCsv(texto: string): SedesDelCsv {
  const filas = leerFilas(texto, detectarSeparador(texto));
  const errores: ErrorDeFila[] = [];
  const sedes: BranchInput[] = [];

  const iEncabezado = filas.findIndex((f) => f.some((c) => c.trim() !== ""));
  if (iEncabezado < 0) {
    return { sedes, errores: [{ fila: 1, mensaje: "El archivo esta vacio." }] };
  }

  const indices = new Map<Columna, number>();
  filas[iEncabezado].forEach((h, i) => {
    const col = columnaDe(h);
    if (col && !indices.has(col)) indices.set(col, i);
  });

  const faltan = (["ciudad", "sede"] as const).filter((c) => !indices.has(c));
  if (faltan.length > 0) {
    return {
      sedes,
      errores: [
        {
          fila: iEncabezado + 1,
          mensaje: `Falta la columna ${faltan.map((c) => `"${c}"`).join(" y ")} en la primera fila.`,
        },
      ],
    };
  }

  const valor = (fila: string[], col: Columna) => {
    const i = indices.get(col);
    return i === undefined ? "" : (fila[i] ?? "").trim();
  };
  const opcional = (texto: string) => texto || null;

  // Misma ciudad y nombre dos veces en el archivo: el backend se quedaria con
  // la ultima sin avisar. Se dice aqui, con las dos filas.
  const vistas = new Map<string, number>();

  for (let i = iEncabezado + 1; i < filas.length; i++) {
    const fila = filas[i];
    const numero = i + 1;
    if (fila.every((c) => c.trim() === "")) continue;

    const city = valor(fila, "ciudad").replace(/\s+/g, " ");
    const name = valor(fila, "sede").replace(/\s+/g, " ");
    const faltantes = [!city && "la ciudad", !name && "el nombre de la sede"].filter(Boolean);
    if (faltantes.length > 0) {
      errores.push({ fila: numero, mensaje: `Falta ${faltantes.join(" y ")}.` });
      continue;
    }

    const clave = `${sinTildes(city)}|${sinTildes(name)}`;
    const anterior = vistas.get(clave);
    if (anterior !== undefined) {
      errores.push({
        fila: numero,
        mensaje: `"${name}" en ${city} ya esta en la fila ${anterior}.`,
      });
      continue;
    }
    vistas.set(clave, numero);

    const deliveryUrl = completarLink(valor(fila, "link_domicilio"));
    const domicilio = valor(fila, "domicilio");

    sedes.push({
      city,
      name,
      address: opcional(valor(fila, "direccion")),
      neighborhoods: separarBarrios(valor(fila, "barrios"), /[;/\n\r]+/),
      main: esVerdadero(valor(fila, "principal")),
      phone: opcional(valor(fila, "telefono")),
      mapUrl: completarLink(valor(fila, "mapa")),
      // Con la columna vacia pero un link de domicilio puesto, la sede
      // despacha: nadie pone un link de Rappi a un local que no lo hace.
      delivers: domicilio ? esVerdadero(domicilio) : deliveryUrl !== null,
      deliveryUrl,
      notes: opcional(valor(fila, "notas")),
    });
  }

  if (sedes.length === 0 && errores.length === 0) {
    errores.push({ fila: iEncabezado + 2, mensaje: "El archivo no trae ninguna sede." });
  }

  return { sedes, errores };
}
