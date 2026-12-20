import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { Access } from "@/lib/permissions";
import type { PackPermissions, Session } from "@/types";

/**
 * Equipo pide al backend lo que un paquete puede dar en el negocio de quien
 * entra, y solo si administra el equipo: ya no lee los modulos del negocio
 * para cruzarlos con una lista propia.
 */
let usuario: Session | null = null;
let acceso: Access = { role: null, permissions: [] };
const leerPermisos = vi.fn();

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }));
vi.mock("@/lib/session", () => ({ getUser: async () => usuario }));
vi.mock("@/lib/access", () => ({
  getAccess: async () => acceso,
  requirePage: async () => acceso,
}));
vi.mock("@/lib/session-guard", () => ({
  withValidSession: <T,>(consulta: () => Promise<T>) => consulta(),
}));
vi.mock("@/lib/api", () => ({
  BackendError: class extends Error {},
  listTeam: async () => [],
  listPacks: async () => [],
  getPackPermissions: (...args: unknown[]) => leerPermisos(...args),
  listChannels: async () => [],
  getNumerosDelEquipo: async () => ({}),
}));
vi.mock("@/components/equipo/add-agent-form", () => ({ AddAgentForm: () => null }));
vi.mock("@/components/equipo/member-row", () => ({ MemberRow: () => null }));
vi.mock("@/components/equipo/pack-list", () => ({
  PackList: ({ disponibles }: { disponibles: PackPermissions | null }) => (
    <p data-testid="paquetes">{disponibles ? disponibles.areas.map((a) => a.area).join(",") : "sin permisos"}</p>
  ),
}));

const { default: TeamPage } = await import("./page");

afterEach(() => {
  cleanup();
  leerPermisos.mockReset();
  usuario = null;
  acceso = { role: null, permissions: [] };
});

function sesion(role: Session["role"], businessId: string): Session {
  return { userId: "u1", email: "quien@a.com", name: "Quien", role, businessId };
}

describe("Equipo", () => {
  it("el dueno ve las areas que el backend dice para su negocio", async () => {
    usuario = sesion("BUSINESS_OWNER", "body-shop");
    acceso = { role: "BUSINESS_OWNER", permissions: [] };
    leerPermisos.mockResolvedValue({
      areas: [
        { area: "TIENDA", sections: [{ section: "PRODUCTOS", modules: ["CATALOG"], permissions: [{ name: "GET_PRODUCTOS", operation: "GET" }] }] },
        { area: "SEDES", sections: [{ section: "SEDES", modules: ["BRANCHES"], permissions: [{ name: "GET_SEDES", operation: "GET" }] }] },
      ],
    });

    render(await TeamPage());

    expect(leerPermisos).toHaveBeenCalledWith("body-shop");
    expect(screen.getByTestId("paquetes").textContent).toBe("TIENDA,SEDES");
  });

  it("un asesor sin consultar paquetes no los pide ni ve los paquetes", async () => {
    usuario = sesion("AGENT", "body-shop");
    acceso = { role: "AGENT", permissions: ["GET_EQUIPO", "POST_EQUIPO", "PUT_EQUIPO"] };

    render(await TeamPage());

    expect(leerPermisos).not.toHaveBeenCalled();
    expect(screen.queryByTestId("paquetes")).toBeNull();
  });

  it("si no se pueden leer, los paquetes siguen y el formulario lo dice", async () => {
    usuario = sesion("AGENT", "body-shop");
    acceso = { role: "AGENT", permissions: ["GET_EQUIPO", "GET_PAQUETES"] };
    leerPermisos.mockRejectedValue(new Error("503"));

    render(await TeamPage());

    expect(screen.getByTestId("paquetes").textContent).toBe("sin permisos");
  });
});
