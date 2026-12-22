import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Product } from "@/types";

/** Subir la ficha tecnica desde un archivo (V343): lo leido entra al editor para revisarlo y nada se guarda solo. */
const leer = vi.fn();
vi.mock("@/lib/actions/productos", () => ({ leerFichaTecnicaAction: (...a: unknown[]) => leer(...a) }));

const { FichaTecnicaDelProducto } = await import("./ficha-tecnica-del-producto");

const LEIDO = "<ul><li><strong>Potencia:</strong> 1200 W</li></ul>";
const PDF = () => new File(["%PDF-1.7"], "licuadora.pdf", { type: "application/pdf" });

beforeEach(() => {
  leer.mockReset();
  Object.defineProperty(document, "execCommand", { value: vi.fn(() => true), configurable: true, writable: true });
  Object.defineProperty(document, "queryCommandState", { value: vi.fn(() => false), configurable: true, writable: true });
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function pintar(producto: Partial<Product> | null = null, onLeyendo?: (l: boolean) => void) {
  render(
    <form>
      <input name="title" defaultValue="Licuadora Oster" />
      <FichaTecnicaDelProducto businessId="b1" producto={producto as Product | null} onLeyendo={onLeyendo} />
    </form>,
  );
}
const campo = (n: string) => (document.querySelector(`input[name="${n}"]`) as HTMLInputElement).value;
const subir = (archivo: File) =>
  fireEvent.change(screen.getByLabelText("Archivo de la ficha técnica"), { target: { files: [archivo] } });

describe("subir la ficha tecnica desde un archivo", () => {
  it("lo leido entra al editor, con el aviso de revisarlo, y no se puede guardar mientras lee", async () => {
    leer.mockResolvedValue({ texto: LEIDO, aviso: null });
    const onLeyendo = vi.fn();
    pintar(null, onLeyendo);
    subir(PDF());
    expect(screen.getByText("Leyendo archivo…")).toBeTruthy();
    await waitFor(() => expect(campo("technicalSheet")).toBe(LEIDO));
    expect(screen.getByRole("textbox", { name: "Ficha técnica" }).innerHTML).toBe(LEIDO);
    expect(screen.getByRole("status").textContent).toMatch(/Revisa el texto antes de guardar/);
    expect(screen.getByText("licuadora.pdf")).toBeTruthy();
    expect(onLeyendo.mock.calls.map((c) => c[0])).toEqual([true, false]);
    expect((leer.mock.calls[0][1] as FormData).get("product")).toBe("Licuadora Oster");
  });

  it("si ya hay una ficha escrita, pregunta antes de reemplazarla", async () => {
    leer.mockResolvedValue({ texto: LEIDO, aviso: null });
    const confirmar = vi.spyOn(window, "confirm").mockReturnValue(false);
    pintar({ technicalSheet: "<p>La mia</p>" });
    subir(PDF());
    await waitFor(() => expect(confirmar).toHaveBeenCalled());
    await screen.findByText(/Se dejó la ficha que ya estaba/);
    expect(campo("technicalSheet")).toBe("<p>La mia</p>");
    expect(screen.getByText("licuadora.pdf")).toBeTruthy();
  });

  it("si no se pudo leer, queda adjunto y lo dice; si no se acepta, no queda", async () => {
    leer.mockResolvedValueOnce({ texto: null, aviso: "No se pudo leer el archivo. Queda adjunto." });
    pintar();
    subir(PDF());
    await screen.findByText(/Queda adjunto/);
    expect(screen.getByText("licuadora.pdf")).toBeTruthy();

    leer.mockResolvedValueOnce({ texto: null, aviso: null, error: "Sube la ficha en PDF, Word o foto." });
    subir(new File(["MZ"], "virus.pdf"));
    await screen.findByText(/Sube la ficha en PDF/);
    expect(screen.queryByText("virus.pdf")).toBeNull();
  });

  it("mas de 10 MB no se manda a leer", () => {
    pintar();
    const grande = PDF();
    Object.defineProperty(grande, "size", { value: 10 * 1024 * 1024 + 1 });
    subir(grande);
    expect(leer).not.toHaveBeenCalled();
    expect(screen.getByRole("status").textContent).toMatch(/más de 10 MB/);
  });

  it("el que ya tiene se ve con su enlace y se puede quitar", () => {
    pintar({ technicalSheetFile: { name: "manual.pdf", contentType: "application/pdf", size: 9, url: "https://x/f" } });
    expect(screen.getByRole("link", { name: "manual.pdf" }).getAttribute("href")).toBe("https://x/f");
    expect(campo("technicalSheetFileRemoved")).toBe("");
    fireEvent.click(screen.getByRole("button", { name: "Quitar el archivo de la ficha técnica" }));
    expect(screen.queryByText("manual.pdf")).toBeNull();
    expect(campo("technicalSheetFileRemoved")).toBe("1");
  });
});
