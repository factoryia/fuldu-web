import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { AgenteDeLaPublicacionState } from "@/lib/actions/comentarios";
import type { PostAgent } from "@/types";

/**
 * El interruptor del agente en una publicacion: dice lo que confirma el
 * servidor, no manda dos veces y respeta el solo lectura.
 */
const cambiar = vi.fn<(b: string, p: string, e: boolean) => Promise<AgenteDeLaPublicacionState>>();
const success = vi.fn();
const error = vi.fn();

vi.mock("@/lib/actions/comentarios", () => ({
  cambiarAgenteDeLaPublicacionAction: (b: string, p: string, e: boolean) => cambiar(b, p, e),
}));
vi.mock("@/lib/toast", () => ({
  toast: {
    success: (m: string) => success(m),
    error: (m: string) => error(m),
    info: vi.fn(),
  },
}));

const { AgenteDeLaPublicacion } = await import("./agente-de-la-publicacion");

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const ACTIVO: PostAgent = {
  postRef: "REEL1",
  provider: "INSTAGRAM",
  channelId: "canal-1",
  enabled: true,
  reason: null,
  changedAt: null,
};

const APAGADO: PostAgent = {
  ...ACTIVO,
  enabled: false,
  reason: "Agente desactivado en esta publicacion.",
  changedAt: "2026-11-11T15:00:00Z",
};

function pintar(agente: PostAgent, puedeEditar = true) {
  render(
    <AgenteDeLaPublicacion businessId="b1" postRef="REEL1" agente={agente} puedeEditar={puedeEditar} />,
  );
  return screen.getByRole("switch", { name: "Activar agente en esta publicacion" });
}

describe("el agente en una publicacion", () => {
  it("sin nada guardado sale habilitado, con su red y el texto de ayuda", () => {
    const interruptor = pintar(ACTIVO);

    expect(interruptor.getAttribute("aria-checked")).toBe("true");
    expect(screen.getByText(/Agente habilitado/).textContent).toContain("Instagram");
    expect(screen.getByText(/siempre que las demas configuraciones lo permitan/)).toBeTruthy();
  });

  it("apagado se ve desactivado y explica que no contesta", () => {
    const interruptor = pintar(APAGADO);

    expect(interruptor.getAttribute("aria-checked")).toBe("false");
    expect(screen.getByText(/Agente desactivado/)).toBeTruthy();
    expect(screen.getByText(/no respondera comentarios ni enviara mensajes privados/)).toBeTruthy();
  });

  it("al apagarlo manda false y se queda con lo que confirma el servidor", async () => {
    cambiar.mockResolvedValue({ agente: APAGADO });
    const interruptor = pintar(ACTIVO);

    fireEvent.click(interruptor);

    await waitFor(() => expect(interruptor.getAttribute("aria-checked")).toBe("false"));
    expect(cambiar).toHaveBeenCalledWith("b1", "REEL1", false);
    expect(success).toHaveBeenCalled();
  });

  it("si el servidor falla, el interruptor se queda como estaba y se dice por que", async () => {
    cambiar.mockResolvedValue({ error: "No tiene acceso a este negocio" });
    const interruptor = pintar(ACTIVO);

    fireEvent.click(interruptor);

    await waitFor(() => expect(screen.getByRole("alert").textContent).toBe("No tiene acceso a este negocio"));
    expect(interruptor.getAttribute("aria-checked")).toBe("true");
    expect(error).toHaveBeenCalledWith("No tiene acceso a este negocio");
  });

  it("dos clics seguidos mandan una sola peticion", async () => {
    let soltar: (s: AgenteDeLaPublicacionState) => void = () => {};
    cambiar.mockImplementation(() => new Promise((r) => (soltar = r)));
    const interruptor = pintar(ACTIVO);

    fireEvent.click(interruptor);
    fireEvent.click(interruptor);
    await waitFor(() => expect(interruptor.hasAttribute("disabled")).toBe(true));
    expect(screen.getByText("Guardando...")).toBeTruthy();

    await act(async () => soltar({ agente: APAGADO }));
    await waitFor(() => expect(interruptor.getAttribute("aria-checked")).toBe("false"));
    expect(cambiar).toHaveBeenCalledTimes(1);
  });

  it("sin permiso de cambiarlo se ve el estado pero no se puede pulsar", () => {
    const interruptor = pintar(APAGADO, false);

    expect(interruptor.hasAttribute("disabled")).toBe(true);
    fireEvent.click(interruptor);
    expect(cambiar).not.toHaveBeenCalled();
    expect(screen.getByText(/Agente desactivado/)).toBeTruthy();
  });

  it("excluida por un hashtag: el interruptor sigue encendido pero dice que no actua y por que", () => {
    const interruptor = pintar({
      ...ACTIVO,
      reason: "Publicacion excluida por el hashtag #SinAgente.",
      blockCause: "HASHTAG_EXCLUIDO",
      excludedHashtag: "#SinAgente",
      verifiedAt: "2026-11-11T15:00:00Z",
    });

    expect(interruptor.getAttribute("aria-checked")).toBe("true");
    expect(screen.getByText(/Agente desactivado por #SinAgente/)).toBeTruthy();
    expect(screen.queryByText(/Agente habilitado/)).toBeNull();
    expect(screen.getByText(/Esta publicacion contiene #SinAgente, configurado como exclusion/)).toBeTruthy();
    expect(screen.getByText(/El interruptor sigue activado/)).toBeTruthy();
    expect(screen.queryByText(/siempre que las demas configuraciones lo permitan/)).toBeNull();
  });

  it("con las respuestas automaticas de la red desactivadas: no dice habilitado ni promete que contesta", () => {
    const interruptor = pintar({
      ...ACTIVO,
      reason: "Respuestas automaticas desactivadas en Instagram.",
      blockCause: "RED_DESACTIVADA",
    });

    expect(interruptor.getAttribute("aria-checked")).toBe("true");
    expect(screen.getByText(/Respuestas automaticas desactivadas en Instagram/)).toBeTruthy();
    expect(screen.queryByText(/Agente habilitado/)).toBeNull();
    expect(screen.getByText(/estan desactivadas en todo Instagram/)).toBeTruthy();
    expect(screen.queryByText(/siempre que las demas configuraciones lo permitan/)).toBeNull();
  });

  it("pendiente o fallida la verificacion: dice que espera, sin prometer que contesta", () => {
    pintar({
      ...ACTIVO,
      reason: "No se pudieron verificar los hashtags de la publicacion: el agente espera a saberlo.",
      blockCause: "VERIFICACION_FALLIDA",
    });

    expect(screen.getByText(/error de verificacion/)).toBeTruthy();
    expect(screen.getByText(/No se pudieron verificar los hashtags/)).toBeTruthy();
  });

  it("al encenderla con un hashtag de exclusion, avisa de que sigue excluida", async () => {
    cambiar.mockResolvedValueOnce({
      agente: {
        ...ACTIVO,
        reason: "Publicacion excluida por el hashtag #sorteo.",
        blockCause: "HASHTAG_EXCLUIDO",
        excludedHashtag: "#sorteo",
      },
    });
    const interruptor = pintar(APAGADO);

    await act(async () => {
      fireEvent.click(interruptor);
    });

    await waitFor(() =>
      expect(success).toHaveBeenCalledWith("Agente activado, pero la publicacion sigue excluida por #sorteo."),
    );
    expect(screen.getByText(/Agente desactivado por #sorteo/)).toBeTruthy();
  });
});
