import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const acciones = vi.hoisted(() => ({
  proponerRespuestaAction: vi.fn(),
  enviarPropuestaAction: vi.fn(),
  aprobar: vi.fn(),
  descartar: vi.fn(),
  confirmar: vi.fn(),
}));
vi.mock("@/lib/actions/propuestas", () => acciones);
vi.mock("@/lib/actions/aprendizajes", () => acciones);
vi.mock("@/lib/confirmar", () => acciones);

import { PorAprobar, type PorAprobarDatos } from "./por-aprobar";

const chat = (id: string, impedimento: string | null = null) => ({
  id,
  nombre: `Cliente ${id}`,
  mensaje: "¿Cuánto vale?",
  hace: "hace 2 horas",
  impedimento,
});
const datos = (extra: Partial<PorAprobarDatos> = {}): PorAprobarDatos => ({
  businessId: "b1",
  puedeResponder: true,
  totalChats: 1,
  chats: [chat("1")],
  puedeAprender: true,
  totalAprendizajes: 0,
  aprendizajes: [],
  ...extra,
});

beforeEach(() => {
  vi.clearAllMocks();
  acciones.proponerRespuestaAction.mockImplementation(async (id: string) => ({
    propuesta: { texto: `Respuesta ${id}`, hasta: "t0" },
  }));
  acciones.enviarPropuestaAction.mockResolvedValue({ ok: true });
});
afterEach(cleanup);

describe("PorAprobar", () => {
  it("sin nada pendiente no se pinta", () => {
    const { container } = render(<PorAprobar {...datos({ chats: [] })} />);
    expect(container.innerHTML).toBe("");
  });

  it("no pide nada a la IA por abrir la pantalla", () => {
    render(<PorAprobar {...datos()} />);
    expect(acciones.proponerRespuestaAction).not.toHaveBeenCalled();
  });

  it("prepara, deja corregir y envia lo corregido una sola vez", async () => {
    render(<PorAprobar {...datos()} />);
    fireEvent.click(screen.getByRole("button", { name: "Preparar respuesta" }));
    await screen.findByText("Respuesta 1");
    expect(acciones.enviarPropuestaAction).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Editar" }));
    fireEvent.change(screen.getByLabelText("Editar la respuesta"), { target: { value: "Corregida" } });
    const enviar = screen.getByRole("button", { name: "Enviar respuesta" });
    fireEvent.click(enviar);
    fireEvent.click(enviar);
    await screen.findByText("Enviada");
    expect(acciones.enviarPropuestaAction).toHaveBeenCalledTimes(1);
    expect(acciones.enviarPropuestaAction).toHaveBeenCalledWith("1", "Corregida", "t0");
  });

  it("si no salio, la propuesta sigue ahi con el motivo", async () => {
    acciones.enviarPropuestaAction.mockResolvedValue({ ok: false, error: "El chat cambió" });
    render(<PorAprobar {...datos()} />);
    fireEvent.click(screen.getByRole("button", { name: "Preparar respuesta" }));
    fireEvent.click(await screen.findByRole("button", { name: "Enviar respuesta" }));
    expect((await screen.findByRole("alert")).textContent).toBe("El chat cambió");
    expect(screen.getByText("Respuesta 1")).toBeTruthy();
  });

  it("prepara todas menos las que hay que contestar desde el chat", async () => {
    render(<PorAprobar {...datos({ totalChats: 3, chats: [chat("1"), chat("2"), chat("3", "Es un correo")] })} />);
    fireEvent.click(screen.getByRole("button", { name: "Preparar las 2 respuestas" }));
    await screen.findByText("Respuesta 2");
    expect(acciones.proponerRespuestaAction.mock.calls.map((c) => c[0])).toEqual(["1", "2"]);
    expect(screen.getByRole("link", { name: "Abrir chat" }).getAttribute("href")).toBe("/inbox/3");
  });

  it("lo enviado no se mueve de su sitio cuando el servidor lo quita de la lista", async () => {
    const { rerender } = render(<PorAprobar {...datos({ totalChats: 2, chats: [chat("1"), chat("2")] })} />);
    fireEvent.click(screen.getByRole("button", { name: "Preparar las 2 respuestas" }));
    await screen.findByText("Respuesta 2");
    await waitFor(() => expect(screen.queryByRole("button", { name: /Preparar las/ })).toBeNull());
    fireEvent.click(screen.getAllByRole("button", { name: "Enviar respuesta" })[0]);
    await screen.findByText("Enviada");
    rerender(<PorAprobar {...datos({ totalChats: 2, chats: [chat("3"), chat("2")] })} />);
    expect(screen.getAllByRole("listitem").map((li) => li.textContent?.match(/Cliente \d/)?.[0])).toEqual([
      "Cliente 1",
      "Cliente 2",
      "Cliente 3",
    ]);
  });

  it("sin permiso para responder solo ofrece abrir el chat", () => {
    render(<PorAprobar {...datos({ puedeResponder: false })} />);
    expect(screen.queryByRole("button", { name: /Preparar/ })).toBeNull();
    expect(screen.getByRole("link", { name: "Abrir chat" })).toBeTruthy();
  });

  it("ensenar pide confirmacion antes de guardar", async () => {
    acciones.confirmar.mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    acciones.aprobar.mockResolvedValue({});
    const a = { id: "a1", texto: "El envío a Neiva cuesta $30.000", conversationId: null };
    render(<PorAprobar {...datos({ chats: [], totalAprendizajes: 1, aprendizajes: [a] })} />);
    fireEvent.click(screen.getByRole("button", { name: "Enseñar" }));
    await waitFor(() => expect(acciones.confirmar).toHaveBeenCalledTimes(1));
    expect(acciones.aprobar).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Enseñar" }));
    await waitFor(() => expect(acciones.aprobar).toHaveBeenCalledWith("b1", "a1"));
  });
});
