import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { Access } from "@/lib/permissions";
import type { CatalogPriorities, Session } from "@/types";

/**
 * La pagina de Tienda > Prioridades: que pinta si el estado no se pudo leer, y
 * con que permiso le pasa los datos a la pantalla.
 */
let usuario: Session | null = null;
let acceso: Access = { role: null, permissions: [] };
const leerPrioridades = vi.fn();
const leerProductos = vi.fn();

vi.mock("@/lib/session", () => ({ getUser: async () => usuario }));
vi.mock("@/lib/access", () => ({ getAccess: async () => acceso, requirePage: async () => acceso }));
vi.mock("@/lib/session-guard", () => ({
  withValidSession: <T,>(consulta: () => Promise<T>) => consulta(),
}));
vi.mock("@/lib/api", () => {
  class BackendError extends Error {
    constructor(
      readonly status: number,
      readonly code: string,
      message: string,
    ) {
      super(message);
    }
  }
  return {
    BackendError,
    getCatalogPriorities: (...args: unknown[]) => leerPrioridades(...args),
    listProducts: (...args: unknown[]) => leerProductos(...args),
  };
});
// La pantalla tiene su propia prueba: aqui solo importa con que se la llama.
vi.mock("@/components/admin/prioridades-admin", () => ({
  PrioridadesAdmin: ({ puedeEditar, prioridades }: { puedeEditar: boolean; prioridades: CatalogPriorities }) => (
    <p>
      pantalla {puedeEditar ? "editable" : "solo lectura"} con {prioridades.brands.length} marcas
    </p>
  ),
}));

const { default: PrioridadesPage } = await import("./page");
const { BackendError } = await import("@/lib/api");

const NEGOCIO = "b0000000-0000-0000-0000-000000000001";
const ESTADO: CatalogPriorities = {
  externalStore: null,
  brands: [{ key: "kaba", label: "Kaba", spellings: ["Kaba"], products: 1, sellable: 1, prioritized: false }],
  products: [],
};

function entrar(role: Access["role"], permissions: Access["permissions"] = []) {
  usuario = { userId: "u1", email: "u@tienda.com", name: "Adriana", role: role ?? "AGENT", businessId: NEGOCIO };
  acceso = { role, permissions };
}

afterEach(() => {
  cleanup();
  leerPrioridades.mockReset();
  leerProductos.mockReset();
});

describe("Tienda > Prioridades (pagina)", () => {
  it("si el estado no se pudo leer, lo dice y no ensena controles", async () => {
    entrar("BUSINESS_OWNER");
    leerPrioridades.mockRejectedValue(new BackendError(500, "error", "Se cayo la base"));
    leerProductos.mockResolvedValue([]);

    render(await PrioridadesPage());

    expect(screen.getByRole("heading", { name: "Prioridades del agente" })).toBeTruthy();
    expect(screen.getByText("No se pudieron cargar las prioridades")).toBeTruthy();
    expect(screen.getByText("Se cayo la base")).toBeTruthy();
    expect(screen.queryByText(/pantalla/)).toBeNull();
  });

  it("carga las dos cosas del negocio de la sesion y deja editar a quien administra la tienda", async () => {
    entrar("BUSINESS_OWNER");
    leerPrioridades.mockResolvedValue(ESTADO);
    leerProductos.mockResolvedValue([]);

    render(await PrioridadesPage());

    expect(leerPrioridades).toHaveBeenCalledWith(NEGOCIO);
    expect(leerProductos).toHaveBeenCalledWith(NEGOCIO);
    expect(screen.getByText("pantalla editable con 1 marcas")).toBeTruthy();
  });

  it("un asesor sin MANAGE_SETTINGS la ve en solo lectura", async () => {
    entrar("AGENT", []);
    leerPrioridades.mockResolvedValue(ESTADO);
    leerProductos.mockResolvedValue([]);

    render(await PrioridadesPage());

    expect(screen.getByText("pantalla solo lectura con 1 marcas")).toBeTruthy();
  });
});
