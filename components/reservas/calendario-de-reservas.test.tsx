import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import type { Evento, Reservation } from "@/types";

// Las acciones son de servidor: aqui se prueba la pantalla.
vi.mock("@/lib/actions/reservas", () => ({
  cancelReservationAction: vi.fn(),
  markReservationNoShowAction: vi.fn(),
}));
vi.mock("@/lib/actions/eventos", () => ({
  guardarEventoAction: vi.fn(async () => ({})),
  publicarEventoAction: vi.fn(),
  borrarEventoAction: vi.fn(),
}));

const { CalendarioDeReservas } = await import("./calendario-de-reservas");

/**
 * Eventos, reservas y calendario juntos (pedido de Pachamama): un evento creado
 * sale en el calendario, se puede abrir para ver su detalle y sus reservas, y
 * editarlo ahi mismo, sin irse a la seccion de Eventos.
 */

beforeAll(() => {
  // jsdom no implementa <dialog>.showModal.
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    this.removeAttribute("open");
  };
});

afterEach(cleanup);

// Mediodia de hoy: cae en la vista del mes sin importar la zona.
const hoy = new Date();
hoy.setHours(12, 0, 0, 0);

const evento = (e: Partial<Evento> = {}): Evento => ({
  id: "ev1",
  name: "Noche de salsa",
  details: "Orquesta en vivo desde las 8.",
  place: "Rooftop",
  startsAt: hoy.toISOString(),
  endsAt: null,
  imageKey: null,
  imageUrl: null,
  priceNote: "Cover $20.000",
  attendanceCondition: "RESERVATION_AND_WALK_IN",
  agentInstruction: "",
  coverRequired: true,
  coverNote: "",
  boxesAvailable: false,
  boxesNote: "",
  allowsReservations: true,
  published: true,
  cuando: "hoy a las 8:00 p. m.",
  createdAt: hoy.toISOString(),
  ...e,
});

const reserva = (r: Partial<Reservation> = {}): Reservation =>
  ({
    id: "r1",
    conversationId: null,
    contactRef: "+57",
    guestName: "Andrea",
    displayName: "Andrea",
    startsAt: hoy.toISOString(),
    partySize: 4,
    decoration: false,
    notes: null,
    status: "CONFIRMED",
    active: true,
    source: "AGENT",
    channelId: null,
    eventId: "ev1",
    createdByUserId: null,
    exceptionAuthorized: false,
    exceptionReason: null,
    exceptionAuthorizedBy: null,
    createdAt: hoy.toISOString(),
    updatedAt: hoy.toISOString(),
    ...r,
  }) as Reservation;

/** El chip del evento en la celda del mes (la celda entera tambien lleva su nombre). */
const chip = () => screen.getByTitle(/^Noche de salsa/);

function pintar(eventos: Evento[], reservas: Reservation[] = []) {
  return render(<CalendarioDeReservas businessId="b1" reservas={reservas} eventos={eventos} />);
}

describe("CalendarioDeReservas: eventos", () => {
  it("el evento sale con su nombre en el mes, no solo como un icono", () => {
    pintar([evento()]);
    expect(chip().getAttribute("role")).toBe("button");
    expect(chip().textContent).toContain("Noche de salsa");
  });

  it("al tocarlo abre el detalle con sus reservas, sin abrir el dia", () => {
    pintar([evento()], [reserva(), reserva({ id: "r2", eventId: null, displayName: "Otra" })]);

    fireEvent.click(chip());

    const dialogo = screen.getByRole("dialog");
    expect(within(dialogo).getByText("Publicado")).toBeTruthy();
    expect(within(dialogo).getByText("Rooftop")).toBeTruthy();
    // Solo la reserva ligada al evento.
    expect(within(dialogo).getByText(/Andrea/)).toBeTruthy();
    expect(within(dialogo).queryByText(/Otra/)).toBeNull();
    expect(within(dialogo).getByRole("button", { name: /Editar evento/ })).toBeTruthy();
  });

  it("Editar abre el formulario del evento en el mismo dialogo", () => {
    pintar([evento()]);
    fireEvent.click(chip());
    fireEvent.click(screen.getByRole("button", { name: /Editar evento/ }));

    const dialogo = screen.getByRole("dialog");
    expect((within(dialogo).getByLabelText("Nombre") as HTMLInputElement).value).toBe("Noche de salsa");
    expect(within(dialogo).getByRole("button", { name: "Guardar" })).toBeTruthy();
  });

  it("un borrador se distingue: el agente no lo cuenta", () => {
    pintar([evento({ published: false })]);
    fireEvent.click(chip());
    expect(screen.getByText(/Borrador: el agente no lo cuenta/)).toBeTruthy();
  });
});
