import { describe, expect, it } from "vitest";

import {
  conteo,
  enCategoria,
  estadosPosibles,
  filtrar,
  hayCambios,
  nombreDelModulo,
} from "@/lib/herramientas-de-la-plataforma";
import type { AgentToolCatalogItem } from "@/types";

function h(extra: Partial<AgentToolCatalogItem> & { key: string }): AgentToolCatalogItem {
  return {
    label: extra.key,
    description: "",
    status: "PUBLICADA",
    categories: [],
    requiredModules: [],
    assignmentMode: "MANUAL",
    teamOnly: false,
    inCode: true,
    registered: true,
    publishable: true,
    mandatory: false,
    warnings: [],
    ...extra,
  };
}

describe("las reglas del catalogo de herramientas", () => {
  it("una herramienta en varias categorias esta en todas; Otros recoge las aptas sin categoria, no las del equipo", () => {
    const reservar = h({ key: "reservar_mesa", categories: ["RESERVAS", "EVENTOS"] });
    const sinCategoria = h({ key: "nueva", status: "SIN_PUBLICAR" });
    const delEquipo = h({ key: "consultar_correo", status: null, teamOnly: true, publishable: false });

    expect(enCategoria(reservar, "RESERVAS")).toBe(true);
    expect(enCategoria(reservar, "EVENTOS")).toBe(true);
    expect(enCategoria(reservar, "OTROS")).toBe(false);
    expect(enCategoria(sinCategoria, "OTROS")).toBe(true);
    expect(enCategoria(delEquipo, "OTROS")).toBe(false);
  });

  it("filtra por categoria y estado a la vez", () => {
    const todas = [
      h({ key: "a", categories: ["SEDES"] }),
      h({ key: "b", categories: ["SEDES"], status: "RETIRADA" }),
      h({ key: "c", status: null, teamOnly: true, publishable: false }),
    ];

    expect(filtrar(todas, "SEDES", "TODOS").map((x) => x.key)).toEqual(["a", "b"]);
    expect(filtrar(todas, "SEDES", "RETIRADA").map((x) => x.key)).toEqual(["b"]);
    expect(filtrar(todas, "TODAS", "EQUIPO").map((x) => x.key)).toEqual(["c"]);
    expect(filtrar(todas, "TODAS", "PUBLICADA").map((x) => x.key)).toEqual(["a"]);
  });

  it("lo publicado se retira y lo retirado se vuelve a publicar; solo lo nuevo esta sin publicar", () => {
    expect(estadosPosibles("SIN_PUBLICAR")).toEqual(["SIN_PUBLICAR", "PUBLICADA"]);
    expect(estadosPosibles("PUBLICADA")).toEqual(["PUBLICADA", "RETIRADA"]);
    expect(estadosPosibles("RETIRADA")).toEqual(["PUBLICADA", "RETIRADA"]);
  });

  it("una obligatoria solo puede estar publicada", () => {
    expect(estadosPosibles("PUBLICADA", true)).toEqual(["PUBLICADA"]);
  });

  it("hay cambios si cambia el estado o el conjunto de categorias, no su orden", () => {
    const sedes = h({ key: "consultar_sedes", categories: ["SEDES", "OTROS"] });

    expect(hayCambios(sedes, { status: "PUBLICADA", categories: ["OTROS", "SEDES"] })).toBe(false);
    expect(hayCambios(sedes, { status: "RETIRADA", categories: ["OTROS", "SEDES"] })).toBe(true);
    expect(hayCambios(sedes, { status: "PUBLICADA", categories: ["SEDES"] })).toBe(true);
  });

  it("los modulos se nombran como en la ficha del negocio", () => {
    expect(nombreDelModulo("RESERVATIONS")).toBe("Reservas de mesa");
    expect(nombreDelModulo("VACANCIES")).toBe("Trabaja con nosotros");
  });

  it("cuenta las de cada clase", () => {
    const n = conteo([
      h({ key: "a" }),
      h({ key: "b", status: "SIN_PUBLICAR", warnings: ["SIN_DECIDIR"] }),
      h({ key: "c", status: "RETIRADA" }),
      h({ key: "d", status: null, teamOnly: true, publishable: false }),
    ]);

    expect(n).toEqual({ publicadas: 1, sinPublicar: 1, retiradas: 1, delEquipo: 1, conAvisos: 1 });
  });
});
