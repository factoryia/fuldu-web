import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// La accion es de servidor: aqui se prueba lo que la pantalla le manda, no el
// viaje al backend.
const crear = vi.fn();
vi.mock("@/lib/actions/soporte", () => ({
  crearSolicitudSoporteAction: (...args: unknown[]) => crear(...args),
}));
vi.mock("@/lib/toast", () => ({ toast: vi.fn() }));

const { SoporteForm } = await import("./soporte-form");

const DESCRIPCION = "El agente dejo de contestar por WhatsApp";

beforeEach(() => {
  // jsdom no implementa el modal nativo ni las vistas previas de archivos.
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  URL.createObjectURL = vi.fn(() => "blob:vista");
  URL.revokeObjectURL = vi.fn();
  crear.mockReset();
  crear.mockResolvedValue({ savedAt: Date.now() });
});

afterEach(() => cleanup());

function imagen(nombre: string): File {
  return new File(["x"], nombre, { type: "image/png", lastModified: nombre.length });
}

function abrirYEscribir() {
  render(<SoporteForm />);
  fireEvent.click(screen.getByRole("button", { name: /Pedir soporte/ }));
  fireEvent.change(screen.getByLabelText("Que necesitas"), { target: { value: DESCRIPCION } });
}

function adjuntar(...archivos: File[]) {
  const campo = document.querySelector('input[type="file"]') as HTMLInputElement;
  fireEvent.change(campo, { target: { files: archivos } });
}

async function enviar(): Promise<FormData> {
  fireEvent.click(screen.getByRole("button", { name: "Enviar solicitud" }));
  await waitFor(() => expect(crear).toHaveBeenCalledTimes(1));
  return crear.mock.calls[0][1] as FormData;
}

describe("pedir soporte", () => {
  it("sin imagenes, el formulario sale como siempre: solo la descripcion", async () => {
    abrirYEscribir();

    const datos = await enviar();

    expect(datos.get("description")).toBe(DESCRIPCION);
    expect(datos.getAll("evidence")).toEqual([]);
  });

  it("con imagenes, viajan todas junto a la descripcion y en su orden", async () => {
    abrirYEscribir();
    adjuntar(imagen("error.png"), imagen("config-del-canal.png"));

    const datos = await enviar();

    expect(datos.get("description")).toBe(DESCRIPCION);
    expect(datos.getAll("evidence").map((f) => (f as File).name)).toEqual([
      "error.png",
      "config-del-canal.png",
    ]);
  });

  it("una imagen quitada antes de enviar no viaja", async () => {
    abrirYEscribir();
    adjuntar(imagen("error.png"), imagen("equivocada.png"));
    fireEvent.click(screen.getByRole("button", { name: "Quitar equivocada.png" }));

    const datos = await enviar();

    expect(datos.getAll("evidence").map((f) => (f as File).name)).toEqual(["error.png"]);
  });

  it("si el envio falla, el dialogo sigue abierto con sus imagenes para reintentar", async () => {
    crear.mockResolvedValue({
      error: "No se pudo enviar la solicitud. Intenta de nuevo.",
      values: { description: DESCRIPCION },
    });
    abrirYEscribir();
    adjuntar(imagen("error.png"));

    await enviar();

    expect(await screen.findByText("No se pudo enviar la solicitud. Intenta de nuevo.")).toBeTruthy();
    expect(screen.getByRole("img", { name: "error.png" })).toBeTruthy();
  });

  it("el problema de las imagenes que devuelve el servidor sale junto a ellas", async () => {
    crear.mockResolvedValue({
      fieldErrors: { evidence: "'error.png' no es lo que dice ser" },
      values: { description: DESCRIPCION },
    });
    abrirYEscribir();
    adjuntar(imagen("error.png"));

    await enviar();

    expect(await screen.findByText("'error.png' no es lo que dice ser")).toBeTruthy();
  });
});
