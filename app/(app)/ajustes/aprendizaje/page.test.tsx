import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { Access } from "@/lib/permissions";
import type { Session, VoiceLearningSettings } from "@/types";

/**
 * La puerta de la pantalla: solo quien configura el negocio la ve.
 *
 * La reja de verdad es el backend (403 sin GET_APRENDIZAJE_VOZ); lo que se
 * comprueba aqui es que a quien no puede ni siquiera se le pide la
 * configuracion, y que al que si puede se le pinta la suya.
 */
let usuario: Session | null = null;
let acceso: Access = { role: null, permissions: [] };
const leer = vi.fn();

vi.mock("@/lib/session", () => ({ getUser: async () => usuario }));
vi.mock("@/lib/access", () => ({ getAccess: async () => acceso, requirePage: async () => acceso }));
vi.mock("@/lib/session-guard", () => ({
  withValidSession: <T,>(consulta: () => Promise<T>) => consulta(),
}));
vi.mock("@/lib/api", () => ({ getVoiceLearning: (...args: unknown[]) => leer(...args) }));
vi.mock("@/lib/actions/aprendizaje-automatico", () => ({ saveVoiceLearningAction: vi.fn() }));

const { default: AprendizajeAjustesPage } = await import("./page");

afterEach(() => {
  cleanup();
  leer.mockReset();
  usuario = null;
  acceso = { role: null, permissions: [] };
});

const AJUSTES: VoiceLearningSettings = {
  enabled: true,
  runAt: "02:00",
  defaultRunAt: "02:00",
  timeZone: "America/Bogota",
  nextRunAt: "2026-09-23T07:00:00Z",
  runPending: false,
  lastRunStartedAt: null,
  lastRunFinishedAt: null,
  lastRunLearned: 0,
  lastRunFailed: 0,
  lastRunUnfinished: false,
};

function sesion(role: Session["role"], businessId: string | null): Session {
  return { userId: "u1", email: "quien@a.com", name: "Quien", role, businessId };
}

async function pintar() {
  render(await AprendizajeAjustesPage());
}

describe("la pantalla de aprendizaje automatico", () => {
  it("el dueno ve la configuracion de su negocio", async () => {
    usuario = sesion("BUSINESS_OWNER", "negocio-1");
    acceso = { role: "BUSINESS_OWNER", permissions: [] };
    leer.mockResolvedValue(AJUSTES);

    await pintar();

    expect(leer).toHaveBeenCalledWith("negocio-1");
    expect(screen.getByRole("checkbox", { name: /Activar aprendizaje automatico/ })).toBeTruthy();
  });

  it("un asesor sin permiso de ajustes no la ve, y no se le pide nada al backend", async () => {
    usuario = sesion("AGENT", "negocio-1");
    acceso = { role: "AGENT", permissions: ["GET_CONOCIMIENTO"] };

    await pintar();

    expect(screen.getByText("Solo el dueno configura esto")).toBeTruthy();
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(leer).not.toHaveBeenCalled();
  });

  it("un asesor con el permiso de ajustes si la ve", async () => {
    usuario = sesion("AGENT", "negocio-1");
    acceso = { role: "AGENT", permissions: ["GET_APRENDIZAJE_VOZ", "PUT_APRENDIZAJE_VOZ"] };
    leer.mockResolvedValue(AJUSTES);

    await pintar();

    expect(screen.getByRole("checkbox", { name: /Activar aprendizaje automatico/ })).toBeTruthy();
  });

  it("sin negocio en la sesion no hay configuracion que ensenar", async () => {
    usuario = sesion("SUPER_ADMIN", null);
    acceso = { role: "SUPER_ADMIN", permissions: [] };

    await pintar();

    expect(screen.getByText("Solo el dueno configura esto")).toBeTruthy();
    expect(leer).not.toHaveBeenCalled();
  });
});
