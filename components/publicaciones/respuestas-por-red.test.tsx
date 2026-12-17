import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { RespuestasDeLaRedState } from "@/lib/actions/comentarios";
import type { RespuestasDeLaRed } from "@/types";

/**
 * Las respuestas automaticas de cada red: ensena lo que confirma el servidor,
 * cada red va por su lado, no manda dos veces y respeta el solo lectura.
 */
const cambiar = vi.fn<
  (b: string, r: "INSTAGRAM" | "FACEBOOK", e: boolean) => Promise<RespuestasDeLaRedState>
>();
const cambiarDm = vi.fn<
  (b: string, r: "INSTAGRAM" | "FACEBOOK", e: boolean) => Promise<RespuestasDeLaRedState>
>();
const success = vi.fn();
const error = vi.fn();

vi.mock("@/lib/actions/comentarios", () => ({
  cambiarRespuestasDeLaRedAction: (b: string, r: "INSTAGRAM" | "FACEBOOK", e: boolean) => cambiar(b, r, e),
  cambiarDmDesdeComentariosAction: (b: string, r: "INSTAGRAM" | "FACEBOOK", e: boolean) => cambiarDm(b, r, e),
}));
vi.mock("@/lib/toast", () => ({
  toast: {
    success: (m: string) => success(m),
    error: (m: string) => error(m),
    info: vi.fn(),
  },
}));

const { RespuestasPorRed } = await import("./respuestas-por-red");

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const INSTAGRAM: RespuestasDeLaRed = {
  provider: "INSTAGRAM",
  enabled: true,
  changedAt: null,
  respondeSola: true,
  cerrados: 0,
  dmEnabled: true,
  enviaDm: true,
};
const FACEBOOK: RespuestasDeLaRed = { ...INSTAGRAM, provider: "FACEBOOK" };
const INSTAGRAM_APAGADA: RespuestasDeLaRed = {
  ...INSTAGRAM,
  enabled: false,
  changedAt: "2026-11-20T15:00:00Z",
  respondeSola: false,
  enviaDm: false,
};

function pintar(redes: RespuestasDeLaRed[], puedeEditar = true) {
  render(<RespuestasPorRed businessId="b1" redes={redes} puedeEditar={puedeEditar} />);
}

function interruptor(red: "Instagram" | "Facebook") {
  return screen.getByRole("switch", { name: `Respuestas automaticas en ${red}` });
}

function interruptorDm(red: "Instagram" | "Facebook") {
  return screen.getByRole("switch", { name: `Mensaje privado desde comentarios en ${red}` });
}

describe("las respuestas automaticas de cada red", () => {
  it("ensena el estado guardado de cada red: activadas o desactivadas", () => {
    pintar([INSTAGRAM_APAGADA, FACEBOOK]);

    expect(interruptor("Instagram").getAttribute("aria-checked")).toBe("false");
    expect(interruptor("Facebook").getAttribute("aria-checked")).toBe("true");
    expect(screen.getByText(/^Desactivadas/)).toBeTruthy();
    expect(screen.getByText("Activadas")).toBeTruthy();
    expect(
      screen.getByText(/Los comentarios nuevos de Instagram se registran, pero no se responden/),
    ).toBeTruthy();
    expect(screen.getByText(/Se responden solos los comentarios nuevos de Facebook/)).toBeTruthy();
  });

  it("activadas sin nada que conteste: lo dice, para no prometer respuestas", () => {
    pintar([{ ...INSTAGRAM, respondeSola: false }]);

    expect(interruptor("Instagram").getAttribute("aria-checked")).toBe("true");
    expect(
      screen.getByText(/No hay respuesta automatica ni agente de Instagram que conteste solo/),
    ).toBeTruthy();
  });

  it("al desactivar Instagram manda solo Instagram, se queda con lo que confirma el servidor y no toca Facebook", async () => {
    cambiar.mockResolvedValue({ red: { ...INSTAGRAM_APAGADA, cerrados: 3 } });
    pintar([INSTAGRAM, FACEBOOK]);

    fireEvent.click(interruptor("Instagram"));

    await waitFor(() => expect(interruptor("Instagram").getAttribute("aria-checked")).toBe("false"));
    expect(cambiar).toHaveBeenCalledTimes(1);
    expect(cambiar).toHaveBeenCalledWith("b1", "INSTAGRAM", false);
    expect(interruptor("Facebook").getAttribute("aria-checked")).toBe("true");
    expect(success).toHaveBeenCalledWith(
      "Respuestas automaticas desactivadas en Instagram. 3 comentarios pendientes no se contestaran solos.",
    );
  });

  it("al reactivar avisa de que solo se contestan los nuevos", async () => {
    cambiar.mockResolvedValue({ red: { ...INSTAGRAM, changedAt: "2026-11-20T16:00:00Z" } });
    pintar([INSTAGRAM_APAGADA]);

    fireEvent.click(interruptor("Instagram"));

    await waitFor(() => expect(interruptor("Instagram").getAttribute("aria-checked")).toBe("true"));
    expect(cambiar).toHaveBeenCalledWith("b1", "INSTAGRAM", true);
    expect(success).toHaveBeenCalledWith(
      "Respuestas automaticas activadas en Instagram. Se contestan los comentarios nuevos.",
    );
  });

  it("si el servidor falla, el interruptor se queda como estaba y se dice por que", async () => {
    cambiar.mockResolvedValue({ error: "No tiene permiso para esta accion" });
    pintar([INSTAGRAM]);

    fireEvent.click(interruptor("Instagram"));

    await waitFor(() =>
      expect(screen.getByRole("alert").textContent).toBe("No tiene permiso para esta accion"),
    );
    expect(interruptor("Instagram").getAttribute("aria-checked")).toBe("true");
    expect(screen.getByText("Activadas")).toBeTruthy();
    expect(error).toHaveBeenCalledWith("No tiene permiso para esta accion");
    expect(success).not.toHaveBeenCalled();
  });

  it("sin respuesta del servidor (conexion caida) tampoco cambia", async () => {
    cambiar.mockResolvedValue({});
    pintar([INSTAGRAM]);

    fireEvent.click(interruptor("Instagram"));

    await waitFor(() => expect(screen.getByRole("alert")).toBeTruthy());
    expect(interruptor("Instagram").getAttribute("aria-checked")).toBe("true");
  });

  it("dos clics seguidos mandan una sola peticion", async () => {
    let soltar: (s: RespuestasDeLaRedState) => void = () => {};
    cambiar.mockImplementation(() => new Promise((r) => (soltar = r)));
    pintar([INSTAGRAM]);

    fireEvent.click(interruptor("Instagram"));
    fireEvent.click(interruptor("Instagram"));
    await waitFor(() => expect(interruptor("Instagram").hasAttribute("disabled")).toBe(true));
    expect(screen.getByText("Guardando...")).toBeTruthy();

    await act(async () => soltar({ red: INSTAGRAM_APAGADA }));
    await waitFor(() => expect(interruptor("Instagram").getAttribute("aria-checked")).toBe("false"));
    expect(cambiar).toHaveBeenCalledTimes(1);
  });

  it("sin permiso de cambiarlo se ve el estado pero no se puede pulsar", () => {
    pintar([INSTAGRAM_APAGADA], false);

    expect(interruptor("Instagram").hasAttribute("disabled")).toBe(true);
    fireEvent.click(interruptor("Instagram"));
    expect(cambiar).not.toHaveBeenCalled();
    expect(screen.getByText(/^Desactivadas/)).toBeTruthy();
  });

  it("sin redes conectadas no ensena nada", () => {
    pintar([]);
    expect(screen.queryByRole("switch")).toBeNull();
  });
});

