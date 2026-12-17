import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const cargar = vi.fn();
const elegir = vi.fn();
const guardarMensaje = vi.fn();
vi.mock("@/lib/actions/respuestas-de-campanas", () => ({
  respuestasDeCampanaAction: (...a: unknown[]) => cargar(...a),
  elegirEventoDeCampanaAction: (...a: unknown[]) => elegir(...a),
  guardarMensajeDeCampanaAction: (...a: unknown[]) => guardarMensaje(...a),
}));

const { RespuestasDeLaCampana } = await import("./respuestas-de-la-campana");

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const datos = {
  eventoSiResponden: null,
  mensajeSiResponden: null,
  si: 12, no: 4, otra: 2,
  respuestas: [{ conversationId: "c1", contacto: "Laura", respuesta: "SI" as const, en: "2026-11-12T15:00:00Z" }],
  filtroSi: "t-si", filtroNo: null,
};
const evento = (id: string, name: string, dias: number) => ({
  id, name, details: "Invitados", place: "Pachamama", startsAt: new Date(Date.now() + dias * 86_400_000).toISOString(),
}) as never;

describe("Respuestas a la campaña (Felipe, 12 nov 2026)", () => {
  it("muestra cuántos dijeron sí y no con el enlace a Chats filtrado, y deja elegir y cambiar el evento", async () => {
    cargar.mockResolvedValue({ ok: true, valor: { respuestas: datos, eventos: [evento("e1", "Sound System", 3), evento("viejo", "Halloween", -30)] } });
    elegir.mockResolvedValue({ ok: true, valor: { ...datos, eventoSiResponden: "e1" } });
    render(<RespuestasDeLaCampana businessId="b1" campaignId="k1" />);

    const si = await screen.findByRole("link", { name: /Dijeron sí: 12/ });
    expect(si.getAttribute("href")).toBe("/inbox?filtro=t-si");
    expect(screen.getByText("Dijeron no: 4")).toBeTruthy();
    expect(screen.queryByRole("option", { name: "Halloween" })).toBeNull();

    fireEvent.change(screen.getByLabelText("Evento para los que dicen que sí"), { target: { value: "e1" } });
    await waitFor(() => expect(elegir).toHaveBeenCalledWith("b1", "k1", "e1"));
    expect(await screen.findByText("Guardado.")).toBeTruthy();
    expect((screen.getByLabelText("Evento para los que dicen que sí") as HTMLSelectElement).value).toBe("e1");

    fireEvent.change(screen.getByLabelText("Evento para los que dicen que sí"), { target: { value: "" } });
    await waitFor(() => expect(elegir).toHaveBeenLastCalledWith("b1", "k1", null));
  });

  it("guarda el mensaje de la fase 2 (Pachamama, 18 nov 2026) y muestra si el servidor lo rechaza", async () => {
    cargar.mockResolvedValue({ ok: true, valor: { respuestas: datos, eventos: [] } });
    const ataque = "Cierro la caja de encargos el 30 de noviembre. Avísame si te hace falta algo, [Nombre].";
    guardarMensaje
      .mockResolvedValueOnce({ ok: false, mensaje: "Cambia [Fecha] por el dato real" })
      .mockResolvedValueOnce({ ok: true, valor: { ...datos, mensajeSiResponden: ataque } });
    render(<RespuestasDeLaCampana businessId="b1" campaignId="k1" />);

    const caja = (await screen.findByLabelText("Mensaje para los que contestan")) as HTMLTextAreaElement;
    const boton = screen.getByRole("button", { name: "Guardar mensaje" }) as HTMLButtonElement;
    expect(boton.disabled).toBe(true);

    fireEvent.change(caja, { target: { value: "Cierro el [Fecha]" } });
    fireEvent.click(boton);
    expect(await screen.findByText("Cambia [Fecha] por el dato real")).toBeTruthy();

    fireEvent.change(caja, { target: { value: ataque } });
    fireEvent.click(boton);
    await waitFor(() => expect(guardarMensaje).toHaveBeenLastCalledWith("b1", "k1", ataque));
    expect(await screen.findByText("Mensaje guardado.")).toBeTruthy();
    expect(caja.value).toBe(ataque);
  });
});
