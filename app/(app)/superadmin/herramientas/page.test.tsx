import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { AgentToolCatalogItem, AgentToolCategory, Session } from "@/types";

/**
 * La puerta de la pantalla. La reja de verdad es el backend (403); lo que se
 * comprueba aqui es que a quien no es superadministrador ni siquiera se le pide
 * el catalogo, y que al que si se le pinta.
 */
let usuario: Session | null = null;
const listar = vi.fn();
const categorias = vi.fn();
const transicion = vi.fn();
const ejecutarLote = vi.fn();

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
}));
vi.mock("@/lib/session", () => ({ getUser: async () => usuario }));
vi.mock("@/lib/session-guard", () => ({
  withValidSession: <T,>(consulta: () => Promise<T>) => consulta(),
}));
vi.mock("@/lib/api", () => ({
  listPlatformAgentTools: (...args: unknown[]) => listar(...args),
  listPlatformAgentToolCategories: (...args: unknown[]) => categorias(...args),
  getGovernanceOverview: (...args: unknown[]) => transicion(...args),
}));
vi.mock("@/lib/actions/gobierno-de-herramientas", () => ({
  ejecutarLoteAction: (...args: unknown[]) => ejecutarLote(...args),
  vistaGlobalDelGobiernoAction: vi.fn(),
}));
vi.mock("@/lib/actions/herramientas-de-la-plataforma", () => ({
  guardarHerramientaDelCatalogoAction: vi.fn(),
  fichaDeHerramientaAction: vi.fn(),
}));

const { default: HerramientasDeLosAgentesPage } = await import("./page");

afterEach(() => {
  cleanup();
  listar.mockReset();
  categorias.mockReset();
  transicion.mockReset();
  ejecutarLote.mockReset();
  usuario = null;
});

function sesion(role: Session["role"]): Session {
  return { userId: "u1", email: "quien@a.com", name: "Quien", role, businessId: role === "SUPER_ADMIN" ? null : "n1" };
}

describe("la pantalla del catalogo de herramientas", () => {
  it.each(["BUSINESS_OWNER", "AGENT"] as const)(
    "a un %s lo manda a la raiz sin pedir nada al backend",
    async (rol) => {
      usuario = sesion(rol);

      await expect(HerramientasDeLosAgentesPage()).rejects.toMatchObject({ destino: "/" });
      expect(listar).not.toHaveBeenCalled();
      expect(categorias).not.toHaveBeenCalled();
      expect(transicion).not.toHaveBeenCalled();
    },
  );

  it("sin sesion, tambien a la raiz", async () => {
    await expect(HerramientasDeLosAgentesPage()).rejects.toMatchObject({ destino: "/" });
    expect(listar).not.toHaveBeenCalled();
  });

  it("a un superadministrador le pinta el catalogo que manda el backend", async () => {
    usuario = sesion("SUPER_ADMIN");
    const sedes: AgentToolCatalogItem = {
      key: "consultar_sedes",
      label: "Consultar sedes",
      description: "Dice que sede le queda cerca.",
      status: "PUBLICADA",
      categories: ["SEDES"],
      requiredModules: ["BRANCHES"],
      assignmentMode: "MANUAL",
      teamOnly: false,
      inCode: true,
      registered: true,
      publishable: true,
      mandatory: false,
      warnings: [],
    };
    const lista: AgentToolCategory[] = [
      { key: "SEDES", label: "Sedes", position: 80, productModule: "BRANCHES", system: false },
    ];
    listar.mockResolvedValue([sedes]);
    categorias.mockResolvedValue(lista);
    transicion.mockResolvedValue({
      negocios: [], herramientasQueFaltan: [], maximoPorLote: 10,
      totales: { negocios: 0, legado: 0, sombra: 0, gobernado: 0, herenciaDelNegocioCompleta: 0, agentes: 0,
        agentesCompletos: 0, agentesNuevos: 0, agentesPendientes: 0, agentesSinMarca: 0, conInconsistencias: 0,
        conDiferenciasTecnicas: 0, conExcepcionesPendientes: 0, paraHerenciaDelNegocio: 0, paraHerenciaDeLosAgentes: 0,
        paraSombra: 0, listosParaGobernado: 0, conError: 0 },
    });

    render(await HerramientasDeLosAgentesPage());

    expect(screen.getByText("Herramientas de los agentes")).toBeTruthy();
    expect(screen.getByText("Consultar sedes")).toBeTruthy();
    expect(screen.getByText("Dice que sede le queda cerca.")).toBeTruthy();
    expect(listar).toHaveBeenCalledTimes(1);
    expect(categorias).toHaveBeenCalledTimes(1);
    // La transicion de todos los negocios (fase 5): se lee, no se ejecuta nada.
    expect(screen.getByText("Transicion al gobierno de herramientas")).toBeTruthy();
    expect(transicion).toHaveBeenCalledTimes(1);
    expect(ejecutarLote).not.toHaveBeenCalled();
  });

  it("si la transicion no se puede leer, el catalogo se pinta igual y lo dice", async () => {
    usuario = sesion("SUPER_ADMIN");
    listar.mockResolvedValue([]);
    categorias.mockResolvedValue([]);
    transicion.mockRejectedValue(new Error("caido"));

    render(await HerramientasDeLosAgentesPage());

    expect(screen.getByText("Herramientas de los agentes")).toBeTruthy();
    expect(screen.getByText("No se pudo leer el estado de los negocios.")).toBeTruthy();
  });
});
