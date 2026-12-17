import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { Session, SuperAdminActivityPage, SuperAdminRoster } from "@/types";

/**
 * La puerta de la pantalla. La reja de verdad es el backend (403); lo que se
 * comprueba aqui es que a quien no es superadministrador ni siquiera se le
 * piden las cuentas, y que al que si se le pintan.
 */
let usuario: Session | null = null;
const listar = vi.fn();
const historial = vi.fn();

class Redirigido extends Error {
  constructor(readonly destino: string) {
    super(`redirect ${destino}`);
  }
}

vi.mock("next/navigation", () => ({
  redirect: (destino: string) => {
    throw new Redirigido(destino);
  },
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/lib/session", () => ({ getUser: async () => usuario }));
vi.mock("@/lib/session-guard", () => ({
  withValidSession: <T,>(consulta: () => Promise<T>) => consulta(),
}));
vi.mock("@/lib/api", () => ({
  listSuperAdmins: (...args: unknown[]) => listar(...args),
  listSuperAdminActivity: (...args: unknown[]) => historial(...args),
}));
vi.mock("@/lib/actions/superadmins", () => ({
  createSuperAdminAction: vi.fn(),
  changeSuperAdminAction: vi.fn(),
}));

const { default: SuperadministradoresPage } = await import("./page");

afterEach(() => {
  cleanup();
  listar.mockReset();
  historial.mockReset();
  usuario = null;
});

function sesion(role: Session["role"]): Session {
  return { userId: "u1", email: "quien@a.com", name: "Quien", role, businessId: role === "SUPER_ADMIN" ? null : "n1" };
}

const pagina = (page?: string, action?: string) =>
  SuperadministradoresPage({ searchParams: Promise.resolve({ page, action }) });

describe("la pantalla de superadministradores", () => {
  it.each(["BUSINESS_OWNER", "AGENT"] as const)(
    "a un %s lo manda a la raiz sin pedir nada al backend",
    async (rol) => {
      usuario = sesion(rol);

      await expect(pagina()).rejects.toMatchObject({ destino: "/" });
      expect(listar).not.toHaveBeenCalled();
      expect(historial).not.toHaveBeenCalled();
    },
  );

  it("sin sesion, tambien a la raiz", async () => {
    await expect(pagina()).rejects.toMatchObject({ destino: "/" });
    expect(listar).not.toHaveBeenCalled();
  });

  it("a un superadministrador le pinta las cuentas y el historial de la pagina pedida", async () => {
    usuario = sesion("SUPER_ADMIN");
    const roster: SuperAdminRoster = {
      items: [
        {
          id: "11111111-1111-1111-1111-111111111111",
          name: "Raiz",
          email: "raiz@mezzi.app",
          enabled: true,
          status: "ACTIVE",
          createdAt: "2026-09-01T10:00:00Z",
          lastLoginAt: null,
          secondFactor: false,
          self: true,
        },
      ],
      confirmationNeedsCode: false,
    };
    const vacio: SuperAdminActivityPage = { items: [], total: 0, page: 2, size: 20 };
    listar.mockResolvedValue(roster);
    historial.mockResolvedValue(vacio);

    render(await pagina("2"));

    expect(screen.getByRole("heading", { name: "Superadministradores" })).toBeTruthy();
    expect(screen.getAllByText("raiz@mezzi.app").length).toBeGreaterThan(0);
    expect(historial).toHaveBeenCalledWith(2, undefined);
  });

  it("el filtro del historial viaja al backend solo si es una accion del historial", async () => {
    usuario = sesion("SUPER_ADMIN");
    listar.mockResolvedValue({ items: [], confirmationNeedsCode: false });
    historial.mockResolvedValue({ items: [], total: 0, page: 0, size: 20 });

    render(await pagina(undefined, "SUPER_ADMIN_CREATED"));
    expect(historial).toHaveBeenLastCalledWith(0, "SUPER_ADMIN_CREATED");
    expect(screen.getByText("Sin altas")).toBeTruthy();
    cleanup();

    // Lo que no sea una accion del historial se ignora: un 400 del backend
    // tumbaria la pantalla entera por un parametro de la URL.
    render(await pagina(undefined, "USER_DEACTIVATED"));
    expect(historial).toHaveBeenLastCalledWith(0, undefined);
    expect(screen.getByText("Todavia no hay movimientos")).toBeTruthy();
  });
});
