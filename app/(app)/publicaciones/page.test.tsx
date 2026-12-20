import { fireEvent, cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { Access } from "@/lib/permissions";
import type { ExcludedHashtags, RespuestasDeLaRed, Session, SocialPost } from "@/types";

/**
 * La lista de publicaciones dice, de una vez y sin una consulta por tarjeta,
 * en cuales esta apagado el agente. Encendido no se dice nada: es lo normal.
 */
let posts: SocialPost[] = [];
const acceso: Access = { role: "BUSINESS_OWNER", permissions: [] };
const listar = vi.fn(async () => posts);
let hashtags: ExcludedHashtags | null = null;
const leerHashtags = vi.fn(async () => {
  if (!hashtags) throw new Error("sin hashtags");
  return hashtags;
});

vi.mock("@/lib/session", () => ({
  getUser: async (): Promise<Session> => ({
    userId: "u1",
    email: "quien@a.com",
    name: "Quien",
    role: "BUSINESS_OWNER",
    businessId: "negocio-1",
  }),
}));
vi.mock("@/lib/access", () => ({
  getAccess: async () => acceso,
  requirePage: async () => acceso,
}));
vi.mock("@/lib/session-guard", () => ({
  withValidSession: <T,>(consulta: () => Promise<T>) => consulta(),
}));
let canales: { provider: string }[] = [{ provider: "INSTAGRAM" }];
let redes: RespuestasDeLaRed[] | null = null;
const leerRedes = vi.fn(async () => {
  if (!redes) throw new Error("sin redes");
  return redes;
});

vi.mock("@/lib/api", () => ({
  listSocialPosts: () => listar(),
  listChannels: async () => canales,
  getExcludedHashtags: () => leerHashtags(),
  getRespuestasPorRed: () => leerRedes(),
}));
vi.mock("@/components/publicaciones/respuestas-por-red", () => ({
  RespuestasPorRed: ({ redes, puedeEditar }: { redes: RespuestasDeLaRed[]; puedeEditar: boolean }) => (
    <span data-testid="redes">
      {`${redes.map((r) => `${r.provider}:${r.enabled ? "activadas" : "desactivadas"}`).join(",")}|${
        puedeEditar ? "edita" : "solo ve"
      }`}
    </span>
  ),
}));
vi.mock("@/components/publicaciones/hashtags-de-exclusion", () => ({
  HashtagsDeExclusion: ({
    inicial,
    puedeEditar,
  }: {
    inicial: ExcludedHashtags | null;
    puedeEditar: boolean;
  }) => (
    <span data-testid="hashtags">
      {`${inicial?.hashtags.length ?? "sin leer"}|${puedeEditar ? "edita" : "solo ve"}`}
    </span>
  ),
}));
vi.mock("@/components/publicaciones/traer-de-meta", () => ({ TraerDeMeta: () => null }));
vi.mock("@/components/publicaciones/responder-pendientes", () => ({ ResponderPendientes: () => null }));
vi.mock("@/components/publicaciones/diagnostico-meta", () => ({ DiagnosticoMeta: () => null }));

const { default: PublicacionesPage } = await import("./page");

afterEach(() => {
  cleanup();
  listar.mockClear();
  leerHashtags.mockClear();
  leerRedes.mockClear();
  hashtags = null;
  redes = null;
  canales = [{ provider: "INSTAGRAM" }];
  acceso.role = "BUSINESS_OWNER";
  acceso.permissions = [];
});

function publicacion(
  postRef: string,
  titulo: string,
  agentEnabled?: boolean,
  extra: Partial<SocialPost> = {},
): SocialPost {
  return {
    postRef,
    postTitle: titulo,
    provider: "INSTAGRAM",
    total: 0,
    pending: 0,
    lastCommentAt: null,
    createdAt: "2026-11-10T15:00:00Z",
    mediaUrl: null,
    permalink: null,
    ...(agentEnabled === undefined ? {} : { agentEnabled }),
    ...extra,
  };
}

/** Las respuestas automaticas y los hashtags viven en un modal: se abre antes de mirar. */
function abrir() {
  // jsdom no trae showModal.
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.open = true;
  };
  const casilla = screen.queryByRole("button", { name: /Respuestas automaticas/ });
  if (casilla) fireEvent.click(casilla);
}

