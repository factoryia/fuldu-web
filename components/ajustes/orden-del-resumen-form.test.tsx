import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { DailySummarySourceOrder } from "@/types";

// La accion es de servidor: aqui se prueba la pantalla, no el viaje al backend.
const guardar = vi.fn();
vi.mock("@/lib/actions/resumen-diario", () => ({
  saveDailySummarySourceOrderAction: (...args: unknown[]) => guardar(...args),
}));

const { OrdenDelResumenForm } = await import("./orden-del-resumen-form");

const ALTO = 40;

// jsdom no maqueta: cada fila mide 40 px y va donde este en la lista, asi que
// la caja de una fila cambia cuando la fila cambia de lugar, como en pantalla.
beforeEach(() => {
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (
    this: Element,
  ) {
    const fila = this.closest("li");
    const i = fila?.parentElement ? Array.from(fila.parentElement.children).indexOf(fila) : 0;
    return {
      x: 0,
      y: i * ALTO,
      top: i * ALTO,
      bottom: (i + 1) * ALTO,
      left: 0,
      right: 300,
      width: 300,
      height: ALTO,
      toJSON: () => ({}),
    } as DOMRect;
  });
});

afterEach(() => {
  cleanup();
  guardar.mockReset();
  vi.restoreAllMocks();
});

const NEGOCIO = "b1";

/** El orden que trae la pagina: PQRS primero, aunque en el catalogo vaya despues. */
const AL_CARBON: DailySummarySourceOrder = {
  orderedSources: [
    { key: "PQRS", name: "PQRS", priority: 1 },
    { key: "AGENDA", name: "Agenda", priority: 2 },
    { key: "CONVERSATION_HISTORY", name: "Historial de conversaciones", priority: 3 },
  ],
};

function pintar(orden: DailySummarySourceOrder = AL_CARBON) {
  return render(<OrdenDelResumenForm businessId={NEGOCIO} orden={orden} />);
}

/** Lo que se ve, de arriba abajo: el lugar y el nombre. */
function enPantalla(): string[] {
  return screen.getAllByRole("listitem").map((li) => li.textContent ?? "");
}

/** Lo que se mandaria al guardar, en orden. */
function aMandar(): string[] {
  return Array.from(
    document.querySelectorAll<HTMLInputElement>('input[name="orderedSources"]'),
  ).map((i) => i.value);
}

function flecha(nombre: string): HTMLButtonElement {
  return screen.getByRole("button", { name: nombre }) as HTMLButtonElement;
}

function fila(posicion: number): HTMLElement {
  return screen.getAllByRole("listitem")[posicion];
}

function asa(posicion: number): HTMLElement {
  return fila(posicion).querySelector<HTMLElement>("[data-asa]")!;
}

/** La mitad de la fila en esa posicion: ahi cae el puntero al soltarla encima. */
function sobre(posicion: number) {
  return posicion * ALTO + ALTO / 2;
}

function arrastrar(
  desde: HTMLElement,
  hastaY: number,
  { tipo = "mouse", puntero = 1 }: { tipo?: string; puntero?: number } = {},
) {
  fireEvent.pointerDown(desde, { button: 0, pointerId: puntero, pointerType: tipo, clientY: 0 });
  fireEvent.pointerMove(window, { pointerId: puntero, pointerType: tipo, clientY: hastaY });
  fireEvent.pointerUp(window, { pointerId: puntero, pointerType: tipo, clientY: hastaY });
}

function pulsarGuardar() {
  fireEvent.click(screen.getByRole("button", { name: /Guardar prioridad/ }));
}

async function loQueSeMando(llamada = 0): Promise<string[]> {
  await waitFor(() => expect(guardar).toHaveBeenCalledTimes(llamada + 1));
  const [negocio, , datos] = guardar.mock.calls[llamada] as [string, unknown, FormData];
  expect(negocio).toBe(NEGOCIO);
  return datos.getAll("orderedSources").map(String);
}

