import { describe, expect, it } from "vitest";

import {
  alternar,
  alternarPagina,
  claveDeFiltros,
  cuantosElegidos,
  estadoDeLaPagina,
  estaElegido,
  filtrosDeLaUrl,
  filtrosDelPanel,
  NADIE,
  nombreDeListaPorDefecto,
  type SeleccionDeClientes,
  pareceTelefonoDeWhatsapp,
  rutaDeLaPlantilla,
  solicitudDeSeleccion,
  telefonoLegible,
  urlDeFiltros,
} from "@/lib/admin/clientes";

describe("Clientes: filtros en la URL", () => {
  it("lee los filtros, la pagina y el tamano; ignora lo vacio y lo que no entiende", () => {
    const r = filtrosDeLaUrl({ q: " ana ", city: "Cali", type: "none", page: "3", size: "48", otro: "x", name: "" });
    expect(r.filtros).toEqual({ q: "ana", city: "Cali", type: "none" });
    expect(r.page).toBe(3);
    expect(r.size).toBe(48);
    expect(filtrosDeLaUrl({ page: "-2", size: "1000" })).toEqual({ filtros: {}, page: 1, size: 24 });
  });

  it("escribe solo lo que hay, sin la pagina 1 ni el tamano de siempre", () => {
    expect(urlDeFiltros({})).toBe("");
    expect(urlDeFiltros({ name: "Ana", city: " " }, 1, 24)).toBe("?name=Ana");
    expect(urlDeFiltros({ contact: "300" }, 2, 48)).toBe("?contact=300&page=2&size=48");
  });

  it("la clave cambia con los filtros, no con la pagina ni las mayusculas", () => {
    expect(claveDeFiltros({ name: "Ana" })).toBe(claveDeFiltros({ name: "ana " }));
    expect(claveDeFiltros({ name: "Ana" })).not.toBe(claveDeFiltros({ name: "Ana", city: "Cali" }));
  });

  it("el agente asignado (o 'none') va y viene por la URL y cuenta como filtro del panel", () => {
    expect(filtrosDeLaUrl({ agent: "none" }).filtros).toEqual({ agent: "none" });
    expect(urlDeFiltros({ agent: "a-1", city: "Cali" })).toBe("?city=Cali&agent=a-1");
    expect(filtrosDelPanel({ agent: "none" })).toBe(1);
    expect(claveDeFiltros({ agent: "a-1" })).not.toBe(claveDeFiltros({ agent: "a-2" }));
  });
});

describe("Clientes: seleccion entre paginas", () => {
  it("ids sueltos: se suman de varias paginas y se quitan", () => {
    let s: SeleccionDeClientes = alternarPagina(NADIE, ["a", "b"], true);
    s = alternarPagina(s, ["c", "d"], true);
    s = alternar(s, "b");
    expect(cuantosElegidos(s, 100)).toBe(3);
    expect(estaElegido(s, "b")).toBe(false);
    expect(estadoDeLaPagina(s, ["a", "b"])).toEqual({ todos: false, algunos: true });
    expect(solicitudDeSeleccion(s, { city: "Cali" })).toEqual({ customerIds: ["a", "c", "d"] });
  });

  it("todos los que coinciden: cuenta con el total y viaja como filtros mas desmarcados", () => {
    let s: SeleccionDeClientes = { modo: "todos", excluidos: new Set() };
    expect(cuantosElegidos(s, 1234)).toBe(1234);
    expect(estaElegido(s, "cualquiera")).toBe(true);
    s = alternar(s, "x");
    s = alternarPagina(s, ["y", "z"], false);
    expect(cuantosElegidos(s, 1234)).toBe(1231);
    expect(estadoDeLaPagina(s, ["x", "w"])).toEqual({ todos: false, algunos: true });
    expect(solicitudDeSeleccion(s, { type: "t-1" })).toEqual({
      allMatching: true,
      filters: { type: "t-1" },
      excludedIds: ["x", "y", "z"],
    });
  });
});

describe("Clientes: hacia la plantilla", () => {
  it("el nombre por defecto cabe en una etiqueta y usa la hora de Bogota", () => {
    const n = nombreDeListaPorDefecto(new Date("2026-11-17T20:05:00Z"));
    expect(n).toBe("Clientes 17-11 15:05");
    expect(n.length).toBeLessThanOrEqual(33);
  });

  it("lleva a Segmentar chats con la lista, su numero y todos elegidos", () => {
    const url = new URL(rutaDeLaPlantilla({ listId: "tag-1", channelId: "ch-1" }), "https://x.test");
    expect(url.pathname).toBe("/plantillas");
    expect(Object.fromEntries(url.searchParams)).toEqual({
      vista: "segmentacion",
      etiqueta: "tag-1",
      canal: "ch-1",
      desde: "2000-01-01",
      elegir: "todos",
      origen: "clientes",
    });
  });
});

describe("Clientes: telefonos", () => {
  it("se leen como en el resto del panel", () => {
    expect(telefonoLegible("573001234567")).toBe("+57 300 123 4567");
    expect(telefonoLegible("14155550100")).toBe("+14155550100");
    expect(telefonoLegible("6012345678")).toBe("6012345678");
    expect(telefonoLegible(null)).toBe("");
  });

  it("solo una referencia con indicativo parece un WhatsApp (no un id de Instagram)", () => {
    expect(pareceTelefonoDeWhatsapp("573001234567")).toBe(true);
    expect(pareceTelefonoDeWhatsapp("17841234567890123")).toBe(false);
    expect(pareceTelefonoDeWhatsapp("3001234567")).toBe(false);
  });
});
