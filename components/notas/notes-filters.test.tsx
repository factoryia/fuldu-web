import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Tag } from "@/types";

/**
 * El router y los parametros de la URL, sustituidos por dobles.
 *
 * Es lo unico que hace falta fingir: estos filtros no guardan estado propio a
 * proposito -viven en la URL- asi que probarlos es comprobar a donde navegan.
 */
const push = vi.fn();
let actuales = new URLSearchParams();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  useSearchParams: () => actuales,
}));

const { NotesFilters } = await import("./notes-filters");

const FVP: Tag = { id: "t1", name: "Fondo Voluntario", color: "#5b3df5" };
const POTENCIAL: Tag = { id: "t2", name: "Cliente potencial", color: "#0f7a4e" };

beforeEach(() => {
  actuales = new URLSearchParams();
  push.mockReset();
});

afterEach(cleanup);

/** A donde navego, ya partido en parametros. */
function destino() {
  const url = push.mock.calls.at(-1)?.[0] as string;
  const [, query = ""] = url.split("?");
  return new URLSearchParams(query);
}

describe("NotesFilters", () => {
  it("elegir una etiqueta la manda en la URL", () => {
    render(<NotesFilters tags={[FVP, POTENCIAL]} />);

    fireEvent.click(screen.getByText("Todas"));
    fireEvent.click(screen.getByText("Fondo Voluntario"));

    expect(destino().getAll("tagId")).toEqual(["t1"]);
  });

  it("dos etiquetas viajan como dos parametros, no como uno que pisa al otro", () => {
    actuales = new URLSearchParams("tagId=t1");
    render(<NotesFilters tags={[FVP, POTENCIAL]} />);

    fireEvent.click(screen.getByText("Fondo Voluntario"));
    fireEvent.click(screen.getByText("Cliente potencial"));

    expect(destino().getAll("tagId")).toEqual(["t1", "t2"]);
  });

  it("volver a pulsar una etiqueta elegida la quita", () => {
    actuales = new URLSearchParams("tagId=t1&tagId=t2");
    render(<NotesFilters tags={[FVP, POTENCIAL]} />);

    fireEvent.click(screen.getByText("2 etiquetas"));
    fireEvent.click(screen.getByText("Fondo Voluntario"));

    expect(destino().getAll("tagId")).toEqual(["t2"]);
  });

  it("las fechas viajan como from y to", () => {
    const { container } = render(<NotesFilters tags={[FVP]} />);
    const fechas = container.querySelectorAll<HTMLInputElement>("input[type='date']");

    fireEvent.change(fechas[0], { target: { value: "2026-09-01" } });
    expect(destino().get("from")).toBe("2026-09-01");

    fireEvent.change(fechas[1], { target: { value: "2026-09-17" } });
    expect(destino().get("to")).toBe("2026-09-17");
  });

  it("el propio campo impide elegir un rango al reves", () => {
    actuales = new URLSearchParams("from=2026-09-01&to=2026-09-17");
    const { container } = render(<NotesFilters tags={[FVP]} />);
    const [desde, hasta] = container.querySelectorAll<HTMLInputElement>("input[type='date']");

    expect(desde.max).toBe("2026-09-17");
    expect(hasta.min).toBe("2026-09-01");
  });

  it("etiquetas y fechas se combinan en la misma URL", () => {
    actuales = new URLSearchParams("from=2026-09-01&to=2026-09-17");
    render(<NotesFilters tags={[FVP, POTENCIAL]} />);

    fireEvent.click(screen.getByText("Todas"));
    fireEvent.click(screen.getByText("Fondo Voluntario"));

    const url = destino();
    expect(url.getAll("tagId")).toEqual(["t1"]);
    expect(url.get("from")).toBe("2026-09-01");
    expect(url.get("to")).toBe("2026-09-17");
  });

  it("quitar filtros los borra todos y deja la ruta limpia", () => {
    actuales = new URLSearchParams("tagId=t1&from=2026-09-01&to=2026-09-17&page=3");
    render(<NotesFilters tags={[FVP]} />);

    fireEvent.click(screen.getByText("Quitar filtros"));

    expect(push).toHaveBeenCalledWith("/notas", { scroll: false });
  });

  it("cambiar un filtro vuelve a la primera pagina", () => {
    actuales = new URLSearchParams("page=7");
    const { container } = render(<NotesFilters tags={[FVP]} />);

    fireEvent.change(container.querySelector("input[type='date']")!, {
      target: { value: "2026-09-01" },
    });

    expect(destino().get("page")).toBeNull();
  });

  it("sin filtros puestos no se ofrece quitarlos", () => {
    render(<NotesFilters tags={[FVP]} />);

    expect(screen.queryByText("Quitar filtros")).toBeNull();
  });

  it("un negocio sin etiquetas no puede abrir el selector", () => {
    const { container } = render(<NotesFilters tags={[]} />);

    expect(screen.getByText("Sin etiquetas")).toBeTruthy();
    expect(container.querySelector("button")?.hasAttribute("disabled")).toBe(true);
  });

  it("con dos o mas etiquetas se dice que el filtro es O", () => {
    actuales = new URLSearchParams("tagId=t1&tagId=t2");
    render(<NotesFilters tags={[FVP, POTENCIAL]} />);

    fireEvent.click(screen.getByText("2 etiquetas"));

    expect(
      screen.getByText("Se muestran las notas con cualquiera de las etiquetas elegidas."),
    ).toBeTruthy();
  });
});
