import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { Access } from "@/lib/permissions";
import type { AiAgent, PostAgent, PostKeyword, Session, SocialComment } from "@/types";

/**
 * Abrir una publicacion: lo que se ve segun lo que conteste el backend.
 *
 * Existe por un 404 enganoso: toda publicacion recien salida aparece en el
 * listado con "0 comentarios", y al abrirla la pagina decia que no existia.
 * Un hilo vacio no es una publicacion inexistente, y un fallo de Meta
 * tampoco: cada uno se pinta distinto.
 */
let usuario: Session | null = null;
let acceso: Access = { role: null, permissions: [] };
const hilo = vi.fn();
const palabraClave = vi.fn();
const ajustes = vi.fn();
const agentes = vi.fn();
const agenteDeLaPublicacion = vi.fn();

class NoEncontrado extends Error {}

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new NoEncontrado("not found");
  },
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));
vi.mock("@/lib/session", () => ({ getUser: async () => usuario }));
vi.mock("@/lib/access", () => ({
  getAccess: async () => acceso,
  requirePage: async () => acceso,
}));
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
    getSocialThread: (...args: unknown[]) => hilo(...args),
    getPostKeyword: (...args: unknown[]) => palabraClave(...args),
    listProducts: async () => [],
    getInstagramAutoReply: (...args: unknown[]) => ajustes(...args),
    listAgents: (...args: unknown[]) => agentes(...args),
    // Siempre una promesa, como la de verdad: sin configurar la prueba, null.
    getPostAgent: async (...args: unknown[]) => (await agenteDeLaPublicacion(...args)) ?? null,
  };
});
vi.mock("@/lib/actions/comentarios", () => ({
  escribirAlInternoAction: vi.fn(),
  responderComentarioAction: vi.fn(),
  sugerirComentarioAction: vi.fn(),
  marcarRevisadoAction: vi.fn(async () => ({})),
  importarComentariosAction: vi.fn(async () => ({})),
}));
// Las cajas de configuracion se sustituyen: aqui solo importa que la pagina
// decida bien si salen y con que.
vi.mock("@/components/publicaciones/configurar-campana", () => ({
  ConfigurarCampana: ({ conPalabraClave }: { conPalabraClave: boolean }) => (
    <div data-testid="campana">{conPalabraClave ? "con palabra clave" : "sin palabra clave"}</div>
  ),
}));
vi.mock("@/components/publicaciones/configurar-respuesta", () => ({
  ConfigurarRespuesta: ({ agente }: { agente: AiAgent | null }) => (
    <div data-testid="respuesta">{agente ? `contesta ${agente.name}` : "sin agente"}</div>
  ),
}));
vi.mock("@/components/publicaciones/responder-pendientes", () => ({
  ResponderPendientes: () => null,
}));
vi.mock("@/components/publicaciones/agente-de-la-publicacion", () => ({
  AgenteDeLaPublicacion: ({ agente, puedeEditar }: { agente: PostAgent; puedeEditar: boolean }) => (
    <div data-testid="agente">
      {`${agente.provider} ${agente.enabled ? "habilitado" : "desactivado"} ${puedeEditar ? "editable" : "solo lectura"}`}
    </div>
  ),
}));

const { BackendError } = await import("@/lib/api");
const { default: PublicacionPage } = await import("./page");

afterEach(() => {
  cleanup();
  hilo.mockReset();
  palabraClave.mockReset();
  ajustes.mockReset();
  agentes.mockReset();
  agenteDeLaPublicacion.mockReset();
  usuario = null;
  acceso = { role: null, permissions: [] };
});

const DUENO: Session = {
  userId: "u1",
  email: "quien@a.com",
  name: "Quien",
  role: "BUSINESS_OWNER",
  businessId: "negocio-1",
};

const PALABRA: PostKeyword = { keyword: "PATRIMONIO", efectiva: "PATRIMONIO", productId: null };

function comentario(provider: string): SocialComment {
  return {
    id: "c1",
    provider,
    authorName: "Camila",
    text: "cuanto vale?",
    fromBusiness: false,
    pending: true,
    reply: null,
    createdAt: "2026-10-14T17:00:00Z",
    answeredAt: null,
    privateReply: null,
    privateReplyAt: null,
    canWritePrivately: true,
    autoStatus: null,
    autoIntent: null,
    autoReason: null,
    autoKeyword: null,
    autoError: null,
  };
}

function agenteDeInstagram(): AiAgent {
  return { id: "a1", name: "Sofia", enabled: true, autoReply: true, channel: "INSTAGRAM" } as AiAgent;
}

/** El dueno, con su permiso de ajustes, abriendo una publicacion. */
function comoDueno() {
  usuario = DUENO;
  acceso = { role: "BUSINESS_OWNER", permissions: [] };
  palabraClave.mockResolvedValue(PALABRA);
  ajustes.mockResolvedValue({ lista: true });
  agentes.mockResolvedValue([]);
}

const abrir = (postRef = "18087576095290719") =>
  PublicacionPage({ params: Promise.resolve({ postRef }) });

