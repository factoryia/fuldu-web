import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { Session, Vacancy } from "@/types";

/**
 * Cada pantalla de modulo se cierra en la pagina, no solo en el menu.
 *
 * Hasta el 3 nov 2026 los permisos de Tienda, Reservas, Eventos, Campanas,
 * Abastecimiento y Publicaciones solo escondian el icono, y PQRS, Vacantes y
 * Sedes no tenian permiso propio: tecleando la URL se abria cualquiera. Aqui
 * se llama a cada pagina como lo haria Next y se mira que sin el permiso no
 * pase de la puerta ni le pida nada al backend.
 */
let usuario: Session | null = null;
let permitidos = new Set<string>();
const pedidos = vi.fn();
const respuestas: Record<string, unknown> = {};

class SinAcceso extends Error {
  constructor(readonly permiso: string) {
    super(`sin ${permiso}`);
  }
}

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({
  redirect: (a: string) => {
    throw new Error(`redirect ${a}`);
  },
  notFound: () => {
    throw new Error("not found");
  },
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/lib/session", () => ({ getUser: async () => usuario, getSession: async () => null }));
vi.mock("@/lib/access", () => {
  const acceso = () => ({ role: "AGENT" as const, permissions: [...permitidos] });
  return {
    getAccess: async () => acceso(),
    requirePage: async (...algunos: string[]) => {
      if (!algunos.some((p) => permitidos.has(p))) throw new SinAcceso(algunos[0]);
      return acceso();
    },
  };
});
vi.mock("@/lib/session-guard", () => ({
  withValidSession: <T,>(consulta: () => Promise<T>) => consulta(),
}));
vi.mock("@/lib/require-module", () => ({ businessHasModule: async () => true }));
// Todo lo que va al backend queda anotado; sin respuesta preparada, falla.
vi.mock("@/lib/api", async (importOriginal) => {
  const real = await importOriginal<Record<string, unknown>>();
  return Object.fromEntries(
    Object.entries(real).map(([nombre, valor]) => [
      nombre,
      typeof valor === "function" && /^[a-z]/.test(nombre)
        ? (...args: unknown[]) => {
            pedidos(nombre, ...args);
            return nombre in respuestas
              ? Promise.resolve(respuestas[nombre])
              : Promise.reject(new Error(`sin respuesta para ${nombre}`));
          }
        : valor,
    ]),
  );
});
vi.mock("@/lib/actions/vacantes", () => ({
  createVacancyAction: vi.fn(),
  updateVacancyAction: vi.fn(),
  updateVacancyCountAction: vi.fn(),
  deleteVacancyAction: vi.fn(),
}));

afterEach(() => {
  cleanup();
  pedidos.mockReset();
  for (const k of Object.keys(respuestas)) delete respuestas[k];
  usuario = null;
  permitidos = new Set();
});

const PROPS = {
  searchParams: Promise.resolve({}),
  params: Promise.resolve({ id: "p1", postRef: "p1", versionId: "v1" }),
  children: null,
};

/** La pagina (o el layout) de cada pantalla de modulo y el permiso que la abre. */
const PANTALLAS: ReadonlyArray<[string, string, () => Promise<{ default: (p: typeof PROPS) => unknown }>]> = [
  ["/pqrs", "GET_PQRS", () => import("./pqrs/page")],
  ["/vacantes", "GET_VACANTES", () => import("./vacantes/page")],
  ["/sedes", "GET_SEDES", () => import("./sedes/page")],
  ["/admin (todo)", "GET_PRODUCTOS", () => import("./admin/layout")],
  ["/reservas", "GET_RESERVAS", () => import("./reservas/page")],
  ["/eventos", "GET_EVENTOS", () => import("./eventos/page")],
  ["/campanas", "GET_CAMPANAS", () => import("./campanas/page")],
  ["/abastecimiento", "GET_ABASTECIMIENTO", () => import("./abastecimiento/page")],
  ["/abastecimiento/demo", "GET_ABASTECIMIENTO", () => import("./abastecimiento/demo/page")],
  ["/control", "GET_PEDIDOS_ABASTECIMIENTO", () => import("./control/page")],
  ["/bodega", "GET_PEDIDOS_ABASTECIMIENTO", () => import("./bodega/page")],
  ["/stock", "GET_LIMITES_STOCK", () => import("./stock/page")],
  // Abre con consultar o con administrar; aqui se prueba con el de administrar.
  ["/profesiogramas", "PUT_PROFESIOGRAMAS", () => import("./profesiogramas/page")],
  ["/profesiogramas/versiones/[versionId]", "PUT_PROFESIOGRAMAS", () => import("./profesiogramas/versiones/[versionId]/page")],
  // /flota (los vencimientos) abre con cualquiera de los dos permisos: se prueba abajo.
  ["/flota/vehiculos", "GET_VEHICULOS", () => import("./flota/vehiculos/page")],
  ["/flota/mantenimiento", "GET_VEHICULOS", () => import("./flota/mantenimiento/page")],
  ["/flota/conductores", "GET_CONDUCTORES", () => import("./flota/conductores/page")],
  ["/flota/clientes", "GET_CONTRATOS", () => import("./flota/clientes/page")],
  ["/flota/contratos", "GET_CONTRATOS", () => import("./flota/contratos/page")],
  ["/flota/requisitos", "GET_CONTRATOS", () => import("./flota/requisitos/page")],
  ["/flota/programacion", "GET_PROGRAMACION", () => import("./flota/programacion/page")],
  ["/flota/mensual", "GET_PROGRAMACION", () => import("./flota/mensual/page")],
  ["/flota/mis-servicios", "GET_MIS_SERVICIOS", () => import("./flota/mis-servicios/page")],
  ["/publicaciones", "GET_PUBLICACIONES", () => import("./publicaciones/page")],
  ["/publicaciones/[postRef]", "GET_PUBLICACIONES", () => import("./publicaciones/[postRef]/page")],
];

function asesor(): Session {
  return { userId: "u1", email: "quien@a.com", name: "Quien", role: "AGENT", businessId: "b1" };
}

async function abrir(cargar: () => Promise<{ default: (p: typeof PROPS) => unknown }>) {
  const { default: pagina } = await cargar();
  return pagina(PROPS);
}

describe("Pantallas de modulo por URL", () => {
  it.each(PANTALLAS)("%s sin %s no abre ni pide datos", async (_ruta, permiso, cargar) => {
    usuario = asesor();
    // Todos los demas permisos de pantalla, menos el suyo.
    permitidos = new Set(
      PANTALLAS.map(([, p]) => p).filter((p) => p !== permiso).concat("POST_PQRS", "PUT_SEDES", "DELETE_VACANTES", "PUT_PRODUCTOS"),
    );

    await expect(abrir(cargar)).rejects.toMatchObject({ permiso });
    expect(pedidos).not.toHaveBeenCalled();
  });

  it.each(PANTALLAS)("%s con %s pasa la puerta", async (_ruta, permiso, cargar) => {
    usuario = asesor();
    permitidos = new Set([permiso]);

    // Pasada la puerta puede fallar por los datos de prueba, pero no por permiso.
    const resultado = await abrir(cargar).then(
      () => null,
      (e: unknown) => e,
    );
    expect(resultado).not.toBeInstanceOf(SinAcceso);
  });
});

describe("Flota", () => {
  it("sin permiso de vehiculos ni de conductores, los vencimientos no abren ni piden datos", async () => {
    usuario = asesor();
    permitidos = new Set(["GET_PQRS"]);

    await expect(abrir(() => import("./flota/page"))).rejects.toBeInstanceOf(SinAcceso);
    expect(pedidos).not.toHaveBeenCalled();
  });

  it("con solo el de conductores, si abren", async () => {
    usuario = asesor();
    permitidos = new Set(["GET_CONDUCTORES"]);
    respuestas.getVencimientosDeFlota = [];

    await abrir(() => import("./flota/page"));

    expect(pedidos.mock.calls).toEqual([["getVencimientosDeFlota", "b1"]]);
  });

  it("con solo el de contratos, el menu lleva a los contratos y no se piden los vehiculos", async () => {
    usuario = asesor();
    permitidos = new Set(["GET_CONTRATOS"]);
    await expect(abrir(() => import("./flota/page"))).rejects.toThrow("redirect /flota/contratos");
    await expect(abrir(() => import("./flota/listas/page"))).rejects.toBeInstanceOf(SinAcceso);
    expect(pedidos).not.toHaveBeenCalled();

    respuestas.getClientesDeTransporte = [];
    respuestas.getContratos = [];
    await abrir(() => import("./flota/contratos/page"));
    expect(pedidos.mock.calls.map(([que]) => que)).toEqual(["getClientesDeTransporte", "getContratos"]);
  });

  it("el conductor entra a su agenda, y un servicio abre para el o para quien programa", async () => {
    usuario = asesor();
    permitidos = new Set(["GET_MIS_SERVICIOS"]);
    await expect(abrir(() => import("./flota/page"))).rejects.toThrow("redirect /flota/mis-servicios");
    // Al iniciar sesion todo asesor va a la bandeja.
    await expect(abrir(() => import("./inbox/layout"))).rejects.toThrow("redirect /flota/mis-servicios");
    // Mirar no alcanza para hacer el preoperacional.
    await expect(abrir(() => import("./flota/servicios/[id]/preoperacional/page"))).rejects.toBeInstanceOf(SinAcceso);
    expect(pedidos).not.toHaveBeenCalled();

    for (const permiso of ["GET_MIS_SERVICIOS", "GET_PROGRAMACION"]) {
      permitidos = new Set([permiso]);
      const r = await abrir(() => import("./flota/servicios/[id]/page")).then(() => null, (e: unknown) => e);
      expect(r).not.toBeInstanceOf(SinAcceso);
    }
    permitidos = new Set(["GET_CONTRATOS"]);
    await expect(abrir(() => import("./flota/servicios/[id]/page"))).rejects.toBeInstanceOf(SinAcceso);
  });

  it("los preoperacionales piden los dos permisos: dicen quien reviso que vehiculo", async () => {
    usuario = asesor();
    permitidos = new Set(["GET_VEHICULOS", "PUT_VEHICULOS"]);

    await expect(abrir(() => import("./flota/preoperacionales/page"))).rejects.toBeInstanceOf(SinAcceso);
    await expect(abrir(() => import("./flota/preoperacionales/nuevo/page"))).rejects.toBeInstanceOf(SinAcceso);
    await expect(abrir(() => import("./flota/preoperacionales/[id]/page"))).rejects.toBeInstanceOf(SinAcceso);
    expect(pedidos).not.toHaveBeenCalled();
  });

  it("las listas abren con cualquiera de los dos, y sin ninguno no", async () => {
    usuario = asesor();
    permitidos = new Set(["GET_PQRS"]);
    await expect(abrir(() => import("./flota/listas/page"))).rejects.toBeInstanceOf(SinAcceso);
    expect(pedidos).not.toHaveBeenCalled();

    permitidos = new Set(["GET_CONDUCTORES"]);
    respuestas.getCatalogoDeFlota = [];
    await abrir(() => import("./flota/listas/page"));
    expect(pedidos.mock.calls).toEqual([["getCatalogoDeFlota", "b1"]]);
  });
});

describe("Eventos y Reservas", () => {
  it("sin la pantalla de Reservas, Eventos no pide las reservas de cada evento", async () => {
    usuario = asesor();
    permitidos = new Set(["GET_EVENTOS"]);
    respuestas.getEventos = [];

    await abrir(() => import("./eventos/page"));

    expect(pedidos).toHaveBeenCalledWith("getEventos", "b1");
    expect(pedidos.mock.calls.map(([nombre]) => nombre)).not.toContain("listReservations");
  });

  it("con las dos pantallas, si las pide", async () => {
    usuario = asesor();
    permitidos = new Set(["GET_EVENTOS", "GET_RESERVAS"]);
    respuestas.getEventos = [];
    respuestas.listReservations = [];

    await abrir(() => import("./eventos/page"));

    expect(pedidos.mock.calls.map(([nombre]) => nombre)).toContain("listReservations");
  });
});

describe("Vacantes", () => {
  const VACANTE: Vacancy = {
    id: "v1",
    city: "Bogota",
    branch: "Centro",
    vacancyName: "Mesero",
    vacancyCount: 2,
    createdAt: "2026-11-03T12:00:00Z",
  };

  it("con ver y modificar se listan sin botones de crear ni eliminar", async () => {
    usuario = asesor();
    permitidos = new Set(["GET_VACANTES", "PUT_VACANTES"]);
    respuestas.listVacancies = [VACANTE];

    render((await abrir(() => import("./vacantes/page"))) as React.ReactElement);

    expect(screen.getAllByText("Mesero").length).toBeGreaterThan(0);
    expect(screen.queryByRole("button", { name: /Nueva vacante/ })).toBeNull();
    expect(screen.queryByRole("button", { name: "Eliminar Mesero" })).toBeNull();
  });

  it("con crear y eliminar aparecen esos botones", async () => {
    usuario = asesor();
    permitidos = new Set(["GET_VACANTES", "POST_VACANTES", "DELETE_VACANTES"]);
    respuestas.listVacancies = [VACANTE];

    render((await abrir(() => import("./vacantes/page"))) as React.ReactElement);

    expect(screen.getByRole("button", { name: /Nueva vacante/ })).toBeTruthy();
    expect(screen.getAllByRole("button", { name: "Eliminar Mesero" }).length).toBeGreaterThan(0);
  });
});
