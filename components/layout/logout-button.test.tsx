import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { LogoutButton } from "./logout-button";

afterEach(cleanup);

describe("LogoutButton", () => {
  it("es un formulario que hace POST a /logout, no una Server Action que se pierde con cada despliegue", () => {
    render(<LogoutButton label="Cerrar sesion" />);
    const boton = screen.getByRole("button", { name: "Cerrar sesion" });
    const form = boton.closest("form")!;

    expect(form.getAttribute("action")).toBe("/logout");
    expect(form.getAttribute("method")).toBe("post");
  });

  it("no se envia dos veces con un doble clic", () => {
    render(<LogoutButton />);
    const boton = screen.getByRole("button", { name: "Cerrar sesion" }) as HTMLButtonElement;
    const form = boton.closest("form")!;
    // jsdom no navega: se cancela el envio real para que no intente hacerlo.
    form.addEventListener("submit", (e) => e.preventDefault());

    fireEvent.submit(form);

    expect(boton.disabled).toBe(true);
  });
});