describe("lo que se ensena al cargar", () => {
  it("las elegidas en el orden guardado, con su lugar, bajo Prioridad de informacion", () => {
    pintar();

    expect(screen.getByRole("heading", { name: "Prioridad de informacion" })).toBeTruthy();
    expect(screen.getByRole("list", { name: "Orden del resumen" })).toBeTruthy();
    expect(enPantalla()).toEqual(["1PQRS", "2Agenda", "3Historial de conversaciones"]);
    expect(aMandar()).toEqual(["PQRS", "AGENDA", "CONVERSATION_HISTORY"]);
  });

  it("cada fila tiene su asa para arrastrarla, que en el celular no deja hacer scroll", () => {
    pintar();

    for (const li of screen.getAllByRole("listitem")) {
      const suAsa = li.querySelector("[data-asa]");
      expect(suAsa?.getAttribute("title")).toBe("Arrastra para cambiar el orden");
      expect(suAsa?.className).toContain("touch-none");
    }
  });

  it("sin fuentes elegidas lo dice, y no hay nada que mover ni que guardar", () => {
    pintar({ orderedSources: [] });

    expect(
      screen.getByText("Selecciona primero las fuentes que haran parte del resumen diario."),
    ).toBeTruthy();
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
    expect(screen.queryByRole("button", { name: /Guardar prioridad/ })).toBeNull();
  });
});

describe("arrastrar y soltar", () => {
  it("con el mouse, la fila entera: soltar la tercera sobre la primera la pone primera", () => {
    pintar();

    arrastrar(fila(2), sobre(0) - 10);

    expect(aMandar()).toEqual(["CONVERSATION_HISTORY", "PQRS", "AGENDA"]);
    expect(enPantalla()[0]).toBe("1Historial de conversaciones");
  });

  it("con el dedo, desde el asa: la primera hasta abajo", () => {
    pintar();

    arrastrar(asa(0), sobre(2) + 10, { tipo: "touch" });

    expect(aMandar()).toEqual(["AGENDA", "CONVERSATION_HISTORY", "PQRS"]);
  });

  it("con el dedo fuera del asa no arrastra: deja hacer scroll a la pagina", () => {
    pintar();

    arrastrar(screen.getByText("PQRS"), sobre(2) + 10, { tipo: "touch" });

    expect(aMandar()).toEqual(["PQRS", "AGENDA", "CONVERSATION_HISTORY"]);
  });

  it("la fila sigue al puntero mientras se mueve, y al soltar se queda donde quedo", () => {
    pintar();

    fireEvent.pointerDown(fila(0), { button: 0, pointerId: 1, pointerType: "mouse", clientY: 0 });
    fireEvent.pointerMove(window, { pointerId: 1, clientY: sobre(1) + 5 });
    expect(aMandar()).toEqual(["AGENDA", "PQRS", "CONVERSATION_HISTORY"]);
    fireEvent.pointerMove(window, { pointerId: 1, clientY: sobre(2) + 5 });
    expect(aMandar()).toEqual(["AGENDA", "CONVERSATION_HISTORY", "PQRS"]);
    fireEvent.pointerUp(window, { pointerId: 1, clientY: sobre(2) + 5 });

    fireEvent.pointerMove(window, { pointerId: 1, clientY: 0 });
    expect(aMandar(), "soltada, ya no se mueve").toEqual(["AGENDA", "CONVERSATION_HISTORY", "PQRS"]);
  });

  it("si el navegador cancela el gesto, el arrastre termina ahi", () => {
    pintar();

    fireEvent.pointerDown(asa(2), { button: 0, pointerId: 7, pointerType: "touch", clientY: 0 });
    fireEvent.pointerCancel(window, { pointerId: 7 });
    fireEvent.pointerMove(window, { pointerId: 7, clientY: 0 });

    expect(aMandar()).toEqual(["PQRS", "AGENDA", "CONVERSATION_HISTORY"]);
  });

  it("solo manda el puntero que empezo: otro dedo no la mueve", () => {
    pintar();

    fireEvent.pointerDown(asa(0), { button: 0, pointerId: 1, pointerType: "touch", clientY: 0 });
    fireEvent.pointerMove(window, { pointerId: 2, clientY: sobre(2) + 10 });

    expect(aMandar()).toEqual(["PQRS", "AGENDA", "CONVERSATION_HISTORY"]);
  });

  it("pulsar una flecha no empieza un arrastre", () => {
    pintar();

    fireEvent.pointerDown(flecha("Bajar PQRS"), { button: 0, pointerId: 1, pointerType: "mouse" });
    fireEvent.pointerMove(window, { pointerId: 1, clientY: sobre(2) + 10 });

    expect(aMandar()).toEqual(["PQRS", "AGENDA", "CONVERSATION_HISTORY"]);
  });
});

