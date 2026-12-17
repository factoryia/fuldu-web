/**
 * Las reglas de las imagenes que acompanan a una solicitud de soporte.
 *
 * Son las mismas que aplica el backend (SupportEvidence y SupportEvidenceFormat),
 * repetidas aqui por una sola razon: que el aviso salga junto al campo en el
 * momento de elegir el archivo, y no despues de subirlo. Quien decide sigue
 * siendo el backend, que ademas mira los bytes de cada archivo -eso aqui no se
 * hace- y rechaza lo que venga disfrazado con otro nombre.
 *
 * Vive aparte del formulario porque la usan dos lados: el componente, al elegir,
 * y la accion de servidor, antes de mandar. Y sin nada de React ni de servidor,
 * para que los dos puedan importarla.
 */

/** Cuantas como mucho: el mismo tope que los archivos de un caso de PQRS. */
export const EVIDENCIA_MAX_IMAGENES = 10;

/**
 * Cuanto puede pesar una imagen, y cuanto todas juntas.
 *
 * Es el tope de cualquier archivo del producto, y vale para todas porque viajan
 * en una sola peticion, que el backend corta en 12 MB.
 */
export const EVIDENCIA_MAX_BYTES = 10 * 1024 * 1024;

/** Cada formato admitido con sus extensiones. Los mismos cuatro que el backend. */
const FORMATOS: Record<string, readonly string[]> = {
  "image/jpeg": ["jpg", "jpeg"],
  "image/png": ["png"],
  "image/gif": ["gif"],
  "image/webp": ["webp"],
};

/** Para el `accept` del campo: el selector de archivos ya filtra por aqui. */
export const EVIDENCIA_ACCEPT = Object.keys(FORMATOS).join(",");

/** Como se dice en pantalla que formatos valen. */
export const EVIDENCIA_FORMATOS_LEGIBLES = "JPG, PNG, GIF o WEBP";

/** Lo que hace falta de un archivo para juzgarlo. Un `File` lo cumple. */
export interface ArchivoElegido {
  name: string;
  type: string;
  size: number;
}

/**
 * El problema de una imagen suelta, o null si se puede adjuntar.
 *
 * El tipo que dice el navegador tiene que ser el de la extension; si no dice
 * ninguno, basta con la extension. Es la misma regla del backend sin la parte de
 * los bytes, que solo se puede comprobar alli.
 */
export function problemaDeLaImagen(archivo: ArchivoElegido): string | null {
  const nombre = archivo.name || "La imagen";
  const segunElNombre = formatoDeLaExtension(extensionDe(archivo.name));
  const declarado = archivo.type.toLowerCase().split(";")[0].trim();
  const sinDeclarar = declarado === "" || declarado === "application/octet-stream";

  if (!segunElNombre || (!sinDeclarar && declarado !== segunElNombre)) {
    return `"${nombre}" no es una imagen admitida. Adjunta ${EVIDENCIA_FORMATOS_LEGIBLES}.`;
  }
  if (archivo.size <= 0) return `"${nombre}" esta vacia.`;
  if (archivo.size > EVIDENCIA_MAX_BYTES) {
    return `"${nombre}" pesa mas de ${megas(EVIDENCIA_MAX_BYTES)}.`;
  }
  return null;
}

/** El problema del conjunto -cuantas son y cuanto pesan juntas-, o null. */
export function problemaDelConjunto(archivos: readonly ArchivoElegido[]): string | null {
  if (archivos.length > EVIDENCIA_MAX_IMAGENES) {
    return `Puedes adjuntar hasta ${EVIDENCIA_MAX_IMAGENES} imagenes por solicitud.`;
  }
  const total = archivos.reduce((suma, a) => suma + a.size, 0);
  if (total > EVIDENCIA_MAX_BYTES) {
    return `Entre todas, las imagenes pasan de ${megas(EVIDENCIA_MAX_BYTES)}. Quita alguna o reduce su tamano.`;
  }
  return null;
}

/**
 * El primer problema de una lista entera, en el mismo orden que el backend:
 * primero cada imagen, despues el conjunto.
 */
export function problemaDeLasEvidencias(archivos: readonly ArchivoElegido[]): string | null {
  for (const archivo of archivos) {
    const problema = problemaDeLaImagen(archivo);
    if (problema) return problema;
  }
  return problemaDelConjunto(archivos);
}

/** Lo que pesa, como se lee: "820 KB", "2,4 MB", "10 MB". */
export function tamanoLegible(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  const megas = Math.round((bytes / 1024 / 1024) * 10) / 10;
  return Number.isInteger(megas) ? `${megas} MB` : `${megas.toFixed(1).replace(".", ",")} MB`;
}

function formatoDeLaExtension(extension: string): string | undefined {
  return Object.entries(FORMATOS).find(([, extensiones]) => extensiones.includes(extension))?.[0];
}

/** Lo que va detras del ultimo punto, en minusculas, o nada. */
function extensionDe(nombre: string): string {
  const punto = nombre.lastIndexOf(".");
  return punto < 0 || punto === nombre.length - 1 ? "" : nombre.slice(punto + 1).toLowerCase();
}

function megas(bytes: number): string {
  return `${bytes / 1024 / 1024} MB`;
}
