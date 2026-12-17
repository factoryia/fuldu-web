import { describe, expect, it } from "vitest";

import type { SegmentConversation } from "@/types";
import {
  agregarAMano,
  alternarEnElResultado,
  alternarPagina,
  diaLegible,
  estaElegido,
  etiquetasQueCoinciden,
  filtrosIniciales,
  hoyEn,
  idsDeLaPagina,
  lineasDelEnvio,
  mismosFiltros,
  motivoParaNoPreparar,
  problemaDeLaBusquedaDeContactos,
  problemaDeLosFiltros,
  quitarElegido,
  sumarDias,
  totalDePaginas,
  totalElegidos,
  type Eleccion,
  type FiltrosDeSegmento,
} from "./segmentacion";

const base: FiltrosDeSegmento = {
  desde: "2026-10-01",
  hasta: "2026-10-21",
  etiquetas: ["a", "b"],
  coincidencia: "any",
  canal: null,
};

describe("hoyEn y filtrosIniciales", () => {
  it("el dia de hoy es el de Bogota, no el de UTC", () => {
    // 22 de octubre a las 02:00 UTC = 21 de octubre a las 21:00 en Bogota.
    expect(hoyEn("America/Bogota", new Date("2026-10-22T02:00:00Z"))).toBe("2026-10-21");
  });

  it("abre con los ultimos 30 dias contando hoy y sin etiquetas", () => {
    const f = filtrosIniciales("America/Bogota", new Date("2026-10-22T15:00:00Z"));
    expect(f).toEqual({ desde: "2026-09-23", hasta: "2026-10-22", etiquetas: [], coincidencia: "any", canal: null });
  });

  it("sumarDias cruza meses y anos sin depender de la zona", () => {
    expect(sumarDias("2026-03-01", -1)).toBe("2026-02-28");
    expect(sumarDias("2026-12-31", 1)).toBe("2027-01-01");
  });
});

describe("problemaDeLosFiltros", () => {
  it("pide las dos fechas", () => {
    expect(problemaDeLosFiltros({ ...base, desde: "" })).toMatch(/fecha inicial y la final/);
    expect(problemaDeLosFiltros({ ...base, hasta: "" })).toMatch(/fecha inicial y la final/);
  });

  it("no deja la inicial despues de la final; el mismo dia si", () => {
    expect(problemaDeLosFiltros({ ...base, desde: "2026-10-22" })).toMatch(/posterior/);
    expect(problemaDeLosFiltros({ ...base, desde: "2026-10-21" })).toBeNull();
  });

  it("sin etiquetas no se busca", () => {
    expect(problemaDeLosFiltros({ ...base, etiquetas: [] })).toMatch(/al menos una etiqueta/);
  });

  it("con todo, nada que objetar", () => {
    expect(problemaDeLosFiltros(base)).toBeNull();
  });
});

describe("mismosFiltros", () => {
  it("el orden de las etiquetas no importa", () => {
    expect(mismosFiltros(base, { ...base, etiquetas: ["b", "a"] })).toBe(true);
  });

  it("cambiar una fecha, una etiqueta o el numero es otra busqueda", () => {
    expect(mismosFiltros(base, { ...base, hasta: "2026-10-20" })).toBe(false);
    expect(mismosFiltros(base, { ...base, etiquetas: ["a"] })).toBe(false);
    expect(mismosFiltros(base, { ...base, etiquetas: ["a", "c"] })).toBe(false);
    expect(mismosFiltros(base, { ...base, canal: "x" })).toBe(false);
  });

  it("cualquiera o todas solo cuenta con dos o mas etiquetas", () => {
    expect(mismosFiltros(base, { ...base, coincidencia: "all" })).toBe(false);
    const una = { ...base, etiquetas: ["a"] };
    expect(mismosFiltros(una, { ...una, coincidencia: "all" })).toBe(true);
  });
});

