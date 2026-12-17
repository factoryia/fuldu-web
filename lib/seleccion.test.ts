import { describe, expect, it } from "vitest";

import { alternarTodos, alternarUno, enTandas, estadoDelEncabezado, podar } from "./seleccion";

/** 2.500 productos en 143 paginas: el caso de la tarea. */
const catalogo = Array.from({ length: 2500 }, (_, i) => `p${i}`);

describe("seleccion de la tabla de productos", () => {
  it("el encabezado marca los 2.500, no solo los de la primera pagina", () => {
    const todos = alternarTodos(new Set(), catalogo);
    expect(todos.size).toBe(2500);
    expect(estadoDelEncabezado(todos, catalogo)).toBe("todos");
  });

  it("con un filtro, marca solo lo que cumple el filtro", () => {
    const filtrados = catalogo.slice(0, 40);
    const sel = alternarTodos(new Set(), filtrados);
    expect(sel.size).toBe(40);
    expect(estadoDelEncabezado(sel, catalogo)).toBe("algunos");
  });

  it("si ya estaban todos, el encabezado los quita", () => {
    const todos = alternarTodos(new Set(), catalogo);
    expect(alternarTodos(todos, catalogo).size).toBe(0);
  });

  it("con algunos marcados, el encabezado es intermedio y al hacer clic completa", () => {
    const sel = alternarUno(alternarUno(new Set(), "p3"), "p2000");
    expect(estadoDelEncabezado(sel, catalogo)).toBe("algunos");
    expect(alternarTodos(sel, catalogo).size).toBe(2500);
  });

  it("marcar y desmarcar uno", () => {
    const sel = alternarUno(new Set(), "p1");
    expect(sel.has("p1")).toBe(true);
    expect(alternarUno(sel, "p1").has("p1")).toBe(false);
  });

  it("sin resultados, el encabezado no esta marcado", () => {
    expect(estadoDelEncabezado(new Set(["p1"]), [])).toBe("ninguno");
  });

  it("al cambiar el filtro, lo que quedo fuera deja de estar seleccionado", () => {
    const sel = new Set(["p1", "p2", "p3"]);
    expect([...podar(sel, ["p2", "p3", "p9"])]).toEqual(["p2", "p3"]);
  });

  it("podar sin cambios devuelve el mismo Set (no re-renderiza)", () => {
    const sel = new Set(["p1"]);
    expect(podar(sel, catalogo)).toBe(sel);
  });

  it("2.500 ids van en 5 tandas de 500", () => {
    const tandas = enTandas(catalogo, 500);
    expect(tandas).toHaveLength(5);
    expect(tandas.every((t) => t.length === 500)).toBe(true);
  });
});
