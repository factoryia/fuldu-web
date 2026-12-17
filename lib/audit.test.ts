import { describe, expect, it } from "vitest";

import type { AuditEvent } from "@/types";

import { cambiosLegibles, describir, etiquetaDeAccion, etiquetaDeEntidad } from "./audit";

/**
 * Como se leen en /ajustes/registro los eventos de los numeros del asistente.
 *
 * El backend nunca manda texto para el usuario: manda la accion, el actor, el
 * recurso y un resumen corto. La frase se arma aqui, y si falta la entrada la
 * pantalla ensena el nombre del enum en crudo. Estas cuatro son ademas el
 * unico sitio donde queda escrito de que numero se hablaba cuando se revoca,
 * porque para entonces la fila ya no existe.
 */
function evento(action: string, summary: string | null): AuditEvent {
  return {
    id: "e1",
    action,
    module: "CONFIGURACION",
    actorType: "USUARIO",
    actorUserId: "u1",
    actorName: "Mauricio",
    actorEmail: "dueno@mvl.com",
    actorRef: null,
    entityType: "ASSISTANT_CHANNEL",
    entityId: "c1",
    summary,
    ip: "190.0.0.1",
    userAgent: null,
    occurredAt: "2026-09-17T15:00:00Z",
  };
}

const ACCIONES = [
  "ASSISTANT_CHANNEL_AUTHORIZED",
  "ASSISTANT_CHANNEL_SUSPENDED",
  "ASSISTANT_CHANNEL_REACTIVATED",
  "ASSISTANT_CHANNEL_REVOKED",
];

describe("los numeros del asistente en el registro", () => {
  it("cada accion tiene su nombre, y no el del enum en crudo", () => {
    for (const accion of ACCIONES) {
      const etiqueta = etiquetaDeAccion(accion);
      expect(etiqueta).not.toContain("ASSISTANT_CHANNEL");
      expect(etiqueta).not.toBe(accion);
    }
  });

  it("las cuatro se distinguen entre si al leerlas", () => {
    const etiquetas = ACCIONES.map(etiquetaDeAccion);
    expect(new Set(etiquetas).size).toBe(4);
  });

  it("la frase dice quien, que hizo y sobre que numero", () => {
    expect(describir(evento("ASSISTANT_CHANNEL_AUTHORIZED", "+573001234567 (Mauricio)")))
      .toBe("Mauricio autorizo a hablar con el asistente: +573001234567 (Mauricio)");
  });

  it("al revocar, el numero sigue leyendose: es lo unico que queda de el", () => {
    const frase = describir(evento("ASSISTANT_CHANNEL_REVOKED", "+573001234567"));

    expect(frase).toContain("+573001234567");
    expect(frase).toContain("quito el acceso");
  });

  it("suspender y reactivar no se cuentan igual", () => {
    const suspendido = describir(evento("ASSISTANT_CHANNEL_SUSPENDED", "+573001234567"));
    const reactivado = describir(evento("ASSISTANT_CHANNEL_REACTIVATED", "+573001234567"));

    expect(suspendido).not.toBe(reactivado);
    expect(suspendido).toContain("suspendio");
  });

  it("un evento sin resumen no deja la frase a medias", () => {
    // No deberia pasar -el backend siempre manda el telefono- pero un evento
    // viejo o recortado no puede dejar la pantalla diciendo "autorizo a:".
    const frase = describir(evento("ASSISTANT_CHANNEL_AUTHORIZED", null));

    expect(frase).toContain("un numero de WhatsApp");
  });

  it("el recurso se llama por su nombre, no ASSISTANT_CHANNEL", () => {
    expect(etiquetaDeEntidad("ASSISTANT_CHANNEL")).toBe("Numero del asistente");
  });
});