describe("el mensaje privado desde comentarios (V287)", () => {
  it("ensena el interruptor del DM de cada red, con la aclaracion del agente", () => {
    pintar([{ ...INSTAGRAM, dmEnabled: false, enviaDm: false }, FACEBOOK]);

    expect(interruptorDm("Instagram").getAttribute("aria-checked")).toBe("false");
    expect(interruptorDm("Facebook").getAttribute("aria-checked")).toBe("true");
    expect(screen.getAllByText(/Es independiente del agente de mensajes privados/)).toHaveLength(2);
    expect(screen.getByText(/Desactivado: los comentarios se contestan solo en publico/)).toBeTruthy();
    expect(screen.getByText(/Activado: un mensaje por persona y publicacion/)).toBeTruthy();
  });

  it("al apagarlo en Instagram manda solo el DM de Instagram y no toca la red ni Facebook", async () => {
    cambiarDm.mockResolvedValue({ red: { ...INSTAGRAM, dmEnabled: false, enviaDm: false } });
    pintar([INSTAGRAM, FACEBOOK]);

    fireEvent.click(interruptorDm("Instagram"));

    await waitFor(() => expect(interruptorDm("Instagram").getAttribute("aria-checked")).toBe("false"));
    expect(cambiarDm).toHaveBeenCalledTimes(1);
    expect(cambiarDm).toHaveBeenCalledWith("b1", "INSTAGRAM", false);
    expect(cambiar).not.toHaveBeenCalled();
    expect(interruptor("Instagram").getAttribute("aria-checked")).toBe("true");
    expect(interruptorDm("Facebook").getAttribute("aria-checked")).toBe("true");
    expect(success).toHaveBeenCalledWith(
      "Mensaje privado desde comentarios desactivado en Instagram. Se contesta solo en publico.",
    );
  });

  it("con la red apagada deja claro que el DM tampoco sale, aunque conserve la preferencia", () => {
    pintar([INSTAGRAM_APAGADA]);

    expect(interruptorDm("Instagram").getAttribute("aria-checked")).toBe("true");
    expect(
      screen.getByText(/con las respuestas automaticas de Instagram desactivadas tampoco se envia/),
    ).toBeTruthy();
  });

  it("si el servidor falla, el DM se queda como estaba", async () => {
    cambiarDm.mockResolvedValue({ error: "No tiene permiso para esta accion" });
    pintar([INSTAGRAM]);

    fireEvent.click(interruptorDm("Instagram"));

    await waitFor(() => expect(screen.getByRole("alert").textContent).toBe("No tiene permiso para esta accion"));
    expect(interruptorDm("Instagram").getAttribute("aria-checked")).toBe("true");
  });

  it("sin permiso se ve pero no se puede pulsar", () => {
    pintar([INSTAGRAM], false);

    expect(interruptorDm("Instagram").hasAttribute("disabled")).toBe(true);
    fireEvent.click(interruptorDm("Instagram"));
    expect(cambiarDm).not.toHaveBeenCalled();
  });
});
