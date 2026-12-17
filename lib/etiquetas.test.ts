import { describe, expect, it } from "vitest";

import { etiquetasQueNoSeArchivan } from "./etiquetas";
import { etiqueta } from "./pruebas/bandeja";

describe("etiquetasQueNoSeArchivan", () => {
  it("devuelve las marcadas como No archivar, y solo esas", () => {
    const consulta = etiqueta("t1", "Consulta");
    const seguimiento = etiqueta("t2", "Seguimiento", { noArchive: true });
    const lead = etiqueta("t3", "Lead caliente", { noArchive: true });

    expect(etiquetasQueNoSeArchivan([consulta, seguimiento, lead])).toEqual([seguimiento, lead]);
  });

  it("lo decide la propiedad, no el nombre", () => {
    expect(etiquetasQueNoSeArchivan([etiqueta("t2", "Seguimiento")])).toEqual([]);
  });

  it("sin el dato es que no: un servidor viejo archivaba todo", () => {
    expect(etiquetasQueNoSeArchivan([{ id: "t9", name: "Vieja", color: "#0e7490" }])).toEqual([]);
  });

  it("sin etiquetas no hay nada que proteger", () => {
    expect(etiquetasQueNoSeArchivan([])).toEqual([]);
    expect(etiquetasQueNoSeArchivan(undefined)).toEqual([]);
    expect(etiquetasQueNoSeArchivan(null)).toEqual([]);
  });
});
