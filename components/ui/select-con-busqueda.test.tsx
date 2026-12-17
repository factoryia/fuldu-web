import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { SelectConBusqueda, coincideOpcion } from "./select-con-busqueda";

afterEach(cleanup);

const SEDES = [
  { value: "1", label: "AL CARBON ASADOS FLORIDA" },
  { value: "2", label: "AL CARBON ASADOS CENTRO MAYOR" },
  { value: "3", label: "AL CARBÓN UNICENTRO" },
];

describe("Select con búsqueda (QA 10 nov 2026)", () => {
  it("encuentra por pedazos, en cualquier orden y sin tildes", () => {
    expect(coincideOpcion("AL CARBON ASADOS CENTRO MAYOR", "may cent")).toBe(true);
    expect(coincideOpcion("AL CARBÓN UNICENTRO", "carbon uni")).toBe(true);
    expect(coincideOpcion("AL CARBON ASADOS FLORIDA", "mayor")).toBe(false);
  });

  it("se escribe, se filtra y se elige con el teclado; Escape deja la elegida", () => {
    const onChange = vi.fn();
    render(<SelectConBusqueda aria-label="Sede" value="1" opciones={SEDES} onChange={onChange} />);
    const input = screen.getByRole("combobox", { name: "Sede" }) as HTMLInputElement;
    expect(input.value).toBe("AL CARBON ASADOS FLORIDA");

    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "centro may" } });
    expect(screen.getAllByRole("option")).toHaveLength(1);
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onChange).toHaveBeenCalledWith("2");

    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: "nada" } });
    expect(screen.getByText("Ninguna con ese nombre.")).toBeTruthy();
    fireEvent.keyDown(input, { key: "Escape" });
    expect(input.value).toBe("AL CARBON ASADOS FLORIDA");
  });
});
