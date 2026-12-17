import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const contactos = vi.fn();
const agregar = vi.fn();
const renombrar = vi.fn();
const quitar = vi.fn();
vi.mock("@/lib/actions/listas-de-difusion", () => ({
  contactosDeListaAction: (...a: unknown[]) => contactos(...a),
  agregarContactoAction: (...a: unknown[]) => agregar(...a),
  renombrarContactoAction: (...a: unknown[]) => renombrar(...a),
  quitarContactoAction: (...a: unknown[]) => quitar(...a),
  crearListaAction: vi.fn(),
  importarListaDeDifusionAction: vi.fn(),
}));
vi.mock("@/lib/toast", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

const { ListasDeDifusion } = await import("./listas-de-difusion");

const ESPERA = { timeout: 5000 };
const LISTAS = [
  { id: "l1", nombre: "Pachamama Rumbas", etiqueta: "Lista: Pachamama Rumbas", contactos: 2 },
  { id: "l2", nombre: "Influencers", etiqueta: "Lista: Influencers", contactos: 0 },
];

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("Listas de difusion (Pachamama, 30-oct-2026)", () => {
  it("muestra las listas y los contactos de la elegida; se agregan, se renombran y se quitan", async () => {
    contactos.mockResolvedValue({
      ok: true,
      valor: [
        { conversationId: "c1", nombre: "Laura", telefono: "573001234567", escribio: false },
        { conversationId: "c2", nombre: "Beto", telefono: "573109876543", escribio: true },
      ],
    });
    render(<ListasDeDifusion businessId="b" listas={LISTAS} canales={[{ id: "ch", number: "+57321" }]} />);

    const lista = screen.getByRole("region", { name: "Contactos de Pachamama Rumbas" });
    await waitFor(() => expect(within(lista).getByText("Laura")).toBeTruthy(), ESPERA);
    expect(contactos).toHaveBeenCalledWith("b", "l1");
    expect(within(lista).getByText("Nunca ha escrito")).toBeTruthy();
    expect(within(lista).getByText("Ha escrito")).toBeTruthy();

    agregar.mockResolvedValueOnce({
      ok: true,
      valor: { conversationId: "c3", nombre: "Ana", telefono: "573150001111", escribio: false },
    });
    fireEvent.change(screen.getByLabelText("Nombre del contacto"), { target: { value: "Ana" } });
    fireEvent.change(screen.getByLabelText("Teléfono del contacto"), { target: { value: "3150001111" } });
    fireEvent.click(screen.getByRole("button", { name: "Agregar" }));
    await waitFor(() => expect(within(lista).getByText("Ana")).toBeTruthy(), ESPERA);
    expect(agregar).toHaveBeenCalledWith("b", "l1", "Ana", "3150001111");

    renombrar.mockResolvedValueOnce({
      ok: true,
      valor: { conversationId: "c1", nombre: "Laura Gómez", telefono: "573001234567", escribio: false },
    });
    fireEvent.click(screen.getByRole("button", { name: "Cambiar el nombre de Laura" }));
    fireEvent.change(screen.getByLabelText("Nombre de 573001234567"), { target: { value: "Laura Gómez" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar nombre" }));
    await waitFor(() => expect(within(lista).getByText("Laura Gómez")).toBeTruthy(), ESPERA);

    quitar.mockResolvedValueOnce({ ok: true, valor: null });
    fireEvent.click(screen.getByRole("button", { name: "Quitar a Beto de la lista" }));
    await waitFor(() => expect(within(lista).queryByText("Beto")).toBeNull(), ESPERA);
    expect(quitar).toHaveBeenCalledWith("b", "l1", "c2");
  }, 20_000);

  it("busca por nombre sin tildes o por telefono", async () => {
    contactos.mockResolvedValue({
      ok: true,
      valor: [
        { conversationId: "c1", nombre: "Lucía", telefono: "573001234567", escribio: false },
        { conversationId: "c2", nombre: "Beto", telefono: "573109876543", escribio: true },
      ],
    });
    render(<ListasDeDifusion businessId="b" listas={LISTAS} canales={[]} />);
    await waitFor(() => expect(screen.getByText("Lucía")).toBeTruthy(), ESPERA);

    fireEvent.change(screen.getByLabelText("Buscar en la lista"), { target: { value: "lucia" } });
    expect(screen.queryByText("Beto")).toBeNull();
    fireEvent.change(screen.getByLabelText("Buscar en la lista"), { target: { value: "310 987" } });
    expect(screen.getByText("Beto")).toBeTruthy();
    expect(screen.queryByText("Lucía")).toBeNull();
  }, 20_000);
});
