import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CANAL_A, CANAL_B, conteos, etiqueta, hilo, NEGOCIO } from "@/lib/pruebas/bandeja";
import type { Conversation } from "@/types";

/** La lista de chats de prueba: aparte de la de clientes y solo con permiso. */
const LEAD = etiqueta("t-lead", "Lead caliente");
const PRUEBA = { id: "c-prueba", label: "Chat de prueba" };
const cliente = hilo(CANAL_A, "+573001", { displayName: "Ana" });
const abierta = hilo(PRUEBA, "prueba-1", { displayName: "Prueba abierta", channel: "prueba", tags: [LEAD] });
const archivada = hilo(PRUEBA, "prueba-2", {
  displayName: "Prueba archivada",
  channel: "prueba",
  status: "RESOLVED",
});

let enElServidor: Conversation[] = [];
const cargar = vi.fn<(n: string, o: Record<string, unknown>) => Promise<unknown>>(async () => ({
  ok: true as const,
  items: enElServidor,
  hasMore: false,
  counts: null,
}));
const buscar = vi.fn<(n: string, t: string, p?: boolean) => Promise<unknown>>(async () => ({ ok: true, items: [] }));

vi.mock("@/lib/actions/inbox", () => ({
  deleteConversationsAction: vi.fn(),
  markReadManyAction: vi.fn(),
  loadInboxPageAction: (n: string, o: Record<string, unknown>) => cargar(n, o),
  buscarEnLaBandejaAction: (n: string, t: string, p?: boolean) => buscar(n, t, p),
}));

let PARAMS = new URLSearchParams();
vi.mock("next/navigation", () => ({
  usePathname: () => "/inbox",
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => PARAMS,
}));

const { InboxPanel } = await import("./inbox-panel");

beforeEach(() => {
  enElServidor = [abierta, archivada];
  cargar.mockClear();
  buscar.mockClear();
});
afterEach(cleanup);

function pintar(query: string, puedeVerPruebas = true) {
  PARAMS = new URLSearchParams(query);
  return render(
    <InboxPanel
      conversations={[cliente]}
      counts={conteos(1)}
      businessId={NEGOCIO}
      currentUserId="u1"
      canDelete={false}
      teamNames={{}}
      numeros={[CANAL_A, CANAL_B]}
      etiquetas={[LEAD]}
      puedeVerPruebas={puedeVerPruebas}
    />,
  );
}

describe("la lista de chats de prueba", () => {
  it("pide los de prueba y los pinta abiertos y archivados, sin los de clientes", async () => {
    pintar("pruebas=1");

    expect(screen.queryByText("Ana")).toBeNull();
    expect(await screen.findByText("Prueba abierta")).toBeTruthy();
    expect(screen.getByText("Prueba archivada")).toBeTruthy();
    expect(screen.queryByText("Ana")).toBeNull();
    expect(cargar.mock.calls[0][1]).toEqual({ pruebas: true });
  });

  it("ignora el numero de la URL y no ofrece elegirlo", async () => {
    pintar(`pruebas=1&numero=${CANAL_A.id}`);

    await screen.findByText("Prueba abierta");
    expect(cargar.mock.calls[0][1].channelId).toBeUndefined();
    expect(screen.queryByText("321 234 1289")).toBeNull();
  });

  it("los hilos y las etiquetas siguen dentro de Pruebas", async () => {
    pintar("pruebas=1");

    await screen.findByText("Prueba abierta");
    const enlaces = screen.getAllByRole("link").map((a) => a.getAttribute("href"));
    expect(enlaces).toContain(`/inbox/${abierta.id}?pruebas=1`);
    expect(enlaces).toContain("/inbox?filtro=t-lead&pruebas=1");
  });

  it("busca dentro de las pruebas", async () => {
    pintar("pruebas=1&q=nevera");

    await waitFor(() => expect(buscar).toHaveBeenCalledWith(NEGOCIO, "nevera", true));
  });

  it("vacia, dice de donde salen", async () => {
    enElServidor = [];
    pintar("pruebas=1");

    expect(await screen.findByText("Sin chats de prueba")).toBeTruthy();
  });

  it("sin el permiso, el parametro no hace nada", () => {
    pintar("pruebas=1", false);

    expect(screen.getByText("Ana")).toBeTruthy();
    expect(cargar).not.toHaveBeenCalled();
  });

  it("en la bandeja de siempre no se piden", () => {
    pintar("");

    expect(screen.getByText("Ana")).toBeTruthy();
    expect(cargar).not.toHaveBeenCalled();
  });
});
