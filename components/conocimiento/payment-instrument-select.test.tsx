import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { KnowledgeDocument, PaymentInstrument } from "@/types";

const clasificar = vi.fn();
vi.mock("@/lib/actions/knowledge", () => ({
  setPaymentInstrumentAction: (...args: unknown[]) => clasificar(...args),
}));

const { PaymentInstrumentSelect } = await import("./payment-instrument-select");

const NEGOCIO = "b0000000-0000-0000-0000-000000000001";

function documento(
  paymentInstrument: PaymentInstrument,
  opciones: { title?: string; sendable?: boolean; looksLikePayment?: boolean } = {},
): KnowledgeDocument {
  return {
    id: "d1",
    title: opciones.title ?? "Documento oficial",
    source: "DOCUMENT",
    status: "INDEXED",
    usable: true,
    chunkCount: 1,
    failureReason: null,
    sendable: opciones.sendable ?? true,
    sendDescription: null,
    hasFile: true,
    quotable: true,
    agentId: null,
    createdAt: "2026-11-30T10:00:00Z",
    indexedAt: "2026-11-30T10:00:05Z",
    paymentInstrument,
    looksLikePayment: opciones.looksLikePayment ?? false,
  };
}

const selector = () => screen.getByLabelText(/sirve para pagar/) as HTMLSelectElement;

beforeEach(() => {
  clasificar.mockReset();
});

afterEach(() => {
  cleanup();
});

/** Conocimiento: si un documento sirve para pagar (cierre definitivo de residuales, CTF-03). */
describe("PaymentInstrumentSelect", () => {
  it("ofrece las tres clasificaciones y marca la actual", () => {
    render(<PaymentInstrumentSelect businessId={NEGOCIO} document={documento("COBRO")} />);
    expect(Array.from(selector().options).map((o) => o.value)).toEqual([
      "SIN_CLASIFICAR",
      "GENERAL",
      "COBRO",
    ]);
    expect(selector().value).toBe("COBRO");
    expect(screen.getByText(/Solo se envia cuando el cliente quiere pagar/)).toBeTruthy();
  });

  it("guarda la clasificacion elegida", async () => {
    clasificar.mockResolvedValue({ ok: true });
    render(<PaymentInstrumentSelect businessId={NEGOCIO} document={documento("SIN_CLASIFICAR")} />);

    fireEvent.change(selector(), { target: { value: "COBRO" } });
    await waitFor(() => expect(clasificar).toHaveBeenCalledWith(NEGOCIO, "d1", "COBRO"));

    fireEvent.change(selector(), { target: { value: "GENERAL" } });
    await waitFor(() => expect(clasificar).toHaveBeenLastCalledWith(NEGOCIO, "d1", "GENERAL"));
  });

  it("avisa que un enviable sin clasificar que parece de pago se protege igual", () => {
    render(
      <PaymentInstrumentSelect
        businessId={NEGOCIO}
        document={documento("SIN_CLASIFICAR", { title: "QR y metodo de pagos", looksLikePayment: true })}
      />,
    );
    expect(screen.getByText(/Parece de pago: se protege como de cobro/)).toBeTruthy();
  });

  it("pide clasificar un enviable con nombre generico", () => {
    render(<PaymentInstrumentSelect businessId={NEGOCIO} document={documento("SIN_CLASIFICAR")} />);
    expect(screen.getByText(/Clasificalo: si contiene datos para pagar/)).toBeTruthy();
  });

  it("no avisa en uno que no se puede enviar", () => {
    render(
      <PaymentInstrumentSelect
        businessId={NEGOCIO}
        document={documento("SIN_CLASIFICAR", { sendable: false })}
      />,
    );
    expect(screen.queryByText(/Clasificalo/)).toBeNull();
  });

  it("muestra el error del backend", async () => {
    clasificar.mockResolvedValue({ ok: false, message: "Ese documento no existe." });
    render(<PaymentInstrumentSelect businessId={NEGOCIO} document={documento("GENERAL")} />);
    fireEvent.change(selector(), { target: { value: "COBRO" } });
    await waitFor(() => expect(screen.getByText("Ese documento no existe.")).toBeTruthy());
  });
});
