import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/actions/reservas", () => ({ createReservationAction: vi.fn(async () => ({})) }));

const { NewReservation } = await import("./nueva-reserva");

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
});

afterEach(cleanup);

describe("Nueva reserva", () => {
  it("se abre en un modal y no dentro de la pagina", () => {
    render(<NewReservation businessId="b1" />);
    expect(screen.queryByRole("dialog")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Nueva reserva" }));
    const modal = screen.getByRole("dialog", { name: "Nueva reserva" });
    expect(modal.querySelector("input[name=guestName]")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
