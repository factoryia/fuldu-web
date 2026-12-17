/**
 * Lee el .zip de un sitio hecho fuera de la IA, en el navegador, para subirlo
 * como version (Sitios, 29 nov 2026: sin credito de la IA no habia como poner
 * un sitio escrito a mano).
 *
 * Sin librerias: un .zip es una lista al final (directorio central) que dice
 * donde esta cada archivo; cada uno va guardado tal cual (metodo 0) o con
 * deflate (metodo 8), que el navegador descomprime con DecompressionStream.
 * No se soporta zip64 ni cifrado: un sitio no llega a 4 GB.
 *
 * Se queda fuera lo que no es del codigo del sitio (node_modules, .next, out,
 * ocultos, el lock) y el kit de mezzi, que lo escribe la plataforma. El
 * backend vuelve a validar rutas y tamanos.
 */

export type ContenidoDelZip = {
  /** Archivos de texto, ruta -> contenido. */
  files: Record<string, string>;
  /** Imagenes y fuentes, ruta -> base64. */
  binaryFiles: Record<string, string>;
  /** Lo que se dejo fuera, con el motivo. */
  omitidos: string[];
};

/** Lo maximo que se descomprime: el backend acepta 8 MB, esto es solo un freno. */
const MAX_DESCOMPRIMIDO = 24 * 1024 * 1024;
const MAX_TEXTO = 512 * 1024;
const MAX_BINARIO = 1024 * 1024;

const BINARIO = /\.(png|jpe?g|gif|webp|avif|ico|bmp|woff2?|ttf|otf|eot|mp3|mp4|webm|pdf)$/i;

/** Rutas que no son del codigo del sitio. */
export function seDejaFuera(ruta: string): string | null {
  const partes = ruta.split("/");
  if (partes.some((p) => p.startsWith("."))) return "oculto";
  if (partes[0] === "__MACOSX") return "de macOS";
  if (partes.includes("node_modules")) return "dependencias";
  if (partes[0] === "out") return "compilado";
  const nombre = partes[partes.length - 1];
  if (nombre === "package-lock.json" || nombre === "next-env.d.ts" || nombre.endsWith(".tsbuildinfo")) {
    return "lo genera la plantilla";
  }
  if (ruta === "lib/mezzi.ts" || ruta === "src/lib/mezzi.ts") return "el kit lo pone mezzi";
  return null;
}

type Entrada = { nombre: string; metodo: number; comprimido: number; tamano: number; local: number };

function entradas(datos: DataView): Entrada[] {
  // El final del directorio central: firma 0x06054b50, a lo sumo 64 KB de comentario antes del fin.
  let fin = -1;
  for (let i = datos.byteLength - 22; i >= Math.max(0, datos.byteLength - 22 - 0xffff); i--) {
    if (datos.getUint32(i, true) === 0x06054b50) {
      fin = i;
      break;
    }
  }
  if (fin < 0) throw new Error("El archivo no es un .zip.");
  const cuantas = datos.getUint16(fin + 10, true);
  let p = datos.getUint32(fin + 16, true);
  if (p === 0xffffffff) throw new Error("El .zip es demasiado grande.");

  const lista: Entrada[] = [];
  const utf8 = new TextDecoder("utf-8");
  for (let n = 0; n < cuantas; n++) {
    if (datos.getUint32(p, true) !== 0x02014b50) throw new Error("El .zip esta danado.");
    const banderas = datos.getUint16(p + 8, true);
    if (banderas & 0x1) throw new Error("El .zip tiene contrasena.");
    const largoNombre = datos.getUint16(p + 28, true);
    const largoExtra = datos.getUint16(p + 30, true);
    const largoComentario = datos.getUint16(p + 32, true);
    const nombre = utf8.decode(new Uint8Array(datos.buffer, datos.byteOffset + p + 46, largoNombre));
    lista.push({
      nombre,
      metodo: datos.getUint16(p + 10, true),
      comprimido: datos.getUint32(p + 20, true),
      tamano: datos.getUint32(p + 24, true),
      local: datos.getUint32(p + 42, true),
    });
    p += 46 + largoNombre + largoExtra + largoComentario;
  }
  return lista;
}

async function contenido(datos: DataView, e: Entrada): Promise<Uint8Array<ArrayBuffer>> {
  const l = e.local;
  if (datos.getUint32(l, true) !== 0x04034b50) throw new Error(`El .zip esta danado (${e.nombre}).`);
  const inicio = l + 30 + datos.getUint16(l + 26, true) + datos.getUint16(l + 28, true);
  const crudo = new Uint8Array(datos.buffer as ArrayBuffer, datos.byteOffset + inicio, e.comprimido);
  if (e.metodo === 0) return crudo.slice();
  if (e.metodo !== 8) throw new Error(`${e.nombre} usa una compresion que no se puede leer.`);
  // Response y no Blob.stream(): jsdom no tiene Blob.stream y el navegador tiene los dos.
  const flujo = new Response(crudo.slice()).body!.pipeThrough(new DecompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(flujo).arrayBuffer());
}

/** Si todo viene dentro de una sola carpeta ("puntohogar/app/page.tsx"), se le quita. */
function carpetaComun(nombres: string[]): string {
  const utiles = nombres.filter((n) => !n.startsWith("__MACOSX/") && !n.endsWith("/"));
  if (utiles.length === 0) return "";
  const primera = utiles[0].split("/")[0];
  if (!utiles.every((n) => n.includes("/") && n.split("/")[0] === primera)) return "";
  return primera + "/";
}

function comoTexto(bytes: Uint8Array): string | null {
  if (bytes.includes(0)) return null;
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

function base64(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(s);
}

export async function leerZipDelSitio(archivo: Blob): Promise<ContenidoDelZip> {
  const buffer = await archivo.arrayBuffer();
  const datos = new DataView(buffer);
  const lista = entradas(datos);
  const prefijo = carpetaComun(lista.map((e) => e.nombre));

  const files: Record<string, string> = {};
  const binaryFiles: Record<string, string> = {};
  const omitidos: string[] = [];
  let total = 0;

  for (const e of lista) {
    if (e.nombre.endsWith("/")) continue;
    const ruta = (prefijo && e.nombre.startsWith(prefijo) ? e.nombre.slice(prefijo.length) : e.nombre).replace(
      /^\.\//,
      "",
    );
    const fuera = seDejaFuera(ruta);
    if (fuera) {
      if (fuera !== "de macOS" && fuera !== "dependencias") omitidos.push(`${ruta} (${fuera})`);
      continue;
    }
    total += e.tamano;
    if (total > MAX_DESCOMPRIMIDO) throw new Error("El .zip es demasiado grande para un sitio.");

    const bytes = await contenido(datos, e);
    const texto = BINARIO.test(ruta) ? null : comoTexto(bytes);
    if (texto !== null) {
      if (bytes.length > MAX_TEXTO) omitidos.push(`${ruta} (texto de mas de 512 KB)`);
      else files[ruta] = texto;
    } else if (bytes.length > MAX_BINARIO) {
      omitidos.push(`${ruta} (mas de 1 MB)`);
    } else {
      binaryFiles[ruta] = base64(bytes);
    }
  }
  return { files, binaryFiles, omitidos };
}