describe("las flechas", () => {
  it("mueven una fuente un lugar, y en los bordes no hay a donde", () => {
    pintar();

    expect(flecha("Subir PQRS").disabled).toBe(true);
    expect(flecha("Bajar Historial de conversaciones").disabled).toBe(true);

    fireEvent.click(flecha("Bajar PQRS"));
    expect(enPantalla()).toEqual(["1Agenda", "2PQRS", "3Historial de conversaciones"]);

    fireEvent.click(flecha("Subir Historial de conversaciones"));
    expect(enPantalla()).toEqual(["1Agenda", "2Historial de conversaciones", "3PQRS"]);
  });

  it("el foco sigue a la fuente que se mueve, y en el borde pasa a la otra flecha", () => {
    pintar();

    fireEvent.click(flecha("Bajar PQRS"));
    expect(document.activeElement).toBe(flecha("Bajar PQRS"));

    fireEvent.click(flecha("Bajar PQRS"));
    expect(enPantalla()[2]).toBe("3PQRS");
    expect(document.activeElement, "Bajar ya esta apagada").toBe(flecha("Subir PQRS"));
  });

  it("dicen a donde fue a parar, para quien no ve la lista", () => {
    pintar();

    fireEvent.click(flecha("Bajar PQRS"));

    expect(screen.getByText("PQRS queda en el lugar 2 de 3.")).toBeTruthy();
  });
});

describe("guardar", () => {
  it("manda el orden de la pantalla, entero, la primera con mayor prioridad", async () => {
    guardar.mockResolvedValue({ savedAt: 1 });
    pintar();

    fireEvent.click(flecha("Subir Historial de conversaciones"));
    fireEvent.click(flecha("Subir Historial de conversaciones"));
    pulsarGuardar();

    expect(await loQueSeMando()).toEqual(["CONVERSATION_HISTORY", "PQRS", "AGENDA"]);
    expect(await screen.findByText("Guardado.")).toBeTruthy();
    expect(aMandar(), "despues de guardar se ve lo guardado").toEqual([
      "CONVERSATION_HISTORY",
      "PQRS",
      "AGENDA",
    ]);
  });

  it("sin mover nada, guarda el orden que habia", async () => {
    guardar.mockResolvedValue({ savedAt: 1 });
    pintar();

    pulsarGuardar();

    expect(await loQueSeMando()).toEqual(["PQRS", "AGENDA", "CONVERSATION_HISTORY"]);
  });

  it("si el servidor no guardo, lo dice y el orden movido sigue para reintentar", async () => {
    guardar.mockResolvedValueOnce({
      error: "Falta Agenda en el orden: tienen que ir todas las fuentes elegidas.",
    });
    pintar();

    fireEvent.click(flecha("Bajar PQRS"));
    pulsarGuardar();

    expect(await screen.findByText(/tienen que ir todas las fuentes elegidas/)).toBeTruthy();
    expect(screen.queryByText("Guardado.")).toBeNull();
    expect(aMandar()).toEqual(["AGENDA", "PQRS", "CONVERSATION_HISTORY"]);

    guardar.mockResolvedValueOnce({ savedAt: 2 });
    pulsarGuardar();
    expect(await loQueSeMando(1)).toEqual(["AGENDA", "PQRS", "CONVERSATION_HISTORY"]);
  });
});

describe("cuando cambian las elegidas", () => {
  it("una recien elegida entra al final y una quitada sale, sin perder lo que se movio", () => {
    const { rerender } = pintar();
    fireEvent.click(flecha("Bajar PQRS"));
    fireEvent.click(flecha("Bajar PQRS"));
    expect(aMandar()).toEqual(["AGENDA", "CONVERSATION_HISTORY", "PQRS"]);

    // Arriba guardaron sin la agenda y con las notas. El orden guardado aun
    // tiene PQRS primero, porque lo movido aqui no se ha guardado.
    rerender(
      <OrdenDelResumenForm
        businessId={NEGOCIO}
        orden={{
          orderedSources: [
            { key: "PQRS", name: "PQRS", priority: 1 },
            { key: "CONVERSATION_HISTORY", name: "Historial de conversaciones", priority: 2 },
            { key: "NOTES", name: "Notas internas", priority: 3 },
          ],
        }}
      />,
    );

    expect(enPantalla()).toEqual(["1Historial de conversaciones", "2PQRS", "3Notas internas"]);
  });

  it("si se quitan todas, vuelve el aviso de elegir primero", () => {
    const { rerender } = pintar();
    fireEvent.click(flecha("Bajar PQRS"));

    rerender(<OrdenDelResumenForm businessId={NEGOCIO} orden={{ orderedSources: [] }} />);

    expect(
      screen.getByText("Selecciona primero las fuentes que haran parte del resumen diario."),
    ).toBeTruthy();
  });
});
