import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { conteos, hilo, NEGOCIO } from "@/lib/pruebas/bandeja";
import { buscaElUsuario, conArroba } from "@/lib/usuario-del-contacto";
import type { Conversation } from "@/types";

import { ContactUsername } from "./contact-username";

/**
 * El @usuario de Instagram en la bandeja.
 *
 * Un contacto de Instagram no tiene telefono: su referencia es un id de Meta
 * que no se puede buscar en Instagram. El servidor manda el usuario aparte del
 * nombre (`contactUsername`, sin arroba) y la pantalla lo muestra junto al
 * nombre del hilo abierto y deja buscar por el. Cuando no hay usuario no se
 * pinta nada: nunca uno armado con el nombre.
 */

const IG = { id: "c0000000-0000-4000-8000-0000000000ig", label: "@mvl.wealth" };

const conNombre = hilo(IG, "1387329856946821", {
  id: "juan",
  contactName: "Juan Perez",
  displayName: "Juan Perez",
  contactUsername: "juan.perez",
  channel: "instagram",
});
const soloUsuario = hilo(IG, "1387329856946999", {
  id: "ana",
  displayName: "@ana.g",
  contactUsername: "ana.g",
  channel: "instagram",
});
const sinUsuario = hilo(IG, "1387329856947777", {
  id: "sin",
  displayName: "1387329856947777",
  contactUsername: null,
  channel: "instagram",
});

describe("el dato", () => {
  it("se lee con su arroba, y sin usuario no hay nada que leer", () => {
    expect(conArroba("juan.perez")).toBe("@juan.perez");
    expect(conArroba("@juan.perez")).toBe("@juan.perez");
    expect(conArroba(null)).toBeNull();
    expect(conArroba(undefined)).toBeNull();
    expect(conArroba("  ")).toBeNull();
  });

  it("se encuentra con arroba o sin ella, pero una arroba sola no encuentra a nadie", () => {
    expect(buscaElUsuario("juan.perez", "@juan")).toBe(true);
    expect(buscaElUsuario("juan.perez", "perez")).toBe(true);
    expect(buscaElUsuario("juan.perez", "@")).toBe(false);
    expect(buscaElUsuario(null, "juan")).toBe(false);
  });
});

describe("al lado del nombre del hilo abierto", () => {
  afterEach(cleanup);

  it("con nombre, muestra el @usuario para buscarlo en Instagram", () => {
    render(<ContactUsername usuario="juan.perez" displayName="Juan Perez" />);

    expect(screen.getByRole("button", { name: "Copiar @juan.perez" }).textContent).toBe(
      "@juan.perez",
    );
  });

  it("sin usuario no pinta nada: no inventa uno con el nombre ni con el id", () => {
    const { container } = render(
      <ContactUsername usuario={null} displayName="1387329856947777" />,
    );

    expect(container.textContent).toBe("");
  });

  it("si el titulo ya es el usuario, no lo repite", () => {
    const { container } = render(<ContactUsername usuario="ana.g" displayName="@ana.g" />);

    expect(container.textContent).toBe("");
  });
});

// ---------- La busqueda de la bandeja ----------

vi.mock("@/lib/actions/inbox", () => ({
  deleteConversationsAction: vi.fn(),
  markReadManyAction: vi.fn(),
  loadInboxPageAction: vi.fn(async () => ({
    ok: true as const,
    items: [],
    hasMore: false,
    counts: conteos(3),
  })),
  // Lo que busca el servidor dentro de los mensajes: aqui nada, para que lo
  // que se vea sea solo lo que filtra la pantalla.
  buscarEnLaBandejaAction: vi.fn(async () => ({ ok: true as const, items: [] })),
}));

let PARAMS = new URLSearchParams();
vi.mock("next/navigation", () => ({
  usePathname: () => "/inbox",
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => PARAMS,
}));

const { InboxPanel } = await import("./inbox-panel");

describe("buscar en la bandeja", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
        takeRecords() {
          return [];
        }
      },
    );
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  function pintar(query: string, items: Conversation[]) {
    PARAMS = new URLSearchParams(query);
    return render(
      <InboxPanel
        conversations={items}
        counts={conteos(items.length)}
        businessId={NEGOCIO}
        currentUserId="u1"
        canDelete={false}
        teamNames={{}}
      />,
    );
  }

  async function filas() {
    await waitFor(() => expect(screen.queryByText(/Cargando/)).toBeNull());
    return screen.queryAllByRole("listitem").map((li) => li.textContent ?? "");
  }

  it("encuentra por su @usuario a alguien cuyo titulo es su nombre", async () => {
    pintar("q=@juan.perez", [conNombre, soloUsuario, sinUsuario]);

    const vistas = await filas();
    expect(vistas).toHaveLength(1);
    expect(vistas[0]).toContain("Juan Perez");
  });

  it("y sin arroba tambien", async () => {
    pintar("q=ana.g", [conNombre, soloUsuario, sinUsuario]);

    const vistas = await filas();
    expect(vistas).toHaveLength(1);
    expect(vistas[0]).toContain("@ana.g");
  });
});
