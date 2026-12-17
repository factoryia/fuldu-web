import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { InboxChannel } from "@/types";

const guardar = vi.fn();
vi.mock("@/lib/actions/team", () => ({
  guardarNumerosAction: (...a: unknown[]) => guardar(...a),
}));

const { NumerosSelect } = await import("./numeros-select");

const canales = [
  { id: "c1", provider: "META", accountRef: "111", senderRef: "+57 300 111", connectedAt: "" },
  { id: "c2", provider: "META", accountRef: "222", senderRef: "+57 300 222", connectedAt: "" },
] as InboxChannel[];

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("Números que ve cada persona (Urbrands, 9 nov 2026)", () => {
  it("sin límite dice que ve todos, y al marcar uno guarda solo ese", async () => {
    guardar.mockResolvedValue({ ok: true });
    render(<NumerosSelect businessId="b1" userId="u1" nombre="Ana" canales={canales} ve={[]} />);

    fireEvent.click(screen.getByRole("button", { name: "Números que ve Ana" }));
    expect(screen.getByRole("button", { name: "Números que ve Ana" }).textContent).toContain("Todos los números");

    fireEvent.click(screen.getByLabelText("WhatsApp +57 300 111"));
    fireEvent.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(guardar).toHaveBeenCalledWith("b1", "u1", ["c1"]));
  });

  it("con un número dice cuál", () => {
    render(<NumerosSelect businessId="b1" userId="u1" nombre="Ana" canales={canales} ve={["c2"]} />);
    expect(screen.getByRole("button", { name: "Números que ve Ana" }).textContent).toContain("+57 300 222");
  });
});
