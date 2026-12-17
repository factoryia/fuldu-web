import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { Reservation } from "@/types";

const mover = vi.fn();
vi.mock("@/lib/actions/reservas", () => ({
  moveReservationAction: (...a: unknown[]) => mover(...a),
  asignarMesaAction: vi.fn(),
}));
const toastError = vi.fn();
vi.mock("@/lib/toast", () => ({ toast: { error: (...a: unknown[]) => toastError(...a), success: vi.fn() } }));

const { TableroDeReservas } = await import("./tablero-de-reservas");

/** Hoy a esa hora en Bogota (UTC-5, sin horario de verano). */
function hoyA(hora: number) {
  const dia = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" }).format(new Date());
  return new Date(`${dia}T${String(hora).padStart(2, "0")}:00:00-05:00`).toISOString();
}

const reserva = (id: string, nombre: string, hora: number, status: Reservation["status"] = "CONFIRMED"): Reservation => ({
  id, conversationId: "c-" + id, contactRef: "+57", guestName: nombre, displayName: nombre, startsAt: hoyA(hora),
  partySize: 4, decoration: id === "a", notes: null, status, active: status === "CONFIRMED", source: "AGENT",
  channelId: null, eventId: null, createdByUserId: null, exceptionAuthorized: false, exceptionReason: null,
  exceptionAuthorizedBy: null, createdAt: hoyA(8), updatedAt: hoyA(8),
});

function Tablero({ iniciales }: { iniciales: Reservation[] }) {
  const [reservas, setReservas] = useState(iniciales);
  return <TableroDeReservas businessId="b1" reservas={reservas} eventos={[]} onCambio={setReservas} />;
}

const columna = (nombre: string) => screen.getByRole("region", { name: nombre });
const dt = () => ({ setData: vi.fn(), getData: vi.fn(), effectAllowed: "", dropEffect: "" });

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("RES-33 tablero de reservas (kanban)", () => {
  it("muestra el dia en columnas por estado, con hora, personas y decoracion", () => {
    render(<Tablero iniciales={[reserva("a", "Laura", 17), reserva("b", "Pedro", 19, "CANCELLED")]} />);
    expect(within(columna("Por llegar")).getByText("Laura")).toBeTruthy();
    expect(within(columna("Por llegar")).getByText("17:00")).toBeTruthy();
    expect(within(columna("Por llegar")).getByText(/Decoración/)).toBeTruthy();
    expect(within(columna("Canceladas")).getByText("Pedro")).toBeTruthy();
    expect(within(columna("Llegaron")).getByText(/Arrastra aquí/)).toBeTruthy();
    expect(screen.getByText(/1 en pie · 4 personas/)).toBeTruthy();
  });

  it("arrastrar una tarjeta a Llegaron la mueve y lo guarda", async () => {
    mover.mockImplementation(async (_b, id, status) => ({ ok: true, reservation: { ...reserva(id, "Laura", 17), status } }));
    render(<Tablero iniciales={[reserva("a", "Laura", 17)]} />);

    const tarjeta = within(columna("Por llegar")).getByRole("listitem", { name: /Laura/ });
    const datos = dt();
    fireEvent.dragStart(tarjeta, { dataTransfer: datos });
    fireEvent.dragOver(columna("Llegaron"), { dataTransfer: datos });
    fireEvent.drop(columna("Llegaron"), { dataTransfer: datos });

    expect(within(columna("Llegaron")).getByText("Laura")).toBeTruthy();
    await waitFor(() => expect(mover).toHaveBeenCalledWith("b1", "a", "ARRIVED"));
  });

  it("con el selector de la tarjeta (celular o teclado) tambien se mueve", async () => {
    mover.mockImplementation(async (_b, id, status) => ({ ok: true, reservation: { ...reserva(id, "Laura", 17), status } }));
    render(<Tablero iniciales={[reserva("a", "Laura", 17)]} />);
    fireEvent.change(screen.getByLabelText("Mover a Laura"), { target: { value: "NO_SHOW" } });
    expect(within(columna("No vinieron")).getByText("Laura")).toBeTruthy();
    await waitFor(() => expect(mover).toHaveBeenCalledWith("b1", "a", "NO_SHOW"));
  });

  it("si el servidor dice que no, la tarjeta vuelve a su columna y se explica", async () => {
    mover.mockResolvedValue({ ok: false, message: "Este cliente ya tiene otra reserva en pie a esa misma hora." });
    render(<Tablero iniciales={[reserva("b", "Pedro", 19, "CANCELLED")]} />);
    fireEvent.change(screen.getByLabelText("Mover a Pedro"), { target: { value: "CONFIRMED" } });

    await waitFor(() => expect(toastError).toHaveBeenCalledWith("Este cliente ya tiene otra reserva en pie a esa misma hora."));
    expect(within(columna("Canceladas")).getByText("Pedro")).toBeTruthy();
  });

  it("una cancelada no se puede soltar en No vinieron", () => {
    render(<Tablero iniciales={[reserva("b", "Pedro", 19, "CANCELLED")]} />);
    const opcion = within(screen.getByLabelText("Mover a Pedro")).getByRole("option", { name: "Mover a No vinieron" });
    expect((opcion as HTMLOptionElement).disabled).toBe(true);

    const datos = dt();
    fireEvent.dragStart(within(columna("Canceladas")).getByRole("listitem", { name: /Pedro/ }), { dataTransfer: datos });
    fireEvent.drop(columna("No vinieron"), { dataTransfer: datos });
    expect(mover).not.toHaveBeenCalled();
    expect(within(columna("Canceladas")).getByText("Pedro")).toBeTruthy();
  });

  it("navega a mañana y vuelve a hoy", () => {
    render(<Tablero iniciales={[reserva("a", "Laura", 17)]} />);
    fireEvent.click(screen.getByRole("tab", { name: "Mañana: 0 reservas" }));
    expect(screen.getByText("Sin reservas este día")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Volver a hoy" }));
    expect(screen.getByText("Laura")).toBeTruthy();
  });

  it("una reserva de otro dia se ve desde hoy y se llega con un clic", () => {
    // Pachamama, 29 oct 2026: el agente decia "ya tienes reserva" para el sabado
    // y el tablero, en hoy, no mostraba nada.
    const enDosDias = { ...reserva("s", "Santiago", 17), startsAt: new Date(Date.parse(hoyA(17)) + 2 * 86_400_000).toISOString() };
    render(<Tablero iniciales={[enDosDias]} />);

    expect(screen.getByRole("tab", { name: /: 1 reserva$/ })).toBeTruthy();
    expect(screen.getByText(/Este día no hay reservas. La próxima es/)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Ver ese día/ }));
    expect(within(columna("Por llegar")).getByText("Santiago")).toBeTruthy();
  });
});
