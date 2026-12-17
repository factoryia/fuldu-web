import { describe, expect, it } from "vitest";

import {
  ESTADO_DE_ENVIO,
  ESTADO_DE_PERMISO,
  MOTIVO,
  ORIGEN_DEL_CAMBIO,
  accionesDeExclusion,
  esPosibleBaja,
  esperaRevision,
  etiqueta,
  validarConfiguracion,
  validarTextos,
  type ConfiguracionDelFormulario,
  type TextosDelFormulario,
} from "./automatizacion";

const config: ConfiguracionDelFormulario = {
  templateName: "seguimiento_cp",
  templateLanguage: "es_CO",
  bodyParam: "NONE",
  nameFallback: "",
  optOutButtonIndex: "",
  firstSendAt: "19:30",
  followUpAt: "08:00",
  requiredTags: ["t1"],
  reservedTag: "t2",
  agentId: "a1",
};

const textos: TextosDelFormulario = {
  questionText: "Podemos escribirte para el seguimiento de tu plan?",
  yesLabel: "Si, acepto",
  noLabel: "No, gracias",
  ackYes: "Listo",
  ackNo: "Entendido",
  optOutAck: "No te escribiremos mas",
  validityDays: "365",
  askExpiryDays: "7",
  legalReference: "",
};

describe("validarConfiguracion", () => {
  it("acepta una configuracion completa", () => {
    expect(validarConfiguracion(config)).toEqual({});
  });

  it("exige el respaldo del nombre si la plantilla lo lleva", () => {
    expect(validarConfiguracion({ ...config, bodyParam: "CONTACT_NAME" }).nameFallback).toBeTruthy();
  });

  it("no deja que la reservada sea tambien exigida", () => {
    expect(validarConfiguracion({ ...config, requiredTags: ["t2"] }).requiredTags).toBeTruthy();
  });

  it("valida las horas y el boton de baja", () => {
    const e = validarConfiguracion({ ...config, firstSendAt: "7:30", followUpAt: "25:00", optOutButtonIndex: "12" });
    expect(e.firstSendAt).toBeTruthy();
    expect(e.followUpAt).toBeTruthy();
    expect(e.optOutButtonIndex).toBeTruthy();
  });
});

describe("validarTextos", () => {
  it("acepta unos textos completos", () => {
    expect(validarTextos(textos)).toEqual({});
  });

  it("un boton tiene hasta 20 caracteres y los dos no pueden ser iguales", () => {
    expect(validarTextos({ ...textos, yesLabel: "Si, acepto que me escriban" }).yesLabel).toBeTruthy();
    expect(validarTextos({ ...textos, noLabel: "Si, acepto" }).noLabel).toBeTruthy();
  });

  it("los plazos tienen limites", () => {
    expect(validarTextos({ ...textos, validityDays: "0" }).validityDays).toBeTruthy();
    expect(validarTextos({ ...textos, askExpiryDays: "31" }).askExpiryDays).toBeTruthy();
  });
});

describe("etiquetas", () => {
  it("traduce lo conocido y deja el codigo crudo si falta", () => {
    expect(etiqueta(ESTADO_DE_ENVIO, "AMBIGUOUS")).toContain("no se reenvia");
    expect(etiqueta(MOTIVO, "RESPONDIO")).toBe("El cliente respondio");
    expect(etiqueta(MOTIVO, "ALGO_NUEVO")).toBe("ALGO_NUEVO");
    expect(etiqueta(MOTIVO, null)).toBe("");
  });

  it("no presenta como entregado lo que solo acepto Meta", () => {
    expect(etiqueta(ESTADO_DE_ENVIO, "ACCEPTED")).toBe("Enviado a Meta");
    expect(etiqueta(ESTADO_DE_ENVIO, "ACCEPTED")).not.toMatch(/entreg/i);
  });

  it("traduce quien retiro un permiso, y cada estado de permiso tiene frase", () => {
    expect(etiqueta(ORIGEN_DEL_CAMBIO, "CONTACT_BUTTON_NO")).toBe("Pulso el boton de no");
    for (const codigo of ["NOT_ASKED_WINDOW", "ASKED", "GRANTED", "DECLINED", "EXPIRED", "REVOKED", "CANCELLED"]) {
      expect(etiqueta(ESTADO_DE_PERMISO, codigo)).not.toBe(codigo);
    }
  });

  it("una sospecha se confirma o se descarta; una baja confirmada solo se revoca", () => {
    expect(accionesDeExclusion({ status: "SUSPECTED" })).toEqual(["confirmar", "descartar"]);
    expect(accionesDeExclusion({ status: "CONFIRMED" })).toEqual(["revocar"]);
    expect(accionesDeExclusion({ status: "REVOKED" })).toEqual([]);
  });
});

describe("lo que espera a una persona", () => {
  it("un envio espera revision si no salio y nadie lo anoto todavia", () => {
    expect(esperaRevision({ status: "REVIEW", reviewedAt: null })).toBe(true);
    expect(esperaRevision({ status: "AMBIGUOUS", reviewedAt: null })).toBe(true);
    expect(esperaRevision({ status: "REVIEW", reviewedAt: "2026-10-14T02:00:00Z" })).toBe(false);
    expect(esperaRevision({ status: "SKIPPED", reviewedAt: null })).toBe(false);
    expect(esperaRevision({ status: "ACCEPTED", reviewedAt: null })).toBe(false);
  });

  it("solo una sospecha es una posible baja por resolver", () => {
    expect(esPosibleBaja({ status: "SUSPECTED" })).toBe(true);
    expect(esPosibleBaja({ status: "CONFIRMED" })).toBe(false);
    expect(esPosibleBaja({ status: "DISMISSED" })).toBe(false);
  });
});
