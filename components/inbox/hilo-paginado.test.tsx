import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CargarAnteriores, HiloPaginado } from "./hilo-paginado";
import type { Message, MessagePage } from "@/types";

const cargar = vi.fn();

vi.mock("@/lib/actions/inbox", () => ({
  loadMessagesPageAction: (...args: unknown[]) => cargar(...args),
}));

beforeEach(() => {
  // jsdom no trae IntersectionObserver: el sentinel del hilo lo necesita.
  class FakeObserver {
    callback: IntersectionObserverCallback;
    constructor(cb: IntersectionObserverCallback) {
      this.callback = cb;
    }
    observe(el: Element) {
      this.callback(
        [{ isIntersecting: true, target: el } as IntersectionObserverEntry],
        this as unknown as IntersectionObserver,
      );
    }
    unobserve() {}
    disconnect() {}
    takeRecords(): IntersectionObserverEntry[] {
      return [];
    }
    root = null;
    rootMargin = "";
    thresholds = [];
  }
  vi.stubGlobal("IntersectionObserver", FakeObserver);
});

afterEach(() => {
  cleanup();
  cargar.mockReset();
  vi.unstubAllGlobals();
});

function msg(id: string, content: string, createdAt: string): Message {
  return {
    id,
    direction: "INBOUND",
    authorType: "CONTACT",
    authorId: null,
    content,
    subject: null,
    transcript: null,
    attachment: null,
    internal: false,
    createdAt,
  };
}

function pagina(items: Message[], hasMore: boolean): MessagePage {
  return { items, hasMore };
}

describe("HiloPaginado", () => {
  it("pinta la primera pagina y pide la anterior al subir", async () => {
    const recientes = [
      msg("50", "cincuenta", "2026-01-01T00:00:50Z"),
      msg("89", "ochenta y nueve", "2026-01-01T00:01:29Z"),
    ];
    const viejos = [
      msg("10", "diez", "2026-01-01T00:00:10Z"),
      msg("49", "cuarenta y nueve", "2026-01-01T00:00:49Z"),
    ];
    cargar.mockResolvedValue({ ok: true, items: viejos, hasMore: true });

    render(
      <div data-thread-scroll style={{ height: 200, overflow: "auto" }}>
        <HiloPaginado
          conversationId="hilo-1"
          inicial={pagina(recientes, true)}
        >
          <CargarAnteriores />
          <ul>
            {/* El hilo real lee de EnvioOptimista; aqui basta el sentinel. */}
          </ul>
        </HiloPaginado>
      </div>,
    );

    // El observer dispara al montar porque el sentinel esta a la vista.
    await waitFor(() => expect(cargar).toHaveBeenCalled());
    expect(cargar).toHaveBeenCalledWith("hilo-1", {
      before: "2026-01-01T00:00:50Z",
      beforeId: "50",
    });
  });

  it("sin mas historial dice que es el inicio", () => {
    render(
      <HiloPaginado
        conversationId="hilo-1"
        inicial={pagina([msg("1", "hola", "2026-01-01T00:00:00Z")], false)}
      >
        <CargarAnteriores />
      </HiloPaginado>,
    );

    expect(screen.getByText(/Inicio de la conversacion/i)).toBeTruthy();
    expect(cargar).not.toHaveBeenCalled();
  });
});
