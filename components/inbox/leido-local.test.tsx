import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CANAL_A, conteos, hilo, NEGOCIO } from "@/lib/pruebas/bandeja";
import type { Conversation } from "@/types";

/**
 * Lo marcado como leido se ve leido en toda la lista.
 *
 * La regresion: la bandeja pide diez hilos y el resto llega con "cargar mas",
 * en paginas que el refresco no vuelve a pedir. Un chat de esas paginas se
 * quedaba con su burbuja de no leidos aunque se abriera o se marcara.
 */

vi.mock("@/lib/actions/inbox", () => ({
  deleteConversationsAction: vi.fn(),
  markReadManyAction: vi.fn(async () => ({ ok: true })),
  loadInboxPageAction: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/inbox",
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

const { InboxPanel } = await import("./inbox-panel");
const { INBOX_LEIDO } = await import("./mark-read");

afterEach(cleanup);

function pintar(items: Conversation[]) {
  return render(
    <InboxPanel
      conversations={items}
      counts={conteos(1)}
      businessId={NEGOCIO}
      currentUserId="u1"
      canDelete={false}
      teamNames={{}}
    />,
  );
}

function abrir(id: string) {
  act(() => {
    window.dispatchEvent(new CustomEvent(INBOX_LEIDO, { detail: { id } }));
  });
}

describe("marcar como leido en la lista", () => {
  it("al abrir un chat deja de verse sin leer aunque el servidor no haya refrescado", () => {
    const henrro = hilo(CANAL_A, "+573005", { id: "henrro", displayName: "Henrro", unreadCount: 2 });
    pintar([henrro]);
    expect(screen.getByLabelText("2 mensajes sin leer")).toBeTruthy();

    abrir("henrro");

    expect(screen.queryByLabelText("2 mensajes sin leer")).toBeNull();
  });

  it("un mensaje que llega despues de marcarlo vuelve a verse sin leer", () => {
    const antes = hilo(CANAL_A, "+573006", { id: "flor", displayName: "Flor", unreadCount: 2 });
    const { rerender } = pintar([antes]);
    abrir("flor");

    const despues = {
      ...antes,
      unreadCount: 3,
      lastMessageAt: new Date(Date.now() + 60_000).toISOString(),
    };
    rerender(
      <InboxPanel
        conversations={[despues]}
        counts={conteos(1)}
        businessId={NEGOCIO}
        currentUserId="u1"
        canDelete={false}
        teamNames={{}}
      />,
    );

    expect(screen.getByLabelText("3 mensajes sin leer")).toBeTruthy();
  });
});
