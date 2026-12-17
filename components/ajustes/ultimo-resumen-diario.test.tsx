import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import type { DailySummaryExecution } from "@/types";

import { UltimoResumenDiario } from "./ultimo-resumen-diario";

afterEach(cleanup);

function ejecucion(cambios: Partial<DailySummaryExecution>): DailySummaryExecution {
  return {
    executionDate: "2026-10-01",
    status: "SENT",
    attempts: 1,
    maxAttempts: 3,
    recipientsTotal: 2,
    recipientsSent: 2,
    lastError: null,
    generatedAt: "2026-10-01T23:00:30Z",
    sentAt: "2026-10-01T23:01:00Z",
    updatedAt: "2026-10-01T23:01:00Z",
    ...cambios,
  };
}

describe("como le fue al ultimo resumen", () => {
  it("sin ninguno todavia, lo dice", () => {
    render(<UltimoResumenDiario ultima={null} />);

    expect(screen.getByText("Todavia no se ha enviado ningun resumen.")).toBeTruthy();
  });

  it("enviado: el dia, el estado y a cuantos les llego", () => {
    render(<UltimoResumenDiario ultima={ejecucion({})} />);

    expect(screen.getByText("Ultimo resumen")).toBeTruthy();
    expect(screen.getByText("Enviado")).toBeTruthy();
    expect(screen.getByText("del 01/10/2026")).toBeTruthy();
    expect(screen.getByText(/^Salio .+ y lo recibieron 2 de 2 numeros\.$/)).toBeTruthy();
    expect(screen.queryByText(/Ultimo error/)).toBeNull();
  });

  it("con errores: cuantos lo recibieron, el intento y el error tal como lo anoto el envio", () => {
    render(
      <UltimoResumenDiario
        ultima={ejecucion({
          status: "FAILED",
          recipientsSent: 1,
          sentAt: null,
          lastError: "1 de 2 lo recibieron. Socio no le ha escrito al asistente en las ultimas 24 horas.",
        })}
      />,
    );

    expect(screen.getByText("Con errores")).toBeTruthy();
    expect(screen.getByText(/Lo recibieron 1 de 2\. Intento 1 de 3/)).toBeTruthy();
    expect(screen.getByText("Ultimo error:")).toBeTruthy();
    expect(screen.getByText(/Socio no le ha escrito al asistente/)).toBeTruthy();
  });

  it("omitido: el motivo, que no es un error", () => {
    render(
      <UltimoResumenDiario
        ultima={ejecucion({
          status: "SKIPPED",
          recipientsTotal: 0,
          recipientsSent: 0,
          sentAt: null,
          lastError: "No hay destinatarios elegidos y activos: el resumen no tiene a quien llegar.",
        })}
      />,
    );

    expect(screen.getByText("No se envio")).toBeTruthy();
    expect(screen.getByText("Motivo:")).toBeTruthy();
    expect(screen.queryByText("Ultimo error:")).toBeNull();
  });

  it("esperando confirmacion: a cuantos les llego y que falta la respuesta, sin error", () => {
    render(
      <UltimoResumenDiario
        ultima={ejecucion({ status: "WAITING_CONFIRMATION", recipientsSent: 1, sentAt: null })}
      />,
    );

    expect(screen.getByText("Esperando confirmacion")).toBeTruthy();
    expect(
      screen.getByText(
        "Lo recibieron 1 de 2. Un numero llevaba mas de 24 horas sin escribirle al asistente: se le pregunto por WhatsApp si lo quiere, y falta que conteste o que le llegue.",
      ),
    ).toBeTruthy();
    expect(screen.queryByText("Ultimo error:")).toBeNull();
  });

  it("terminado sin todos: alguno dijo que no o no contesto; ni enviado a secas ni un error", () => {
    render(<UltimoResumenDiario ultima={ejecucion({ status: "SENT", recipientsSent: 1 })} />);

    expect(screen.getByText("Terminado")).toBeTruthy();
    expect(screen.queryByText("Enviado")).toBeNull();
    expect(
      screen.getByText(
        "Lo recibieron 1 de 2 numeros; los demas contestaron que no, o no contestaron a tiempo, a la pregunta por WhatsApp.",
      ),
    ).toBeTruthy();
    expect(screen.queryByText(/^Salio/)).toBeNull();
  });

  it("esperando confirmacion de todos: no dice que alguien lo recibio", () => {
    render(
      <UltimoResumenDiario
        ultima={ejecucion({ status: "WAITING_CONFIRMATION", recipientsSent: 0, sentAt: null, generatedAt: null })}
      />,
    );

    expect(screen.getByText(/^2 numeros llevaban mas de 24 horas sin escribirle al asistente/)).toBeTruthy();
    expect(screen.queryByText(/Lo recibieron/)).toBeNull();
  });

  it("pregunta no entregada hoy: no dice 'Enviado' ni 'falta que conteste', y dice que se le vuelve a preguntar", () => {
    render(
      <UltimoResumenDiario
        ultima={ejecucion({
          status: "WAITING_CONFIRMATION",
          recipientsTotal: 2,
          recipientsSent: 1,
          sentAt: null,
          questionsUndelivered: 1,
        })}
      />,
    );

    expect(screen.getByText("Pregunta no entregada")).toBeTruthy();
    expect(screen.queryByText("Enviado")).toBeNull();
    expect(
      screen.getByText(
        "Lo recibieron 1 de 2. A 1 numero Meta no le entrego la pregunta por WhatsApp: si le escribe hoy al asistente, se le vuelve a preguntar por mensaje normal.",
      ),
    ).toBeTruthy();
    expect(screen.queryByText(/falta que conteste/)).toBeNull();
  });

  it("mixto: uno lo tiene, a otro no le llego la pregunta y otro todavia no contesta", () => {
    render(
      <UltimoResumenDiario
        ultima={ejecucion({
          status: "WAITING_CONFIRMATION",
          recipientsTotal: 3,
          recipientsSent: 1,
          sentAt: null,
          questionsUndelivered: 1,
        })}
      />,
    );

    expect(
      screen.getByText(
        /^Lo recibieron 1 de 3\. Un numero llevaba mas de 24 horas .* falta que conteste o que le llegue\. A 1 numero Meta no le entrego la pregunta por WhatsApp/,
      ),
    ).toBeTruthy();
  });

  it("con errores por una pregunta que Meta no entrego: no promete que reintentar lo arregle", () => {
    render(
      <UltimoResumenDiario
        ultima={ejecucion({
          status: "FAILED",
          recipientsTotal: 1,
          recipientsSent: 0,
          sentAt: null,
          questionsUndelivered: 1,
          lastError:
            "0 de 1 lo recibieron. Meta no le entrego la pregunta del resumen a Mauricio (...1651): el numero esta en el experimento de mensajes de marketing de WhatsApp (codigo 130472).",
        })}
      />,
    );

    expect(screen.getByText("Con errores")).toBeTruthy();
    expect(
      screen.getByText(
        "Lo recibieron 0 de 1. A 1 numero Meta no le entrego la pregunta por WhatsApp, y volver a mandarla no lo arregla.",
      ),
    ).toBeTruthy();
    expect(screen.queryByText(/se reintenta solo/)).toBeNull();
    expect(screen.getByText(/codigo 130472/)).toBeTruthy();
  });

  it("un backend que todavia no manda questionsUndelivered se ve como antes", () => {
    render(
      <UltimoResumenDiario
        ultima={ejecucion({ status: "WAITING_CONFIRMATION", recipientsSent: 1, sentAt: null })}
      />,
    );

    expect(screen.getByText("Esperando confirmacion")).toBeTruthy();
  });

  it("en marcha: el intento", () => {
    render(<UltimoResumenDiario ultima={ejecucion({ status: "GENERATED", sentAt: null })} />);

    expect(screen.getByText("Enviandose")).toBeTruthy();
    expect(screen.getByText("Intento 1 de 3, en marcha.")).toBeTruthy();
  });
});
