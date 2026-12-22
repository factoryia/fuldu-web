import { describe, expect, it } from "vitest";

import {
  conversationHref,
  enPruebas,
  estadoDe,
  inboxHref,
  inboxListHref,
  inboxQuery,
} from "./inbox-nav";

/**
 * El contexto de la bandeja en la URL.
 *
 * Dos cosas: que cada eje -estado, etiqueta, canal, numero, busqueda- viaje en
 * su propio parametro y ninguno se pierda al cambiar otro, y que el contexto
 * entero acompane al hilo que se abre.
 *
 * El estado tiene parametro propio desde que se descubrio que elegir una
 * etiqueta desde Archivados devolvia a la bandeja: `?filtro=` llevaba las dos
 * cosas y la etiqueta pisaba a `archivadas`.
 */

/** Los `searchParams` como los ve el cliente. */
function url(query: string) {
  return new URLSearchParams(query);
}

describe("estadoDe", () => {
  it("sin nada en la URL se mira la bandeja", () => {
    expect(estadoDe(url(""))).toBe("abiertas");
    expect(estadoDe(undefined)).toBe("abiertas");
  });

  it("estado=archivadas es Archivados, con etiqueta o sin ella", () => {
    expect(estadoDe(url("estado=archivadas"))).toBe("archivadas");
    expect(estadoDe(url("estado=archivadas&filtro=t-lead"))).toBe("archivadas");
  });

  it("una etiqueta sola no saca de la bandeja", () => {
    expect(estadoDe(url("filtro=t-lead"))).toBe("abiertas");
  });

  it("el ?filtro=archivadas de antes sigue abriendo Archivados", () => {
    // Enlaces guardados y el historial de quien ya estaba dentro.
    expect(estadoDe(url("filtro=archivadas"))).toBe("archivadas");
    expect(estadoDe(url("filtro=archivadas&canal=gmail"))).toBe("archivadas");
  });

  it("un estado inventado es la bandeja, no una pantalla que no existe", () => {
    expect(estadoDe(url("estado=lo-que-sea"))).toBe("abiertas");
  });

  it("lee igual el searchParams que el App Router pasa a las paginas", () => {
    expect(estadoDe({ estado: "archivadas" })).toBe("archivadas");
    // Repetido en la URL: la lista solo entiende uno.
    expect(estadoDe({ estado: ["archivadas", "abiertas"] })).toBe("archivadas");
    expect(estadoDe({ filtro: "t-lead" })).toBe("abiertas");
  });
});

describe("inboxListHref", () => {
  it("sin contexto es /inbox a secas", () => {
    expect(inboxListHref({})).toBe("/inbox");
    expect(inboxListHref({ estado: undefined, filtro: undefined })).toBe("/inbox");
  });

  it("Archivados con etiqueta es expresable: son dos parametros", () => {
    expect(inboxListHref({ estado: "archivadas", filtro: "t-lead" })).toBe(
      "/inbox?estado=archivadas&filtro=t-lead",
    );
  });

  it("lleva todos los ejes que se le den", () => {
    const u = new URL(
      inboxListHref({
        estado: "archivadas",
        filtro: "t-lead",
        canal: "gmail",
        numero: "c-1",
        q: "ana",
      }),
      "http://local",
    );

    expect(u.searchParams.get("estado")).toBe("archivadas");
    expect(u.searchParams.get("filtro")).toBe("t-lead");
    expect(u.searchParams.get("canal")).toBe("gmail");
    expect(u.searchParams.get("numero")).toBe("c-1");
    expect(u.searchParams.get("q")).toBe("ana");
  });
});

describe("el contexto viaja con el hilo", () => {
  it("abrir una conversacion desde Archivados + etiqueta conserva las dos cosas", () => {
    const params = url("estado=archivadas&filtro=t-lead");

    expect(conversationHref("h-1", params)).toBe(
      "/inbox/h-1?estado=archivadas&filtro=t-lead",
    );
    expect(inboxHref(params)).toBe("/inbox?estado=archivadas&filtro=t-lead");
  });

  it("un chat de prueba se abre sin salir de Pruebas", () => {
    expect(conversationHref("h-1", url("pruebas=1"))).toBe("/inbox/h-1?pruebas=1");
    expect(enPruebas(url("pruebas=1"))).toBe(true);
    expect(enPruebas(url("pruebas=otra"))).toBe(false);
    expect(enPruebas(url(""))).toBe(false);
  });

  it("sin contexto no se anade nada", () => {
    expect(conversationHref("h-1", url(""))).toBe("/inbox/h-1");
    expect(inboxQuery(url(""))).toBe("");
  });

  it("lo que no describe la lista no viaja", () => {
    expect(inboxQuery(url("estado=archivadas&otra=cosa"))).toBe("?estado=archivadas");
  });
});