describe("abrir una publicacion", () => {
  it("sin comentarios ensena el estado vacio y el boton de sincronizar, no un 404", async () => {
    comoDueno();
    hilo.mockResolvedValue([]);

    render(await abrir());

    expect(hilo).toHaveBeenCalledWith("negocio-1", "18087576095290719");
    expect(screen.getByText("Todavia no tiene comentarios")).toBeTruthy();
    expect(screen.getByRole("button", { name: /Sincronizar/ })).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("sin comentarios no se sabe la red: la palabra clave, que es de Instagram, no sale", async () => {
    comoDueno();
    hilo.mockResolvedValue([]);

    render(await abrir());

    expect(screen.getByTestId("campana").textContent).toBe("sin palabra clave");
  });

  it("sin comentarios y con un agente de redes, no dice quien contesta", async () => {
    // Sin la red no se sabe si contesta Sofia o la plantilla: decir "sin
    // agente" seria mentir si la publicacion es de Instagram.
    comoDueno();
    agentes.mockResolvedValue([agenteDeInstagram()]);
    hilo.mockResolvedValue([]);

    render(await abrir());

    expect(screen.queryByTestId("respuesta")).toBeNull();
  });

  it("con comentarios de Instagram, la red sale del hilo como siempre", async () => {
    comoDueno();
    agentes.mockResolvedValue([agenteDeInstagram()]);
    hilo.mockResolvedValue([comentario("INSTAGRAM")]);

    render(await abrir());

    expect(screen.getAllByText("Camila").length).toBeGreaterThan(0);
    expect(screen.getByTestId("campana").textContent).toBe("con palabra clave");
    expect(screen.getByTestId("respuesta").textContent).toBe("contesta Sofia");
    expect(screen.queryByText("Todavia no tiene comentarios")).toBeNull();
  });

  it("un asesor sin permiso de ajustes ve el vacio sin el boton de sincronizar", async () => {
    usuario = { ...DUENO, role: "AGENT" };
    acceso = { role: "AGENT", permissions: [] };
    palabraClave.mockResolvedValue(null);
    ajustes.mockResolvedValue(null);
    agentes.mockResolvedValue([]);
    hilo.mockResolvedValue([]);

    render(await abrir());

    expect(screen.getByText("Todavia no tiene comentarios")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Sincronizar/ })).toBeNull();
  });

  it("si el backend dice que no existe, es un 404", async () => {
    comoDueno();
    hilo.mockRejectedValue(
      new BackendError(404, "not_found", "Meta dice que esa publicacion no existe."),
    );

    await expect(abrir()).rejects.toBeInstanceOf(NoEncontrado);
  });

  it("si Meta no deja leer, se ve el motivo y no un 404 ni una pantalla rota", async () => {
    comoDueno();
    const motivo =
      "No se pudo consultar los comentarios: Falta el permiso 'pages_read_user_content'";
    hilo.mockRejectedValue(new BackendError(502, "provider_error", motivo));

    render(await abrir());

    const aviso = screen.getByRole("alert");
    expect(aviso.textContent).toContain("No se pudieron leer los comentarios de Meta");
    expect(aviso.textContent).toContain(motivo);
    expect(screen.queryByText("Todavia no tiene comentarios")).toBeNull();
  });

  it("el agente de la publicacion sale aunque no haya comentarios, con la red que dice el servidor", async () => {
    comoDueno();
    hilo.mockResolvedValue([]);
    agenteDeLaPublicacion.mockResolvedValue({
      postRef: "18087576095290719",
      provider: "FACEBOOK",
      channelId: "canal-fb",
      enabled: false,
      reason: "Agente desactivado en esta publicacion.",
      changedAt: "2026-11-11T15:00:00Z",
    } satisfies PostAgent);

    render(await abrir());

    expect(agenteDeLaPublicacion).toHaveBeenCalledWith("negocio-1", "18087576095290719");
    expect(screen.getByTestId("agente").textContent).toBe("FACEBOOK desactivado editable");
  });

  it("quien solo puede ver la publicacion ve el agente en solo lectura, sin las otras cajas", async () => {
    usuario = { ...DUENO, role: "AGENT" };
    acceso = { role: "AGENT", permissions: ["GET_PUBLICACIONES"] };
    palabraClave.mockResolvedValue(PALABRA);
    ajustes.mockResolvedValue({ lista: true });
    agentes.mockResolvedValue([]);
    hilo.mockResolvedValue([comentario("INSTAGRAM")]);
    agenteDeLaPublicacion.mockResolvedValue({
      postRef: "18087576095290719",
      provider: "INSTAGRAM",
      channelId: "canal-ig",
      enabled: true,
      reason: null,
      changedAt: null,
    } satisfies PostAgent);

    render(await abrir());

    expect(screen.getByTestId("agente").textContent).toBe("INSTAGRAM habilitado solo lectura");
    expect(screen.queryByTestId("campana")).toBeNull();
    expect(screen.queryByTestId("respuesta")).toBeNull();
  });

  it("si no se puede leer el estado del agente, no se pinta un interruptor que diga algo falso", async () => {
    comoDueno();
    hilo.mockResolvedValue([comentario("INSTAGRAM")]);
    agenteDeLaPublicacion.mockRejectedValue(
      new BackendError(404, "not_found", "No encontramos esa publicacion."),
    );

    render(await abrir());

    expect(screen.queryByTestId("agente")).toBeNull();
    expect(screen.getAllByText("Camila").length).toBeGreaterThan(0);
    expect(screen.getByTestId("campana")).toBeTruthy();
  });

  it("lo que no es un error del backend sigue subiendo", async () => {
    // Una redireccion de withValidSession (sesion caducada) o un fallo nuestro
    // no se pueden convertir en un aviso: tienen que llegar a Next.
    comoDueno();
    hilo.mockRejectedValue(new Error("NEXT_REDIRECT"));

    await expect(abrir()).rejects.toThrow("NEXT_REDIRECT");
  });
});
