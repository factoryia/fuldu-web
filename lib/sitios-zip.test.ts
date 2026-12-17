import { deflateRawSync } from "node:zlib";
import { describe, expect, it } from "vitest";

import { leerZipDelSitio, seDejaFuera } from "./sitios-zip";

/** Un .zip minimo: cada archivo guardado tal cual (metodo 0) o con deflate (metodo 8). */
function zip(archivos: { nombre: string; datos: Uint8Array; deflate?: boolean }[]): Blob {
  const locales: Uint8Array<ArrayBuffer>[] = [];
  const centrales: Uint8Array<ArrayBuffer>[] = [];
  let offset = 0;
  for (const a of archivos) {
    const nombre = new TextEncoder().encode(a.nombre);
    const guardado = a.deflate ? new Uint8Array(deflateRawSync(a.datos)) : a.datos;
    const local = new Uint8Array(30 + nombre.length + guardado.length);
    const l = new DataView(local.buffer);
    l.setUint32(0, 0x04034b50, true);
    l.setUint16(8, a.deflate ? 8 : 0, true);
    l.setUint32(18, guardado.length, true);
    l.setUint32(22, a.datos.length, true);
    l.setUint16(26, nombre.length, true);
    local.set(nombre, 30);
    local.set(guardado, 30 + nombre.length);

    const central = new Uint8Array(46 + nombre.length);
    const c = new DataView(central.buffer);
    c.setUint32(0, 0x02014b50, true);
    c.setUint16(8, 0x800, true);
    c.setUint16(10, a.deflate ? 8 : 0, true);
    c.setUint32(20, guardado.length, true);
    c.setUint32(24, a.datos.length, true);
    c.setUint16(28, nombre.length, true);
    c.setUint32(42, offset, true);
    central.set(nombre, 46);

    locales.push(local);
    centrales.push(central);
    offset += local.length;
  }
  const tamanoCentral = centrales.reduce((s, c) => s + c.length, 0);
  const fin = new Uint8Array(22);
  const f = new DataView(fin.buffer);
  f.setUint32(0, 0x06054b50, true);
  f.setUint16(8, archivos.length, true);
  f.setUint16(10, archivos.length, true);
  f.setUint32(12, tamanoCentral, true);
  f.setUint32(16, offset, true);
  return new Blob([...locales, ...centrales, fin]);
}

const texto = (s: string) => new TextEncoder().encode(s);

describe("leerZipDelSitio", () => {
  it("lee texto y binarios, guardados o con deflate, y quita la carpeta comun", async () => {
    const pagina = "export default function Inicio() { return <h1>Punto Hogar — ñandú</h1>; }\n".repeat(40);
    const r = await leerZipDelSitio(
      zip([
        { nombre: "tienda/app/page.tsx", datos: texto(pagina), deflate: true },
        { nombre: "tienda/app/globals.css", datos: texto('@import "tailwindcss";') },
        { nombre: "tienda/public/logo.png", datos: new Uint8Array([137, 80, 78, 71, 0, 1, 2]) },
        { nombre: "tienda/node_modules/x/index.js", datos: texto("x") },
        { nombre: "tienda/.next/cache", datos: texto("x") },
        { nombre: "tienda/lib/mezzi.ts", datos: texto("// kit") },
        { nombre: "tienda/package-lock.json", datos: texto("{}") },
      ]),
    );

    expect(r.files).toEqual({ "app/page.tsx": pagina, "app/globals.css": '@import "tailwindcss";' });
    expect(Object.keys(r.binaryFiles)).toEqual(["public/logo.png"]);
    expect(atob(r.binaryFiles["public/logo.png"]).charCodeAt(0)).toBe(137);
    expect(r.omitidos).toEqual([
      ".next/cache (oculto)",
      "lib/mezzi.ts (el kit lo pone mezzi)",
      "package-lock.json (lo genera la plantilla)",
    ]);
  });

  it("sin carpeta comun deja las rutas como vienen", async () => {
    const r = await leerZipDelSitio(
      zip([
        { nombre: "app/page.tsx", datos: texto("a") },
        { nombre: "components/x.tsx", datos: texto("b") },
      ]),
    );
    expect(Object.keys(r.files).sort()).toEqual(["app/page.tsx", "components/x.tsx"]);
  });

  it("un archivo que no es .zip da un error entendible", async () => {
    await expect(leerZipDelSitio(new Blob([texto("hola")]))).rejects.toThrow("no es un .zip");
  });

  it("lo que no es del codigo del sitio", () => {
    expect(seDejaFuera("__MACOSX/app/._page.tsx")).toBe("oculto");
    expect(seDejaFuera("out/index.html")).toBe("compilado");
    expect(seDejaFuera("app/page.tsx")).toBeNull();
  });
});
