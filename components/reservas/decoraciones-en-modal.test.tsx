import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import type { DecorationPackage } from "@/types";

const guardar = vi.fn();
const guardarFotos = vi.fn();
const pdf = vi.fn();
const subirPdf = vi.fn();
vi.mock("@/lib/actions/reservas", () => ({
  borrarPaqueteAction: vi.fn(),
  guardarConfirmacionAction: vi.fn(),
  guardarPaqueteAction: (...a: unknown[]) => guardar(...a),
  guardarFotosDePaqueteAction: (...a: unknown[]) => guardarFotos(...a),
  pdfDeDecoracionesAction: (...a: unknown[]) => pdf(...a),
  quitarPdfDeDecoracionesAction: vi.fn(),
  subirPdfDeDecoracionesAction: (...a: unknown[]) => subirPdf(...a),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/lib/toast", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

const { DecoracionesEnModal } = await import("./decoraciones-en-modal");

const romantica: DecorationPackage = {
  id: "p1", name: "Romántica", items: ["Velas", "Pétalos"], priceCents: 40_000_000, depositPercent: 50,
  depositCents: 20_000_000, active: true,
  photos: [
    { key: "b1/r1.jpg", url: "https://s3/r1.jpg" },
    { key: "b1/r2.jpg", url: "https://s3/r2.jpg" },
  ],
};

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    this.removeAttribute("open");
  };
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function abrir() {
  pdf.mockResolvedValue({ name: "decoraciones.pdf", url: "https://s3/decoraciones.pdf" });
  render(
    <DecoracionesEnModal
      businessId="b1"
      paquetes={[romantica]}
      confirmacion={{ durationMinutes: null, paymentInstructions: null, policies: null }}
      puedeEditar
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: /Decoraciones y resumen/ }));
}

describe("Decoraciones con fotos y PDF (Pachamama, 22 oct 2026)", () => {
  it("cada decoracion es una tarjeta con su foto y se pasa entre sus fotos", async () => {
    abrir();

    const foto = screen.getByRole("img", { name: "Romántica" }) as HTMLImageElement;
    expect(foto.src).toBe("https://s3/r1.jpg");
    fireEvent.click(screen.getByRole("button", { name: "Ver la foto 2 de Romántica" }));
    expect((screen.getByRole("img", { name: "Romántica" }) as HTMLImageElement).src).toBe("https://s3/r2.jpg");
    expect(screen.getByText("✔️ Velas")).toBeTruthy();
    expect(await screen.findByRole("link", { name: "decoraciones.pdf" })).toBeTruthy();
  });

  it("al guardar un paquete tambien guarda sus fotos", async () => {
    guardar.mockResolvedValue({ ok: true, paquete: romantica });
    guardarFotos.mockResolvedValue({ ok: true, paquete: romantica });
    abrir();

    fireEvent.click(screen.getByRole("button", { name: "Editar Romántica" }));
    expect(screen.getByRole("list", { name: "Fotos de la decoración" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Guardar paquete" }));

    await waitFor(() => expect(guardarFotos).toHaveBeenCalledWith("b1", "p1", expect.any(FormData)));
    const fd = guardarFotos.mock.calls[0]![2] as FormData;
    expect(JSON.parse(String(fd.get("fotosOrden")))).toEqual(["k:b1/r1.jpg", "k:b1/r2.jpg"]);
  });
});