describe("la lista de publicaciones", () => {
  it("marca solo las que tienen el agente desactivado, con lo que trae la lista", async () => {
    posts = [
      publicacion("P1", "Domingo en familia", false),
      publicacion("P2", "Crea Patrimonio", true),
      publicacion("P3", "Respuesta vieja, sin el campo"),
    ];

    render(await PublicacionesPage({ searchParams: Promise.resolve({}) }));

    const tarjeta = (titulo: string) => screen.getByText(titulo).closest("a") as HTMLElement;
    expect(within(tarjeta("Domingo en familia")).getByText("Agente desactivado")).toBeTruthy();
    expect(within(tarjeta("Crea Patrimonio")).queryByText("Agente desactivado")).toBeNull();
    expect(within(tarjeta("Respuesta vieja, sin el campo")).queryByText("Agente desactivado")).toBeNull();
    expect(listar).toHaveBeenCalledTimes(1);
  });

  it("dice cual esta excluida por un hashtag y cual no se pudo verificar; pendiente no se marca", async () => {
    posts = [
      publicacion("P1", "Sorteo de cumple", true, {
        agentBlockCause: "HASHTAG_EXCLUIDO",
        excludedHashtag: "#SinAgente",
      }),
      publicacion("P2", "Coleccion nueva", true, {
        agentBlockCause: "VERIFICACION_FALLIDA",
      }),
      publicacion("P3", "Nadie la ha mirado", true, {
        agentBlockCause: "VERIFICACION_PENDIENTE",
      }),
      publicacion("P4", "Apagada a mano", false, {
        agentBlockCause: "AGENTE_DESACTIVADO",
      }),
    ];

    render(await PublicacionesPage({ searchParams: Promise.resolve({}) }));

    const tarjeta = (titulo: string) => screen.getByText(titulo).closest("a") as HTMLElement;
    expect(within(tarjeta("Sorteo de cumple")).getByText("Desactivado por #SinAgente")).toBeTruthy();
    expect(within(tarjeta("Sorteo de cumple")).queryByText("Agente desactivado")).toBeNull();
    expect(within(tarjeta("Coleccion nueva")).getByText("Error de verificacion")).toBeTruthy();
    expect(within(tarjeta("Nadie la ha mirado")).queryByText("Error de verificacion")).toBeNull();
    expect(within(tarjeta("Nadie la ha mirado")).queryByText(/Desactivado por/)).toBeNull();
    // El interruptor manda: apagada se dice apagada, sin hablar de hashtags.
    expect(within(tarjeta("Apagada a mano")).getByText("Agente desactivado")).toBeTruthy();
    expect(within(tarjeta("Apagada a mano")).queryByText(/Desactivado por/)).toBeNull();
  });

  it("ensena el boton de hashtags con lo guardado; editarlo pide PUT_PUBLICACIONES", async () => {
    posts = [publicacion("P1", "Una", true)];
    hashtags = {
      hashtags: [{ hashtag: "#sinagente", key: "sinagente", createdAt: null }],
      max: 50,
      closed: 0,
    };

    render(await PublicacionesPage({ searchParams: Promise.resolve({}) }));
    abrir();
    expect(screen.getByTestId("hashtags").textContent).toBe("1|edita");
    cleanup();

    acceso.role = "AGENT";
    acceso.permissions = ["GET_PUBLICACIONES"];
    render(await PublicacionesPage({ searchParams: Promise.resolve({}) }));
    abrir();
    expect(screen.getByTestId("hashtags").textContent).toBe("1|solo ve");
  });

  it("ensena las respuestas automaticas de las redes conectadas, con lo guardado en el servidor", async () => {
    posts = [publicacion("P1", "Una", true)];
    canales = [{ provider: "INSTAGRAM" }, { provider: "FACEBOOK" }];
    redes = [
      { provider: "INSTAGRAM", enabled: false, changedAt: "2026-11-20T15:00:00Z", respondeSola: false, cerrados: 0, dmEnabled: true, enviaDm: false },
      { provider: "FACEBOOK", enabled: true, changedAt: null, respondeSola: true, cerrados: 0, dmEnabled: true, enviaDm: true },
    ];

    render(await PublicacionesPage({ searchParams: Promise.resolve({}) }));

    abrir();
    // Al recargar, la pantalla pinta lo que dice el servidor: Instagram sigue apagado.
    expect(screen.getByTestId("redes").textContent).toBe("INSTAGRAM:desactivadas,FACEBOOK:activadas|edita");
    expect(leerRedes).toHaveBeenCalledTimes(1);
  });

  it("solo las redes conectadas; cambiarlas pide PUT_RESPUESTA_AUTOMATICA", async () => {
    posts = [publicacion("P1", "Una", true)];
    redes = [
      { provider: "INSTAGRAM", enabled: true, changedAt: null, respondeSola: true, cerrados: 0, dmEnabled: true, enviaDm: true },
      { provider: "FACEBOOK", enabled: true, changedAt: null, respondeSola: true, cerrados: 0, dmEnabled: true, enviaDm: true },
    ];

    acceso.role = "AGENT";
    acceso.permissions = ["GET_PUBLICACIONES", "PUT_PUBLICACIONES"];
    render(await PublicacionesPage({ searchParams: Promise.resolve({}) }));
    abrir();
    expect(screen.getByTestId("redes").textContent).toBe("INSTAGRAM:activadas|solo ve");
    cleanup();

    acceso.permissions = ["GET_PUBLICACIONES", "PUT_RESPUESTA_AUTOMATICA"];
    render(await PublicacionesPage({ searchParams: Promise.resolve({}) }));
    abrir();
    expect(screen.getByTestId("redes").textContent).toBe("INSTAGRAM:activadas|edita");
  });

  it("si las respuestas por red no se pueden leer, no se ensena un estado inventado y la lista sale igual", async () => {
    posts = [publicacion("P1", "Una", true)];
    redes = null;

    render(await PublicacionesPage({ searchParams: Promise.resolve({}) }));
    abrir();
    expect(screen.getByText("Una")).toBeTruthy();
    expect(screen.queryByTestId("redes")).toBeNull();
  });

  it("si los hashtags no se pueden leer, la lista sale igual", async () => {
    posts = [publicacion("P1", "Una", true)];
    hashtags = null;

    render(await PublicacionesPage({ searchParams: Promise.resolve({}) }));
    abrir();
    expect(screen.getByText("Una")).toBeTruthy();
    expect(screen.getByTestId("hashtags").textContent).toBe("sin leer|edita");
  });
});
