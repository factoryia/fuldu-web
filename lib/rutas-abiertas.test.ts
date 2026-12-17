import { describe, expect, it } from "vitest";

import { esRutaAbierta } from "./rutas-abiertas";

/**
 * Lo que el proxy deja pasar sin sesion.
 *
 * El caso que motivo la prueba: /t/<slug> es la tienda publica y mandaba al
 * comprador a /login (TPA-08).
 */
describe("rutas abiertas", () => {
  it("la tienda publica abre sin sesion, con y sin ruta interna", () => {
    expect(esRutaAbierta("/t/pachamama")).toBe(true);
    expect(esRutaAbierta("/t/pachamama/producto/x")).toBe(true);
  });

  it("solo /t/ con barra: no se traga /terminos ni otras rutas que empiecen por t", () => {
    expect(esRutaAbierta("/t")).toBe(false);
    expect(esRutaAbierta("/tienda")).toBe(false);
    // /terminos esta abierta por ser legal, no por parecerse a /t.
    expect(esRutaAbierta("/terminos")).toBe(true);
  });

  it("la portada y los legales siguen abiertos", () => {
    expect(esRutaAbierta("/")).toBe(true);
    expect(esRutaAbierta("/privacidad")).toBe(true);
    expect(esRutaAbierta("/eliminacion-de-datos")).toBe(true);
  });

  it("el sitio de Mezzi.ai abre sin sesion: sus paginas y sus assets", () => {
    for (const p of ["/index.html", "/soluciones.html", "/contacto.html", "/casos.html"]) {
      expect(esRutaAbierta(p)).toBe(true);
    }
    expect(esRutaAbierta("/assets/styles.css")).toBe(true);
    expect(esRutaAbierta("/assets/app.js")).toBe(true);
    expect(esRutaAbierta("/otra.html")).toBe(false);
  });

  it("el panel no", () => {
    expect(esRutaAbierta("/inbox")).toBe(false);
    expect(esRutaAbierta("/productos")).toBe(false);
    expect(esRutaAbierta("/admin/inventario")).toBe(false);
  });

  it("las demos de desarrollo solo fuera de produccion", () => {
    expect(esRutaAbierta("/dev/x", "development")).toBe(true);
    expect(esRutaAbierta("/dev/x", "test")).toBe(true);
    expect(esRutaAbierta("/dev/x", "production")).toBe(false);
  });
});
