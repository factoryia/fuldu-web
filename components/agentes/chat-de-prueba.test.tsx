import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const nueva = vi.fn();
const escribir = vi.fn();
const leer = vi.fn();
vi.mock("@/lib/actions/chat-de-prueba", () => ({
  nuevaConversacionDePruebaAction: (...a: unknown[]) => nueva(...a),
  escribirEnElChatDePruebaAction: (...a: unknown[]) => escribir(...a),
  mensajesDelChatDePruebaAction: (...a: unknown[]) => leer(...a),
}));

const { ChatDePrueba } = await import("./chat-de-prueba");

const cliente = (texto: string) => ({ id: "c-" + texto, delCliente: true, texto, foto: null, archivo: null, cuando: "" });
const agente = (texto: string, foto: string | null = null) => ({
  id: "a-" + texto,
  delCliente: false,
  texto,
  foto,
  archivo: null,
  cuando: "",
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.useRealTimers();
});

describe("ChatDePrueba", () => {
  it("abre una conversacion, manda lo que escribe el cliente y va mostrando lo que contesta el agente", async () => {
    nueva.mockResolvedValue({ ok: true, valor: "prueba-abc123" });
    escribir.mockResolvedValue({ ok: true, valor: [cliente("Que neveras tienen?")] });
    leer.mockResolvedValue({
      ok: true,
      valor: [
        cliente("Que neveras tienen?"),
        agente("Nevera Haceb No Frost 294 Litros", "https://foto/nevera.jpg"),
        agente("¿Cual te interesa?"),
      ],
    });

    render(<ChatDePrueba businessId="b1" />);
    await waitFor(() => expect(nueva).toHaveBeenCalledWith("b1"));

    const caja = screen.getByRole("textbox", { name: /Mensaje del cliente de prueba/ });
    await waitFor(() => expect((caja as HTMLTextAreaElement).disabled).toBe(false));
    fireEvent.change(caja, { target: { value: "Que neveras tienen?" } });
    fireEvent.click(screen.getByRole("button", { name: "Enviar" }));

    await waitFor(() => expect(escribir).toHaveBeenCalledWith("b1", "prueba-abc123", "Que neveras tienen?"));
    expect(await screen.findByText("Que neveras tienen?")).toBeTruthy();
    expect(await screen.findByText("Nevera Haceb No Frost 294 Litros", undefined, { timeout: 4000 })).toBeTruthy();
    expect(screen.getByText("¿Cual te interesa?")).toBeTruthy();
    expect(document.querySelector('img[src="https://foto/nevera.jpg"]')).toBeTruthy();
  });

  it("Nueva conversacion empieza de cero con otra conversacion", async () => {
    nueva.mockResolvedValueOnce({ ok: true, valor: "prueba-uno111" }).mockResolvedValueOnce({ ok: true, valor: "prueba-dos222" });
    escribir.mockResolvedValue({ ok: true, valor: [cliente("hola")] });
    leer.mockResolvedValue({ ok: true, valor: [cliente("hola")] });

    render(<ChatDePrueba businessId="b1" />);
    await waitFor(() => expect(nueva).toHaveBeenCalledTimes(1));
    fireEvent.click(await screen.findByRole("button", { name: "Hola, que productos tienen?" }));
    await waitFor(() => expect(escribir).toHaveBeenCalledWith("b1", "prueba-uno111", "Hola, que productos tienen?"));
    expect(await screen.findByText("hola")).toBeTruthy();
    await waitFor(() =>
      expect((screen.getByRole("button", { name: /Nueva conversacion/ }) as HTMLButtonElement).disabled).toBe(false),
    );

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Nueva conversacion/ }));
    });
    await waitFor(() => expect(nueva).toHaveBeenCalledTimes(2));
    expect(screen.queryByText("hola")).toBeNull();
  });

  it("si no se puede enviar, lo dice", async () => {
    nueva.mockResolvedValue({ ok: true, valor: "prueba-abc123" });
    escribir.mockResolvedValue({ ok: false, message: "No tiene permiso para probar agentes." });

    render(<ChatDePrueba businessId="b1" />);
    const caja = screen.getByRole("textbox", { name: /Mensaje del cliente de prueba/ });
    await waitFor(() => expect((caja as HTMLTextAreaElement).disabled).toBe(false));
    fireEvent.change(caja, { target: { value: "hola" } });
    fireEvent.keyDown(caja, { key: "Enter" });
    expect(await screen.findByText("No tiene permiso para probar agentes.")).toBeTruthy();
    expect(leer).not.toHaveBeenCalled();
  });
});
