import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { Confirmacion } from "./confirmacion";
import { confirmar } from "@/lib/confirmar";

beforeAll(() => {
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.open = true;
  };
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const BORRAR = { titulo: "¿Borrar la etiqueta?", detalle: "Los chats la pierden.", accion: "Borrar etiqueta", peligro: true };

describe("confirmar", () => {
  it("el boton dice lo que va a pasar y contesta que si", async () => {
    render(<Confirmacion />);
    const respuesta = confirmar(BORRAR);
    fireEvent.click(await screen.findByRole("button", { name: "Borrar etiqueta" }));
    expect(await respuesta).toBe(true);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("cancelar, Escape y el aspa son un no", async () => {
    render(<Confirmacion />);
    const conCancelar = confirmar(BORRAR);
    fireEvent.click(await screen.findByRole("button", { name: "Cancelar" }));
    expect(await conCancelar).toBe(false);

    const conEscape = confirmar(BORRAR);
    fireEvent.keyDown(await screen.findByRole("dialog"), { key: "Escape" });
    expect(await conEscape).toBe(false);

    const conAspa = confirmar(BORRAR);
    fireEvent.click(await screen.findByRole("button", { name: "Cerrar" }));
    expect(await conAspa).toBe(false);
  });

  it("una segunda pregunta deja la primera en no", async () => {
    render(<Confirmacion />);
    const primera = confirmar(BORRAR);
    const segunda = confirmar({ titulo: "¿Enviar?", accion: "Enviar" });
    expect(await primera).toBe(false);
    fireEvent.click(await screen.findByRole("button", { name: "Enviar" }));
    expect(await segunda).toBe(true);
  });

  it("sin el modal montado pregunta el navegador, nunca asume que si", async () => {
    const nativo = vi.spyOn(window, "confirm").mockReturnValue(false);
    expect(await confirmar(BORRAR)).toBe(false);
    expect(nativo).toHaveBeenCalledTimes(1);
  });
});
