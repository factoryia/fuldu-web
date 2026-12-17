import { describe, expect, it } from "vitest";

import {
  cambioDe,
  contactoDeSugerencia,
  estadoDeSugerencia,
  hablaDeMontos,
  modoDe,
  viaDe,
} from "./tipos-de-cliente";

describe("tipos de cliente: textos y avisos", () => {
  it("el aviso de montos salta con dinero o cantidades", () => {
    expect(hablaDeMontos("Quien gaste $2.000.000 en un pedido")).toBe(true);
    expect(hablaDeMontos("Compras de 5 millones o mas")).toBe(true);
    expect(hablaDeMontos("Mas de 12 unidades por pedido")).toBe(true);
    expect(hablaDeMontos("Segun el monto de sus compras")).toBe(true);
    expect(hablaDeMontos("Por el valor del pedido")).toBe(true);
  });

  it("y no salta con una relacion comercial", () => {
    expect(
      hablaDeMontos(
        "Cliente que mantiene una relacion de distribucion o reventa y cumplio los requisitos de autorizacion mayorista.",
      ),
    ).toBe(false);
    expect(hablaDeMontos("Reconocido formalmente como distribuidor, verificable con informacion comercial.")).toBe(
      false,
    );
  });

  it("el modo ausente es manual", () => {
    expect(modoDe({})).toBe("OFF");
    expect(modoDe({ mode: "SUGGEST" })).toBe("SUGGEST");
  });

  it("la via y el cambio en palabras", () => {
    expect(viaDe({ origin: "MANUAL", status: "APPLIED" })).toBe("Asignacion manual");
    expect(viaDe({ origin: "IMPORT", status: "APPLIED" })).toBe("Importacion de Excel");
    expect(viaDe({ origin: "AI", status: "PROPOSED" })).toBe("Sugerencia de la IA (pendiente)");
    expect(cambioDe({ from: null, to: { id: "t", name: "Mayorista" } })).toBe("Sin tipo → Mayorista");
    expect(cambioDe({ from: { id: "t", name: "Mayorista" }, to: null })).toBe("Mayorista → Sin tipo");
  });

  it("las sugerencias de la IA dicen como terminaron", () => {
    expect(viaDe({ origin: "AI", status: "APPLIED" })).toBe("Sugerencia de la IA aprobada");
    expect(viaDe({ origin: "AI", status: "REJECTED" })).toBe("Sugerencia de la IA rechazada");
    expect(viaDe({ origin: "AI", status: "WITHDRAWN" })).toBe("Sugerencia de la IA retirada");
    expect(estadoDeSugerencia({ status: "PROPOSED", obsolete: null })).toBe("Pendiente");
    expect(estadoDeSugerencia({ status: "PROPOSED", obsolete: "El tipo cambio" })).toBe("Obsoleta");
    expect(estadoDeSugerencia({ status: "WITHDRAWN", obsolete: null })).toBe("Retirada");
  });

  it("a quien se refiere una sugerencia: cliente, contacto o telefono del canal", () => {
    expect(contactoDeSugerencia({ customerName: "Laura Gomez", contactName: "Lau", contactPhone: "57300" })).toBe(
      "Laura Gomez",
    );
    expect(contactoDeSugerencia({ customerName: null, contactName: "Lau", contactPhone: "57300" })).toBe("Lau");
    expect(contactoDeSugerencia({ customerName: null, contactName: null, contactPhone: "573001112233" })).toBe(
      "+573001112233",
    );
  });
});