describe("las herramientas del asistente en el registro", () => {
  /**
   * Este evento queda sobre el NEGOCIO y no sobre un recurso propio: la
   * configuracion no es una fila que se pueda abrir, es un ajuste del negocio,
   * igual que el cierre automatico.
   */
  function cambio(resumen: string): AuditEvent {
    return {
      ...evento("ASSISTANT_TOOLS_CHANGED", resumen),
      entityType: "BUSINESS",
      entityId: "b1",
    };
  }

  it("no se lee el nombre del enum en crudo", () => {
    const etiqueta = etiquetaDeAccion("ASSISTANT_TOOLS_CHANGED");

    expect(etiqueta).not.toContain("ASSISTANT_TOOLS");
    expect(etiqueta).not.toBe("ASSISTANT_TOOLS_CHANGED");
  });

  it("la frase dice quien, y cual herramienta quedo como", () => {
    const frase = describir(
      cambio("Leer el correo del negocio (consultar_correo) queda deshabilitada"),
    );

    expect(frase).toBe(
      "Mauricio cambio las herramientas del asistente: "
        + "Leer el correo del negocio (consultar_correo) queda deshabilitada",
    );
  });

  it("encender y apagar se distinguen al leerlas", () => {
    const apagada = describir(cambio("Leer el correo (consultar_correo) queda deshabilitada"));
    const encendida = describir(cambio("Leer el correo (consultar_correo) queda habilitada"));

    expect(apagada).not.toBe(encendida);
    expect(apagada).toContain("deshabilitada");
    expect(encendida).toContain("queda habilitada");
  });

  it("un evento sin resumen no deja la frase a medias", () => {
    expect(describir(cambio(null as unknown as string))).toContain("una herramienta");
  });
});

describe("el resumen diario del asistente en el registro", () => {
  function guardado(summary: string | null): AuditEvent {
    return { ...evento("DAILY_SUMMARY_SETTINGS_CHANGED", summary), entityType: "BUSINESS" };
  }

  const SIN_CAMBIOS =
    "resumen diario: true -> true; hora: 18:00 -> 18:00; destinatarios: Mauricio (+573001111111) -> Mauricio (+573001111111)";

  it("tiene su nombre, y no el del enum en crudo", () => {
    expect(etiquetaDeAccion("DAILY_SUMMARY_SETTINGS_CHANGED")).toBe("Cambio en el resumen diario");
  });

  it("encenderlo y apagarlo se cuentan distinto", () => {
    expect(describir(guardado("resumen diario: false -> true; hora: 18:00 -> 18:00"))).toBe(
      "Mauricio activo el resumen diario del asistente",
    );
    expect(describir(guardado("resumen diario: true -> false; hora: 18:00 -> 18:00"))).toBe(
      "Mauricio desactivo el resumen diario del asistente",
    );
  });

  it("si solo cambio la hora, dice de cual a cual", () => {
    expect(describir(guardado("resumen diario: true -> true; hora: 18:00 -> 19:30"))).toBe(
      "Mauricio cambio la hora del resumen diario de 18:00 a 19:30",
    );
  });

  it("si solo cambiaron los destinatarios, lo dice", () => {
    expect(
      describir(
        guardado(
          "resumen diario: true -> true; hora: 18:00 -> 18:00; "
            + "destinatarios: ninguno -> Mauricio (+573001111111), +573003333333",
        ),
      ),
    ).toBe("Mauricio cambio quien recibe el resumen diario");
  });

  it("guardar sin cambiar nada, o sin resumen, no deja la frase a medias", () => {
    expect(describir(guardado(SIN_CAMBIOS))).toBe(
      "Mauricio guardo la configuracion del resumen diario",
    );
    expect(describir(guardado(null))).toBe("Mauricio guardo la configuracion del resumen diario");
  });

  it("si solo marcaron o desmarcaron a alguien, lo dice; a quien y su id quedan en el detalle", () => {
    const resumen =
      SIN_CAMBIOS
      + "; preguntar con plantilla a Mauricio (+573001111111) [id 8b0e2c1a-1f4e-4b7a-9c2d-0e1f2a3b4c5d]: no -> si";

    expect(describir(guardado(resumen))).toBe(
      "Mauricio cambio a quien se le pregunta por plantilla si quiere el resumen diario",
    );
    expect(cambiosLegibles(resumen).at(-1)).toEqual({
      campo: "preguntar con plantilla a Mauricio (+573001111111) [id 8b0e2c1a-1f4e-4b7a-9c2d-0e1f2a3b4c5d]",
      antes: "no",
      despues: "si",
    });
  });

  it("si cambio la plantilla del negocio, lo dice; cual y de que cuenta quedan en el detalle", () => {
    const resumen =
      "plantilla fuera de la ventana: ninguna -> resumen_diario (es_CO) de la cuenta 1029384756";

    expect(describir(guardado(resumen))).toBe(
      "Mauricio cambio la plantilla con la que se pregunta si quieren el resumen diario",
    );
    expect(cambiosLegibles(resumen)).toEqual([
      {
        campo: "plantilla fuera de la ventana",
        antes: "ninguna",
        despues: "resumen_diario (es_CO) de la cuenta 1029384756",
      },
    ]);
  });

  it("si cambiaron los destinatarios y quien participa, manda lo de los destinatarios", () => {
    expect(
      describir(
        guardado(
          "resumen diario: true -> true; hora: 18:00 -> 18:00; "
            + "destinatarios: ninguno -> Mauricio (+573001111111); "
            + "preguntar con plantilla a Mauricio (+573001111111) [id x]: no -> si",
        ),
      ),
    ).toBe("Mauricio cambio quien recibe el resumen diario");
  });
});

