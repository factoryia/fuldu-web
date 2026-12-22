import { describe, expect, it } from "vitest";

import { leerVistaDeProductos, rutaDeProductos } from "./vista-de-productos";

const leer = (ruta: string) => leerVistaDeProductos(new URL(ruta, "http://local").searchParams);

describe("la vista de Productos en la direccion", () => {
  it("la primera pagina sin filtros es la direccion de siempre", () => {
    expect(rutaDeProductos({ filtro: { publicacion: "all", q: " " }, page: 0, size: 6 })).toBe("/admin/productos");
    expect(leer("/admin/productos")).toEqual({ filtro: {}, page: 0, size: 6 });
  });

  it("va y vuelve con pagina, tamano y filtros", () => {
    const vista = { filtro: { q: "nevera & más", atributo: "Color=Gris", stock: "agotado" }, page: 9, size: 24 };
    const ruta = rutaDeProductos(vista);
    expect(ruta).toContain("pagina=10");
    expect(leer(ruta)).toEqual(vista);
  });

  it("ignora lo que no sirve", () => {
    for (const mala of ["0", "-3", "abc", "1.5", "99999999999"]) {
      expect(leer(`/admin/productos?pagina=${mala}&porPagina=5000`)).toEqual({ filtro: {}, page: 0, size: 6 });
    }
  });
});
