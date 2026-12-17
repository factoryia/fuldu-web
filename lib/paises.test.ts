import { describe, expect, it } from "vitest";

import {
  aE164,
  banderaDe,
  MAX_DIGITOS,
  numeroNacional,
  PAIS_POR_DEFECTO,
  PAISES,
  paisPorCodigo,
  pareceCompleto,
} from "./paises";

/**
 * Componer el numero internacional a partir del selector y el campo.
 *
 * Es la operacion que arregla el fallo: sin indicativo, el numero autorizado
 * en Ajustes no coincide NUNCA con el que entrega WhatsApp, y el asistente
 * deja de contestarle a su dueno sin que nada lo diga.
 */
describe("componer el numero internacional", () => {
  it("Colombia: el indicativo del selector delante del numero", () => {
    expect(aE164("57", "3101234567")).toBe("+573101234567");
  });

  it("otro pais cualquiera: no hay nada de Colombia en el codigo", () => {
    expect(aE164("43", "660123456")).toBe("+43660123456");
    expect(aE164("52", "5512345678")).toBe("+525512345678");
  });

  it("los espacios, guiones y parentesis que escriba la gente no viajan", () => {
    expect(aE164("57", "310 123 4567")).toBe("+573101234567");
    expect(aE164("57", "(310) 123-4567")).toBe("+573101234567");
  });

  it("sin numero no se compone nada, ni siquiera el indicativo suelto", () => {
    // Mandar "+57" a secas seria autorizar un numero que no es de nadie.
    expect(aE164("57", "")).toBe("");
    expect(aE164("57", "   ")).toBe("");
  });
});

describe("el indicativo no se duplica", () => {
  it("pegar el numero completo con indicativo no lo repite", () => {
    // Copiar el numero de WhatsApp y pegarlo es lo normal, y ahi viene el
    // indicativo dentro. Sin esto se mandaba "+57573101234567".
    expect(aE164("57", "+573101234567")).toBe("+573101234567");
    expect(aE164("57", "573101234567")).toBe("+573101234567");
    expect(aE164("57", "+57 310 123 4567")).toBe("+573101234567");
  });

  it("tambien con el indicativo de otro pais elegido", () => {
    expect(aE164("43", "+43660123456")).toBe("+43660123456");
  });

  it("un nacional que empieza por los digitos de su indicativo se conserva", () => {
    // Quitarlo dejaria "1234" y eso ya no es un telefono. Ante la duda se
    // conserva lo que escribio la persona: destrozar el numero es peor que
    // dejarle un indicativo de mas, que ademas se ve en la vista previa.
    expect(numeroNacional("571234", "57")).toBe("571234");
  });
});

describe("validacion", () => {
  it("un numero corto no esta listo para mandar", () => {
    expect(pareceCompleto(aE164("57", "3109"))).toBe(false);
  });

  it("un movil colombiano completo si", () => {
    expect(pareceCompleto(aE164("57", "3101234567"))).toBe(true);
  });

  it("el minimo es el del backend, no uno inventado aqui", () => {
    // Ocho digitos contando el indicativo, igual que AssistantChannel. No se
    // validan longitudes por pais: serian doscientas reglas que mantener y
    // cada una que se quedara corta rechazaria un numero bueno. Que el numero
    // sea el que la persona queria se ve en la vista previa, que ensena
    // exactamente lo que se va a guardar.
    expect(pareceCompleto(aE164("57", "310982"))).toBe(true);
    expect(aE164("57", "310982")).toBe("+57310982");
  });

  it("y uno absurdamente largo tampoco: E.164 llega hasta 15", () => {
    expect(pareceCompleto(aE164("57", "9".repeat(MAX_DIGITOS)))).toBe(false);
  });

  it("sin numero no esta listo", () => {
    expect(pareceCompleto(aE164("57", ""))).toBe(false);
  });
});

describe("la lista de paises", () => {
  it("trae Colombia, y elegido por defecto", () => {
    expect(paisPorCodigo(PAIS_POR_DEFECTO)?.nombre).toBe("Colombia");
    expect(paisPorCodigo("CO")?.indicativo).toBe("57");
  });

  it("y no solo Colombia: hay donde elegir", () => {
    expect(paisPorCodigo("AT")?.indicativo).toBe("43");
    expect(paisPorCodigo("MX")?.indicativo).toBe("52");
    expect(PAISES.length).toBeGreaterThan(150);
  });

  it("todos los indicativos son digitos, sin el mas", () => {
    // Si alguno trajera "+", aE164 escribiria "++57" y el backend guardaria
    // un numero distinto del que se ve en pantalla.
    const raros = PAISES.filter((p) => !/^\d{1,4}$/.test(p.indicativo));
    expect(raros).toEqual([]);
  });

  it("no hay codigos ISO repetidos", () => {
    expect(new Set(PAISES.map((p) => p.codigo)).size).toBe(PAISES.length);
  });

  it("estan en orden alfabetico: es una lista para buscar a ojo", () => {
    const ordenada = [...PAISES].sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
    expect(PAISES.map((p) => p.nombre)).toEqual(ordenada.map((p) => p.nombre));
  });

  it("la bandera sale del codigo ISO, no de una segunda tabla", () => {
    expect(banderaDe("CO")).toBe("\u{1F1E8}\u{1F1F4}");
    expect(banderaDe("AT")).toBe("\u{1F1E6}\u{1F1F9}");
  });
});
