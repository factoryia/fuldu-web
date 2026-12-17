import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ScrollRow } from "./scroll-row";

/**
 * La fila con flechas de los filtros de la bandeja.
 *
 * jsdom no mide nada -todo ancho es 0-, asi que la geometria se simula: cada
 * prueba dice cuanto mide la fila, cuanto su contenido y donde esta el
 * scroll, y avisa como avisaria el navegador (un ResizeObserver o un evento
 * de scroll). Lo que se comprueba es la decision: cuando hay flechas, cuales
 * se pueden pulsar y cuanto mueven.
 */

type Medidas = { ancho: number; contenido: number; scroll: number };

let observadores: (() => void)[] = [];

beforeEach(() => {
  observadores = [];
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(private cb: () => void) {
        observadores.push(() => this.cb());
      }
      observe() {}
      disconnect() {}
    },
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

/** Le da medidas a la fila y devuelve como cambiarlas y que se pidio mover. */
function medir(fila: HTMLElement, m: Medidas) {
  const movido: number[] = [];
  Object.defineProperty(fila, "clientWidth", { configurable: true, get: () => m.ancho });
  Object.defineProperty(fila, "scrollWidth", { configurable: true, get: () => m.contenido });
  Object.defineProperty(fila, "scrollLeft", {
    configurable: true,
    get: () => m.scroll,
    set: (v: number) => (m.scroll = v),
  });
  fila.scrollBy = ((opts: ScrollToOptions) => {
    const delta = opts.left ?? 0;
    movido.push(delta);
    m.scroll = Math.max(0, Math.min(m.contenido - m.ancho, m.scroll + delta));
    fireEvent.scroll(fila);
  }) as typeof fila.scrollBy;
  return movido;
}

/** Lo que haria el navegador al cambiar un ancho: avisar a los observadores. */
function redimensionar() {
  act(() => observadores.forEach((avisar) => avisar()));
}

function montar(etiquetas = ["Todos", "Lead caliente", "Cliente potencial"]) {
  const vista = render(
    <ScrollRow label="Filtros de la bandeja">
      {etiquetas.map((e) => (
        <a key={e} href="#">
          {e}
        </a>
      ))}
    </ScrollRow>,
  );
  const fila = vista.container.querySelector<HTMLElement>("[data-scroll-row]")!;
  return { ...vista, fila };
}

const izquierda = () => screen.queryByRole("button", { name: /ver anteriores/ });
const derecha = () => screen.queryByRole("button", { name: /ver siguientes/ });

describe("ScrollRow", () => {
  it("si todo cabe no hay flechas", () => {
    const { fila } = montar();
    medir(fila, { ancho: 400, contenido: 300, scroll: 0 });
    redimensionar();

    expect(izquierda()).toBeNull();
    expect(derecha()).toBeNull();
  });

  it("si no cabe aparecen las dos, y al principio solo se puede avanzar", () => {
    const { fila } = montar();
    medir(fila, { ancho: 200, contenido: 600, scroll: 0 });
    redimensionar();

    expect(izquierda()).not.toBeNull();
    expect((izquierda() as HTMLButtonElement).disabled).toBe(true);
    expect((derecha() as HTMLButtonElement).disabled).toBe(false);
  });

  it("la flecha derecha avanza casi una pantalla, y la izquierda vuelve", () => {
    const { fila } = montar();
    const movido = medir(fila, { ancho: 200, contenido: 600, scroll: 0 });
    redimensionar();

    fireEvent.click(derecha()!);
    expect(movido).toEqual([160]);
    expect((izquierda() as HTMLButtonElement).disabled).toBe(false);

    fireEvent.click(izquierda()!);
    expect(movido).toEqual([160, -160]);
    expect((izquierda() as HTMLButtonElement).disabled).toBe(true);
  });

  it("al llegar al final la derecha se deshabilita y la izquierda sigue", () => {
    const { fila } = montar();
    medir(fila, { ancho: 200, contenido: 600, scroll: 0 });
    redimensionar();

    fireEvent.click(derecha()!);
    fireEvent.click(derecha()!);
    fireEvent.click(derecha()!);

    expect((derecha() as HTMLButtonElement).disabled).toBe(true);
    expect((izquierda() as HTMLButtonElement).disabled).toBe(false);
  });

  it("el scroll con el dedo o el trackpad tambien actualiza las flechas", () => {
    const { fila } = montar();
    const m = { ancho: 200, contenido: 600, scroll: 0 };
    medir(fila, m);
    redimensionar();

    m.scroll = 400;
    fireEvent.scroll(fila);

    expect((derecha() as HTMLButtonElement).disabled).toBe(true);
    expect((izquierda() as HTMLButtonElement).disabled).toBe(false);
  });

  it("si la ventana se agranda hasta que todo cabe, las flechas se van", () => {
    const { fila } = montar();
    const m = { ancho: 200, contenido: 600, scroll: 0 };
    medir(fila, m);
    redimensionar();
    expect(derecha()).not.toBeNull();

    m.ancho = 800;
    redimensionar();

    expect(izquierda()).toBeNull();
    expect(derecha()).toBeNull();
  });

  it("si se anaden etiquetas hasta no caber, aparecen sin que nadie avise", () => {
    const { fila, rerender } = montar(["Todos"]);
    const m = { ancho: 300, contenido: 80, scroll: 0 };
    medir(fila, m);
    redimensionar();
    expect(derecha()).toBeNull();

    rerender(
      <ScrollRow label="Filtros de la bandeja">
        {["Todos", "Lead caliente", "Cliente potencial", "En seguimiento"].map((e) => (
          <a key={e} href="#">
            {e}
          </a>
        ))}
      </ScrollRow>,
    );
    m.contenido = 520;
    redimensionar();

    expect(derecha()).not.toBeNull();
    // Y todo lo de dentro sigue ahi: las flechas no reemplazan nada.
    expect(screen.getAllByRole("link")).toHaveLength(4);
  });

  it("las flechas son botones con nombre, se usan con teclado", () => {
    const { fila } = montar();
    const movido = medir(fila, { ancho: 200, contenido: 600, scroll: 0 });
    redimensionar();

    const boton = derecha()!;
    expect(boton.tagName).toBe("BUTTON");
    expect(boton.getAttribute("aria-label")).toBe("Filtros de la bandeja: ver siguientes");
    // Enter y espacio en un <button> nativo acaban en click.
    boton.focus();
    fireEvent.click(boton);
    expect(movido).toHaveLength(1);
  });

  it("el filtro elegido que quedo cortado se trae a la vista", () => {
    const vista = render(
      <ScrollRow label="Filtros de la bandeja" activo="a">
        <a href="#">Todos</a>
        <a href="#" aria-current="true">
          En seguimiento
        </a>
      </ScrollRow>,
    );
    const fila = vista.container.querySelector<HTMLElement>("[data-scroll-row]")!;
    const movido = medir(fila, { ancho: 200, contenido: 600, scroll: 0 });
    fila.getBoundingClientRect = () => ({ left: 0, right: 200 }) as DOMRect;
    const marcado = screen.getByText("En seguimiento");
    marcado.getBoundingClientRect = () => ({ left: 420, right: 540 }) as DOMRect;

    // Cambia lo elegido (lo que pasa al pulsar un filtro o volver atras).
    vista.rerender(
      <ScrollRow label="Filtros de la bandeja" activo="b">
        <a href="#">Todos</a>
        <a href="#" aria-current="true">
          En seguimiento
        </a>
      </ScrollRow>,
    );

    // Lo justo para que su borde derecho entre: 540 - 200.
    expect(movido).toEqual([340]);
  });

  it("el elegido que ya se ve no mueve nada", () => {
    const vista = render(
      <ScrollRow label="Filtros de la bandeja" activo="a">
        <a href="#" aria-current="true">
          Todos
        </a>
      </ScrollRow>,
    );
    const fila = vista.container.querySelector<HTMLElement>("[data-scroll-row]")!;
    const movido = medir(fila, { ancho: 200, contenido: 600, scroll: 0 });
    fila.getBoundingClientRect = () => ({ left: 0, right: 200 }) as DOMRect;
    screen.getByText("Todos").getBoundingClientRect = () => ({ left: 10, right: 60 }) as DOMRect;

    vista.rerender(
      <ScrollRow label="Filtros de la bandeja" activo="b">
        <a href="#" aria-current="true">
          Todos
        </a>
      </ScrollRow>,
    );

    expect(movido).toEqual([]);
  });
});
