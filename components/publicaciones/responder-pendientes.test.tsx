import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { RespuestaEnBloque } from "@/types";

/**
 * El aviso del boton "Responder pendientes" cuando algo quedo sin confirmar:
 * va aparte y no se cuenta como un rechazo de Meta. No es que Meta dijera que
 * no, es que no se sabe si salio, y lo que hay que hacer es mirarlo.
 */
let resultado: RespuestaEnBloque;
const info = vi.fn();
const success = vi.fn();

vi.mock("@/lib/actions/comentarios", () => ({
  responderPendientesAction: vi.fn(async () => ({ resultado })),
}));
vi.mock("@/lib/toast", () => ({
  toast: {
    info: (m: string) => info(m),
    success: (m: string) => success(m),
    error: vi.fn(),
  },
}));

const { ResponderPendientes } = await import("./responder-pendientes");

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("Responder pendientes con algo sin confirmar", () => {
  it("dice cuantos quedaron sin confirmar, aparte de los que rechazo Meta", async () => {
    resultado = { apagada: false, mirados: 4, contestados: 2, omitidos: 0, fallidos: 1, inciertos: 1 };
    render(<ResponderPendientes businessId="b1" />);
    fireEvent.click(screen.getByRole("button", { name: "Responder pendientes" }));

    await waitFor(() => expect(info).toHaveBeenCalled());
    const texto = info.mock.calls[0][0] as string;
    expect(texto).toContain("1 que Meta rechazo");
    expect(texto).toContain("1 sin confirmar");
    expect(texto).toContain("Por revisar");
    expect(success).not.toHaveBeenCalled();
  });

  it("sin nada incierto ni rechazado, el aviso es de exito", async () => {
    resultado = { apagada: false, mirados: 2, contestados: 2, omitidos: 0, fallidos: 0, inciertos: 0 };
    render(<ResponderPendientes businessId="b1" />);
    fireEvent.click(screen.getByRole("button", { name: "Responder pendientes" }));

    await waitFor(() => expect(success).toHaveBeenCalled());
    expect(success.mock.calls[0][0]).not.toContain("sin confirmar");
  });
});
