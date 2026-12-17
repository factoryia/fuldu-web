import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { PlatformCampaignSettings, Session } from "@/types";

/**
 * La puerta de la pantalla. La reja de verdad es el backend (403); aqui se
 * comprueba que a quien no es superadministrador ni siquiera se le pide la
 * configuracion, y que al que si se le pinta.
 */
let usuario: Session | null = null;
const leer = vi.fn();

class Redirigido extends Error {
  constructor(readonly destino: string) {
    super(`redirect ${destino}`);
  }
}

vi.mock("next/navigation", () => ({
  redirect: (destino: string) => {
    throw new Redirigido(destino);
  },
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/lib/session", () => ({ getUser: async () => usuario }));
vi.mock("@/lib/session-guard", () => ({
  withValidSession: <T,>(consulta: () => Promise<T>) => consulta(),
}));
vi.mock("@/lib/api", () => ({
  getPlatformCampaignSettings: (...args: unknown[]) => leer(...args),
}));
vi.mock("@/lib/actions/campanas-de-la-plataforma", () => ({
  guardarCampanasDeLaPlataformaAction: vi.fn(),
  buscarNegociosParaCampanasAction: vi.fn(),
}));

const { default: CampanasDePlataformaPage } = await import("./page");

afterEach(() => {
  cleanup();
  leer.mockReset();
  usuario = null;
});

function sesion(role: Session["role"]): Session {
  return { userId: "u1", email: "quien@a.com", name: "Quien", role, businessId: role === "SUPER_ADMIN" ? null : "n1" };
}

describe("la pantalla de campanas de la plataforma", () => {
  it.each(["BUSINESS_OWNER", "AGENT"] as const)("a un %s lo manda a la raiz sin pedir nada", async (rol) => {
    usuario = sesion(rol);
    await expect(CampanasDePlataformaPage()).rejects.toMatchObject({ destino: "/" });
    expect(leer).not.toHaveBeenCalled();
  });

  it("sin sesion, tambien a la raiz", async () => {
    await expect(CampanasDePlataformaPage()).rejects.toMatchObject({ destino: "/" });
    expect(leer).not.toHaveBeenCalled();
  });

  it("a un superadministrador le pinta la configuracion", async () => {
    usuario = sesion("SUPER_ADMIN");
    const dias: PlatformCampaignSettings["limit"] = {
      days: [{ day: "MONDAY", from: "07:00", to: "19:00" }],
      skipHolidays: true,
      timeZone: "America/Bogota",
    };
    leer.mockResolvedValue({
      version: 1,
      sendingEnabled: false,
      scope: "SELECTED",
      businesses: [],
      withCampaignsElsewhere: [],
      limit: dias,
      ceiling: dias,
      maxBusinesses: 500,
      updatedAt: null,
      updatedBy: null,
      history: [],
    } satisfies PlatformCampaignSettings);

    render(await CampanasDePlataformaPage());
    expect(leer).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Campanas de plantillas")).toBeTruthy();
    expect(screen.getByText("Los envios de campanas estan apagados")).toBeTruthy();
    expect(screen.getByText(/valores iniciales/)).toBeTruthy();
  });
});