describe("paginas", () => {
  const ids = Array.from({ length: 53 }, (_, i) => `id-${i}`);

  it("corta los ids por pagina, y la ultima puede ir incompleta", () => {
    expect(idsDeLaPagina(ids, 1, 25)).toEqual(ids.slice(0, 25));
    expect(idsDeLaPagina(ids, 3, 25)).toEqual(["id-50", "id-51", "id-52"]);
    expect(totalDePaginas(53, 25)).toBe(3);
    expect(totalDePaginas(0, 25)).toBe(1);
  });
});

describe("lo que se ensena", () => {
  it("las etiquetas que hicieron aparecer el chat", () => {
    const fila = {
      tags: [
        { id: "a", name: "Lead", color: "#000" },
        { id: "z", name: "Otra", color: "#000" },
      ],
    };
    expect(etiquetasQueCoinciden(fila, ["a", "b"]).map((t) => t.id)).toEqual(["a"]);
  });

  it("un dia AAAA-MM-DD no se corre al anterior por la zona del navegador", () => {
    expect(diaLegible("2026-10-01")).toMatch(/^1 oct 2026$/);
  });
});

// ===================================================== agregados a mano

const CANAL_1 = { id: "ch-1", number: "+573212341289" };
const CANAL_2 = { id: "ch-2", number: "+573188463958" };

function chat(id: string, canal = CANAL_1): SegmentConversation {
  return { id, name: id, phone: null, status: "OPEN", lastInboundAt: null, channel: canal, tags: [] };
}

const vacia: Eleccion = { deLaBusqueda: new Set(), aMano: new Map() };

function con(deLaBusqueda: string[], aMano: SegmentConversation[] = []): Eleccion {
  return { deLaBusqueda: new Set(deLaBusqueda), aMano: new Map(aMano.map((c) => [c.id, c])) };
}

describe("buscar un contacto", () => {
  it("con letras pide 2; sin letras, 3 cifras (lo demas no cuenta)", () => {
    expect(problemaDeLaBusquedaDeContactos("Nu")).toBeNull();
    expect(problemaDeLaBusquedaDeContactos("300")).toBeNull();
    expect(problemaDeLaBusquedaDeContactos("+57 300 123 4567")).toBeNull();
    for (const corto of ["", "   ", "a", "57", "+5 7", "@"]) {
      expect(problemaDeLaBusquedaDeContactos(corto)).toMatch(/al menos 2 letras del nombre o 3 cifras/);
    }
    expect(problemaDeLaBusquedaDeContactos("n".repeat(81))).toMatch(/como mucho 80/);
  });
});

describe("la seleccion del envio: de la busqueda y a mano", () => {
  it("agregar a mano a uno ya elegido de la busqueda lo pasa a los agregados: cuenta una vez", () => {
    const e = agregarAMano(con(["c-1", "c-2"]), chat("c-1"));
    expect([...e.deLaBusqueda]).toEqual(["c-2"]);
    expect([...e.aMano.keys()]).toEqual(["c-1"]);
    expect(totalElegidos(e)).toBe(2);
    expect(agregarAMano(e, chat("c-1"))).toBe(e);
  });

  it("los agregados guardan el orden en que se agregaron", () => {
    const e = agregarAMano(agregarAMano(agregarAMano(vacia, chat("n-3")), chat("n-1")), chat("n-2"));
    expect([...e.aMano.keys()]).toEqual(["n-3", "n-1", "n-2"]);
  });

  it("la casilla de una fila quita al agregado si ya estaba; si no, lo elige de la busqueda", () => {
    const e = con(["c-1"], [chat("n-1")]);
    expect(estaElegido(alternarEnElResultado(e, "n-1"), "n-1")).toBe(false);
    expect([...alternarEnElResultado(e, "c-9").deLaBusqueda]).toEqual(["c-1", "c-9"]);
    expect(quitarElegido(e, "c-1").aMano.size).toBe(1);
    expect(quitarElegido(e, "zz")).toBe(e);
  });

  it("la casilla de la pagina cuenta a los agregados: con todos elegidos los quita; si no, solo suma de la busqueda", () => {
    const e = con(["c-1"], [chat("c-2")]);
    const todos = alternarPagina(e, ["c-1", "c-2"]);
    expect(totalElegidos(todos)).toBe(0);

    const parte = alternarPagina(e, ["c-1", "c-2", "c-3"]);
    expect([...parte.deLaBusqueda].sort()).toEqual(["c-1", "c-3"]);
    expect([...parte.aMano.keys()]).toEqual(["c-2"]);
  });
});