describe("lo que hizo el envio del resumen diario en el registro", () => {
  function delSistema(action: string, summary: string | null): AuditEvent {
    return {
      ...evento(action, summary),
      module: "CONVERSACIONES",
      actorType: "SISTEMA",
      actorUserId: null,
      actorName: "Resumen diario del asistente",
      actorEmail: null,
      actorRef: "resumen-diario",
      entityType: "BUSINESS",
    };
  }

  it("cada accion tiene su nombre, y no el del enum en crudo", () => {
    expect(etiquetaDeAccion("DAILY_SUMMARY_GENERATED")).toBe("Resumen diario generado");
    expect(etiquetaDeAccion("DAILY_SUMMARY_SENT")).toBe("Resumen diario enviado");
    expect(etiquetaDeAccion("DAILY_SUMMARY_FAILED")).toBe("Fallo en el resumen diario");
    expect(etiquetaDeAccion("DAILY_SUMMARY_SKIPPED_NO_SOURCES")).toBe("Resumen diario sin informacion");
    expect(etiquetaDeAccion("DAILY_SUMMARY_SKIPPED_NO_RECIPIENTS")).toBe("Resumen diario sin destinatarios");
  });

  it("lo firma el sistema, en una frase que se entiende", () => {
    expect(describir(delSistema("DAILY_SUMMARY_SENT", "Resumen del 2026-10-01 enviado a Mauricio."))).toBe(
      "El sistema envio el resumen diario",
    );
    expect(describir(delSistema("DAILY_SUMMARY_FAILED", "Resumen del 2026-10-01 (etapa: envio): x"))).toBe(
      "El sistema no pudo enviar el resumen diario",
    );
    expect(describir(delSistema("DAILY_SUMMARY_SKIPPED_NO_RECIPIENTS", null))).toBe(
      "El sistema no envio el resumen diario: no hay destinatarios activos",
    );
  });

  it("la plantilla de fuera de la ventana tiene su nombre y su frase, salga o no", () => {
    expect(etiquetaDeAccion("DAILY_SUMMARY_TEMPLATE_SENT")).toBe("Resumen diario: plantilla enviada");
    expect(etiquetaDeAccion("DAILY_SUMMARY_TEMPLATE_FAILED")).toBe("Resumen diario: plantilla no enviada");
    expect(
      describir(
        delSistema(
          "DAILY_SUMMARY_TEMPLATE_SENT",
          "Resumen del 2026-10-01, plantilla resumen_diario (es_CO): enviada a Mauricio (+573001111111).",
        ),
      ),
    ).toBe("El sistema pregunto por WhatsApp si quieren el resumen diario");
    expect(describir(delSistema("DAILY_SUMMARY_TEMPLATE_FAILED", null))).toBe(
      "El sistema no pudo preguntar por WhatsApp si quieren el resumen diario",
    );
  });

  it("la respuesta a la plantilla: confirmada, rechazada, vencida o sin entregar", () => {
    expect(etiquetaDeAccion("DAILY_SUMMARY_CONFIRMATION_RECEIVED")).toBe("Resumen diario: confirmado");
    expect(etiquetaDeAccion("DAILY_SUMMARY_DECLINED")).toBe("Resumen diario: no lo quisieron");
    expect(etiquetaDeAccion("DAILY_SUMMARY_REQUEST_EXPIRED")).toBe("Resumen diario: pregunta vencida");
    expect(etiquetaDeAccion("DAILY_SUMMARY_DELIVERY_FAILED")).toBe("Resumen diario: no se pudo entregar");
    expect(
      describir(
        delSistema(
          "DAILY_SUMMARY_CONFIRMATION_RECEIVED",
          'Resumen del 2026-10-01: Mauricio (+573001111111) confirmo que lo quiere ("Sí").',
        ),
      ),
    ).toBe("El sistema recibio la confirmacion del resumen diario");
    expect(describir(delSistema("DAILY_SUMMARY_DECLINED", null))).toBe(
      "El sistema anoto que no quieren el resumen diario",
    );
    expect(describir(delSistema("DAILY_SUMMARY_REQUEST_EXPIRED", null))).toBe(
      "El sistema dio por vencida la pregunta del resumen diario",
    );
    expect(describir(delSistema("DAILY_SUMMARY_DELIVERY_FAILED", null))).toBe(
      "El sistema no pudo entregar el resumen diario que confirmaron",
    );
  });

  it("la pregunta que Meta no entrego no se confunde con una vencida, y la que se repite tiene su nombre", () => {
    expect(etiquetaDeAccion("DAILY_SUMMARY_QUESTION_UNDELIVERED")).toBe("Resumen diario: pregunta no entregada");
    expect(etiquetaDeAccion("DAILY_SUMMARY_QUESTION_REOFFERED")).toBe("Resumen diario: pregunta repetida");
    expect(describir(delSistema("DAILY_SUMMARY_QUESTION_UNDELIVERED", null))).toBe(
      "El sistema anoto que Meta no entrego la pregunta del resumen diario",
    );
    expect(describir(delSistema("DAILY_SUMMARY_QUESTION_REOFFERED", null))).toBe(
      "El sistema volvio a preguntar por mensaje normal si quieren el resumen diario",
    );
  });
});

