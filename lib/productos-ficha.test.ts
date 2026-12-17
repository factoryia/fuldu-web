import { describe, expect, it } from "vitest";
import {
  atributosDe,
  estadoDeStock,
  facetasDe,
  sugerenciasDeFacetas,
  sugerenciasDeFicha,
  textoDeStock,
} from "@/lib/productos-ficha";
import type { Product } from "@/types";

const p = (title: string, extra: Partial<Product> = {}): Product => ({
  id: title, sku: title.toLowerCase(), title, description: null, priceCents: 100, salePriceCents: null, currency: "COP",
  available: true, published: true, category: null, imageUrl: null, stockQuantity: null, updatedAt: "2026-10-12",
  brand: null, unit: "UNIDAD", unitShort: "und", attributes: [], ...extra,
});

const CATALOGO = [
  p("Tenis blancos", { brand: "Nike", stockQuantity: 12, attributes: [{ name: "Talla", value: "42" }, { name: "Color", value: "Blanco" }] }),
  p("Tenis negros", { brand: "Adidas", stockQuantity: 3, attributes: [{ name: "Talla", value: "40" }] }),
  p("Café de origen", { brand: "Juan Valdez", stockQuantity: 0, unit: "KG", unitShort: "kg", attributes: [{ name: "Tostión", value: "Media" }] }),
  p("Asesoría", { published: false }),
];

describe("INV-07 inventario adaptable en el panel", () => {
  it("el stock se lee: con stock, pocas, agotado y sin control (con su unidad)", () => {
    expect(textoDeStock(12, "und", "UNIDAD")).toBe("12 en stock");
    expect(textoDeStock(3, "und", "UNIDAD")).toBe("Quedan 3");
    expect(textoDeStock(25, "kg", "KG")).toBe("25 kg en stock");
    expect(textoDeStock(0, "und", "UNIDAD")).toBe("Agotado");
    expect(textoDeStock(null, "und", "UNIDAD")).toBe("Sin control de stock");
    expect(estadoDeStock(5)).toBe("pocas");
    expect(estadoDeStock(6)).toBe("con-stock");
  });

  // Filtrar y ordenar la tabla ya no es de aqui: lo hace la consulta del backend
  // (CatalogoDelPanelCockroachTest tiene estos mismos casos).

  it("las opciones de filtro salen del catalogo", () => {
    const o = facetasDe(CATALOGO);
    expect(o.brands).toEqual(["Adidas", "Juan Valdez", "Nike"]);
    expect(o.attributes.find((a) => a.name === "Talla")).toEqual({ name: "Talla", values: ["40", "42"], uses: 2 });
  });

  it("las sugerencias del formulario salen de las facetas del backend, sin el catalogo", () => {
    const s = sugerenciasDeFacetas({
      brands: ["Nike", "Adidas"],
      attributes: [
        { name: "Color", values: ["Blanco"], uses: 1 },
        { name: "Talla", values: ["42", "40"], uses: 2 },
      ],
    });
    expect(s.marcas).toEqual(["Adidas", "Nike"]);
    expect(s.nombres.slice(0, 2)).toEqual(["Talla", "Color"]);
    expect(s.nombres).toContain("Peso");
    expect(s.valores.Talla).toEqual(["40", "42"]);
  });

  it("sugiere marcas y nombres usados primero; luego los comunes que faltan", () => {
    const s = sugerenciasDeFicha(CATALOGO);
    expect(s.marcas).toContain("Nike");
    expect(s.nombres[0]).toBe("Talla");
    expect(s.nombres).toContain("Peso");
    expect(s.valores.Talla).toEqual(["40", "42"]);
  });

  it("los atributos del formulario: filas vacias fuera, una a medias es error", () => {
    expect(atributosDe('[{"name":" Peso ","value":"500 g"},{"name":"","value":""}]')).toEqual([{ name: "Peso", value: "500 g" }]);
    expect(atributosDe('[{"name":"Talla","value":""}]')).toBe("invalido");
    expect(atributosDe("no es json")).toBe("invalido");
    expect(atributosDe("")).toEqual([]);
  });
});