describe("cuando se puede preparar el envio", () => {
  const una = [CANAL_1];
  const dos = [CANAL_1, CANAL_2];

  it("con solo agregados no importa si los filtros cambiaron sin buscar", () => {
    const e = con([], [chat("n-1")]);
    expect(motivoParaNoPreparar({ eleccion: e, desactualizada: true, canales: una, canalDeLaBusqueda: null })).toBeNull();
  });

  it("con elegidos de la busqueda, los filtros cambiados si frenan", () => {
    const e = con(["c-1"], [chat("n-1")]);
    expect(motivoParaNoPreparar({ eleccion: e, desactualizada: true, canales: una, canalDeLaBusqueda: null })).toMatch(
      /busca de nuevo/,
    );
    expect(motivoParaNoPreparar({ eleccion: e, desactualizada: false, canales: una, canalDeLaBusqueda: null })).toBeNull();
  });

  it("cada envio es de un numero: agregados de dos numeros, o de otro que el de la busqueda, frenan", () => {
    expect(
      motivoParaNoPreparar({
        eleccion: con([], [chat("n-1"), chat("n-2", CANAL_2)]),
        desactualizada: false,
        canales: dos,
        canalDeLaBusqueda: null,
      }),
    ).toMatch(/varios numeros/);
    expect(
      motivoParaNoPreparar({
        eleccion: con(["c-1"], [chat("n-2", CANAL_2)]),
        desactualizada: false,
        canales: dos,
        canalDeLaBusqueda: CANAL_1.id,
      }),
    ).toMatch(/^1 chat agregado a mano es de otro numero/);
    expect(
      motivoParaNoPreparar({
        eleccion: con([], [chat("n-2", CANAL_2), chat("n-3", CANAL_2)]),
        desactualizada: false,
        canales: dos,
        canalDeLaBusqueda: null,
      }),
    ).toBeNull();
  });
});

describe("de donde salen los chats, para la revision", () => {
  const nombre = (id: string) => (id === "a" ? "Lead" : undefined);
  const numero = { varios: false, elegido: null };

  it("filtros y agregados", () => {
    expect(lineasDelEnvio(base, 3, 1, nombre, numero)).toEqual([
      "Ultimo mensaje del cliente: 1 oct 2026 al 21 oct 2026",
      "Con cualquiera de las etiquetas: Lead, Etiqueta borrada",
      "Y 1 chat agregado a mano por nombre o numero",
    ]);
  });

  it("sin nada elegido de la busqueda, sus filtros no se nombran", () => {
    expect(lineasDelEnvio(base, 0, 2, nombre, numero)).toEqual([
      "Solo 2 chats agregados a mano por nombre o numero, sin filtros",
    ]);
    expect(lineasDelEnvio(null, 0, 1, nombre, numero)).toEqual([
      "Solo 1 chat agregado a mano por nombre o numero, sin filtros",
    ]);
  });
});

describe("incluir contactos que nunca han escrito (listas importadas)", () => {
  it("cambia el segmento: hay que volver a buscar", () => {
    const base = { desde: "2026-10-01", hasta: "2026-10-30", etiquetas: ["t1"], coincidencia: "any" as const, canal: null };
    expect(mismosFiltros(base, { ...base, sinEntrante: false })).toBe(true);
    expect(mismosFiltros(base, { ...base, sinEntrante: true })).toBe(false);
  });
});
