import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const importar = vi.fn();
vi.mock("@/lib/actions/listas-de-difusion", () => ({
  importarListaDeDifusionAction: (...a: unknown[]) => importar(...a),
}));

const { ImportarLista } = await import("./importar-lista");

const ESPERA = { timeout: 5000 };

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("Importar lista de difusion (Pachamama, 30-oct-2026)", () => {
  it("sube el Excel y dice cuantos entraron, por lista, y cuales no", async () => {
    importar.mockResolvedValueOnce({
      ok: true,
      resultado: {
        nuevos: 250,
        yaEstaban: 9,
        repetidos: 50,
        listas: [
          { etiqueta: "Lista: Pachamama Rumbas", contactos: 210 },
          { etiqueta: "Lista: Influencers", contactos: 15 },
        ],
        rechazadas: [{ fila: 40, nombre: "Ana", telefono: "12345", motivo: "Telefono que no se puede leer" }],
      },
    });
    render(<ImportarLista businessId="b" canales={[{ id: "c1", number: "+573212341289" }]} />);

    fireEvent.click(screen.getByRole("button", { name: /Importar lista de difusión/ }));
    const excel = new File(["x"], "base.xlsx");
    fireEvent.change(screen.getByLabelText("Excel de la lista"), { target: { files: [excel] } });
    fireEvent.click(screen.getByRole("button", { name: "Importar" }));

    await waitFor(() => expect(screen.getByText(/250 contactos nuevos · 9 ya tenían chat · 50 repetidos/)).toBeTruthy(), ESPERA);
    expect(screen.getByText("Lista: Pachamama Rumbas")).toBeTruthy();
    expect(screen.getByText(/Fila 40: Ana \(12345\)/)).toBeTruthy();
    const datos = importar.mock.calls[0]![1] as FormData;
    expect(datos.get("file")).toBe(excel);
    // Con un solo numero no hace falta elegirlo.
    expect(datos.get("channelId")).toBeNull();
  }, 20_000);

  it("sin un numero de Meta conectado no se puede importar", () => {
    render(<ImportarLista businessId="b" canales={[]} />);
    expect((screen.getByRole("button", { name: /Importar lista de difusión/ }) as HTMLButtonElement).disabled).toBe(true);
  });
});
