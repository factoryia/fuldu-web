import { describe, expect, it } from "vitest";

import { comoSeLee, describirCanal, remitenteDelHilo } from "./inbox-canal";

const BUZON_A = { id: "buzon-a", accountRef: "ventas@mvl.co" };
const BUZON_B = { id: "buzon-b", accountRef: "soporte@mvl.co" };

describe("remitenteDelHilo", () => {
  it("10. un hilo del buzon B sale por B aunque A sea el primero de la lista", () => {
    const hilo = { channelId: "buzon-b", channelLabel: "soporte@mvl.co" };

    expect(remitenteDelHilo(hilo, [BUZON_A, BUZON_B])).toEqual({ id: "buzon-b", email: "soporte@mvl.co" });
  });

  it("si el buzon del hilo ya no esta conectado, se muestra igual: el hilo no cambia de buzon", () => {
    const hilo = { channelId: "buzon-b", channelLabel: "soporte@mvl.co" };

    expect(remitenteDelHilo(hilo, [BUZON_A])).toEqual({ id: "buzon-b", email: "soporte@mvl.co" });
  });

  it("un hilo sin canal no tiene remitente: no se elige el primero", () => {
    expect(remitenteDelHilo({ channelId: null, channelLabel: null }, [BUZON_A, BUZON_B])).toBeNull();
  });
});

describe("describirCanal", () => {
  it("nombra el tipo y el numero del hilo, como se lee", () => {
    expect(describirCanal({
      channel: "whatsapp", channelId: "x", channelLabel: "+573118463958", contactRef: "+57300",
    })).toBe("WhatsApp · 311 846 3958");
  });

  it("sin etiqueta queda el tipo, y el correo se reconoce por la direccion", () => {
    expect(describirCanal({ channel: null, channelId: null, channelLabel: null, contactRef: "+57300" }))
        .toBe("WhatsApp");
    expect(describirCanal({ channel: null, channelId: null, channelLabel: null, contactRef: "ana@x.co" }))
        .toBe("Correo");
  });
});

describe("comoSeLee", () => {
  it("agrupa un movil colombiano y deja lo demas tal cual", () => {
    expect(comoSeLee("+573118463958")).toBe("311 846 3958");
    expect(comoSeLee("1340571172463287")).toBe("1340571172463287");
  });
});
