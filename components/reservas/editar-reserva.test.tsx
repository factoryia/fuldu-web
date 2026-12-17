import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import type { DecorationPackage, Reservation } from "@/types";

const editar = vi.fn();
const asignarMesa = vi.fn();
vi.mock("@/lib/actions/reservas", () => ({
  editarReservaAction: (...a: unknown[]) => editar(...a),
  asignarMesaAction: (...a: unknown[]) => asignarMesa(...a),
  resumenDeReservaAction: vi.fn(),
}));
vi.mock("@/lib/toast", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

const { EditarReserva, DetallesDeReserva, MesaDeReserva, ReservasContexto } = await import("./editar-reserva");

const reserva: Reservation = {
  id: "r1", conversationId: null, contactRef: "+57300", guestName: "Adriana", displayName: "Adriana",
  startsAt: new Date(2026, 9, 31, 20, 0).toISOString(), partySize: 4, decoration: false, notes: null,
  status: "CONFIRMED", active: true, source: "CALL", channelId: null, eventId: null, createdByUserId: null,
  exceptionAuthorized: false, exceptionReason: null, exceptionAuthorizedBy: null,
  createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
};

const romantica: DecorationPackage = {
  id: "p1", name: "Romántica", items: ["Velas"], priceCents: 40_000_000, depositPercent: 50,
  depositCents: 20_000_000, active: true,
};

function conContexto(ui: React.ReactNode, puedeEditar = true, onCambio = vi.fn()) {
  return render(
    <ReservasContexto.Provider value={{ businessId: "b1", paquetes: [romantica], puedeEditar, onCambio }}>
      {ui}
    </ReservasContexto.Provider>,
  );
}

beforeAll(() => {
  // jsdom no implementa <dialog>.showModal.
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    this.removeAttribute("open");
  };
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("EditarReserva", () => {
  it("sin el permiso 'Editar reservas' no aparece", () => {
    conContexto(<EditarReserva r={reserva} />, false);
    expect(screen.queryByRole("button", { name: /Editar/ })).toBeNull();
  });

  it("una reserva cancelada no se edita", () => {
    conContexto(<EditarReserva r={{ ...reserva, status: "CANCELLED", active: false }} />);
    expect(screen.queryByRole("button", { name: /Editar/ })).toBeNull();
  });

  it("cambia personas, paquete e indicaciones de la MISMA reserva", async () => {
    const onCambio = vi.fn();
    editar.mockResolvedValueOnce({ ok: true, reservation: { ...reserva, partySize: 6 } });
    conContexto(<EditarReserva r={reserva} />, true, onCambio);

    fireEvent.click(screen.getByRole("button", { name: "Editar la reserva de Adriana" }));
    fireEvent.change(screen.getByLabelText("Personas"), { target: { value: "6" } });
    fireEvent.change(screen.getByLabelText("Decoracion"), { target: { value: "p1" } });
    expect(screen.getByText(/abono del 50 %: \$200\.000/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Indicaciones especiales"), { target: { value: "Sin mani" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() => expect(onCambio).toHaveBeenCalled());
    expect(editar).toHaveBeenCalledWith("b1", "r1", expect.objectContaining({
      partySize: 6, decoracion: "p1", notes: "Sin mani", fecha: "2026-10-31", hora: "20:00",
    }));
  });

  it("si el backend rechaza el cambio, dice por que y no cierra", async () => {
    editar.mockResolvedValueOnce({ ok: false, message: "Los martes el negocio esta cerrado." });
    conContexto(<EditarReserva r={reserva} />);

    fireEvent.click(screen.getByRole("button", { name: "Editar la reserva de Adriana" }));
    fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(await screen.findByText("Los martes el negocio esta cerrado.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Guardar cambios" })).toBeTruthy();
  });
});

describe("DetallesDeReserva", () => {
  it("muestra el motivo, el paquete, su valor y el abono", () => {
    render(<DetallesDeReserva r={{ ...reserva, occasion: "Aniversario", decorationName: "Romántica",
      decorationPriceCents: 40_000_000, decorationDepositCents: 20_000_000 }} />);
    expect(screen.getByText(/Aniversario/)).toBeTruthy();
    expect(screen.getByText(/Romántica · \$400\.000 \(abono \$200\.000\)/)).toBeTruthy();
  });
});

describe("Mesa / zona de la reserva (formulario de Pachamama)", () => {
  afterEach(() => {
    cleanup();
    asignarMesa.mockReset();
  });

  it("sin mesa dice Por asignar; al escribirla y dar Enter la guarda y avisa al tablero", async () => {
    const onCambio = vi.fn();
    asignarMesa.mockResolvedValue({ ok: true, reservation: { ...reserva, table: "Party 1" } });
    conContexto(<MesaDeReserva r={reserva} />, true, onCambio);

    fireEvent.click(screen.getByRole("button", { name: /Mesa de Adriana: por asignar/ }));
    const campo = screen.getByRole("textbox", { name: "Mesa o zona de Adriana" });
    fireEvent.change(campo, { target: { value: " Party 1 " } });
    fireEvent.keyDown(campo, { key: "Enter" });

    await waitFor(() => expect(asignarMesa).toHaveBeenCalledWith("b1", "r1", "Party 1"));
    await waitFor(() => expect(onCambio).toHaveBeenCalledWith(expect.objectContaining({ table: "Party 1" })));
  });

  it("muestra la mesa asignada y Escape no guarda nada", () => {
    conContexto(<MesaDeReserva r={{ ...reserva, table: "Mesa 16" }} />);

    fireEvent.click(screen.getByRole("button", { name: /Mesa de Adriana: Mesa 16/ }));
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Mesa o zona de Adriana" }), { key: "Escape" });

    expect(asignarMesa).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: /Mesa 16/ })).toBeTruthy();
  });
});