describe("la prioridad del resumen diario en el registro", () => {
  function guardado(summary: string | null): AuditEvent {
    return { ...evento("DAILY_SUMMARY_PRIORITY_CHANGED", summary), entityType: "BUSINESS" };
  }

  it("tiene su nombre, y no el del enum en crudo", () => {
    expect(etiquetaDeAccion("DAILY_SUMMARY_PRIORITY_CHANGED")).toBe(
      "Cambio en la prioridad del resumen diario",
    );
  });

  it("si cambio, lo dice; el detalle trae el orden de antes y el de ahora", () => {
    const resumen =
      "orden: Agenda (AGENDA), PQRS (PQRS) -> PQRS (PQRS), Agenda (AGENDA)";

    expect(describir(guardado(resumen))).toBe(
      "Mauricio cambio el orden en que el resumen diario usa la informacion",
    );
    expect(cambiosLegibles(resumen)).toEqual([
      { campo: "orden", antes: "Agenda (AGENDA), PQRS (PQRS)", despues: "PQRS (PQRS), Agenda (AGENDA)" },
    ]);
  });

  it("guardar sin cambiar nada, o sin resumen, no deja la frase a medias", () => {
    expect(describir(guardado("orden: ninguna -> ninguna"))).toBe(
      "Mauricio guardo el orden en que el resumen diario usa la informacion",
    );
    expect(describir(guardado(null))).toBe(
      "Mauricio guardo el orden en que el resumen diario usa la informacion",
    );
  });
});

describe("la informacion del resumen diario en el registro", () => {
  function guardado(summary: string | null): AuditEvent {
    return { ...evento("DAILY_SUMMARY_SOURCES_CHANGED", summary), entityType: "BUSINESS" };
  }

  it("tiene su nombre, y no el del enum en crudo", () => {
    expect(etiquetaDeAccion("DAILY_SUMMARY_SOURCES_CHANGED")).toBe(
      "Cambio en la informacion del resumen diario",
    );
  });

  it("si cambio, lo dice; el detalle trae las de antes y las de ahora", () => {
    expect(
      describir(guardado("fuentes: ninguna -> Agenda (AGENDA), Notas internas (NOTES)")),
    ).toBe("Mauricio cambio la informacion que puede usar el resumen diario");
    expect(cambiosLegibles("fuentes: Agenda (AGENDA) -> Notas internas (NOTES), PQRS (PQRS)"))
      .toEqual([
        {
          campo: "fuentes",
          antes: "Agenda (AGENDA)",
          despues: "Notas internas (NOTES), PQRS (PQRS)",
        },
      ]);
  });

  it("guardar sin cambiar nada, o sin resumen, no deja la frase a medias", () => {
    expect(describir(guardado("fuentes: Agenda (AGENDA) -> Agenda (AGENDA)"))).toBe(
      "Mauricio guardo la informacion que puede usar el resumen diario",
    );
    expect(describir(guardado(null))).toBe(
      "Mauricio guardo la informacion que puede usar el resumen diario",
    );
  });
});
