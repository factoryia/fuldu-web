import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { SeccionesConPestanas } from "./secciones-con-pestanas";

const SECCIONES = [
  { id: "inventario", label: "Inventario", contenido: <input aria-label="Buscar producto" /> },
  { id: "recepcion", label: "Recepción de proveedor", contenido: <button>Agregar proveedor</button> },
];

beforeEach(() => window.history.replaceState(null, "", "/stock"));
afterEach(cleanup);

describe("Pantallas largas en pestañas (Al Carbón, 23 dic 2026)", () => {
  it("abre la primera y llega a la recepción con un clic, sin pasar por los productos", () => {
    render(<SeccionesConPestanas secciones={SECCIONES} />);
    expect(screen.queryByRole("button", { name: "Agregar proveedor" })).toBeNull();

    fireEvent.click(screen.getByRole("tab", { name: "Recepción de proveedor" }));

    expect(screen.getByRole("button", { name: "Agregar proveedor" })).toBeTruthy();
    expect(screen.queryByRole("textbox", { name: "Buscar producto" })).toBeNull();
    expect(window.location.search).toBe("?ver=recepcion");
  });

  it("lo escrito sin guardar sigue ahí al volver", () => {
    render(<SeccionesConPestanas secciones={SECCIONES} />);
    fireEvent.change(screen.getByLabelText("Buscar producto"), { target: { value: "tomate" } });
    fireEvent.click(screen.getByRole("tab", { name: "Recepción de proveedor" }));
    fireEvent.click(screen.getByRole("tab", { name: "Inventario" }));
    expect((screen.getByRole("textbox", { name: "Buscar producto" }) as HTMLInputElement).value).toBe("tomate");
  });

  it("un enlace abre su pestaña, y uno que no existe abre la primera", () => {
    render(<SeccionesConPestanas secciones={SECCIONES} inicial="recepcion" />);
    expect(screen.getByRole("tab", { name: "Recepción de proveedor" }).getAttribute("aria-selected")).toBe("true");
    cleanup();
    render(<SeccionesConPestanas secciones={SECCIONES} inicial="otra" />);
    expect(screen.getByRole("tab", { name: "Inventario" }).getAttribute("aria-selected")).toBe("true");
  });

  it("con una sola sección no hay pestañas: quien no administra ve lo de siempre", () => {
    render(<SeccionesConPestanas secciones={SECCIONES.slice(0, 1)} />);
    expect(screen.queryByRole("tab")).toBeNull();
    expect(screen.getByRole("textbox", { name: "Buscar producto" })).toBeTruthy();
  });
});
