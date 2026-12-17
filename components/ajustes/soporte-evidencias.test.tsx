import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { EvidenciasSoporte, type EvidenciasSoporteHandle } from "./soporte-evidencias";

const MB = 1024 * 1024;

// jsdom no crea vistas previas: se sustituye por uno que las numera y anota
// cuales se liberan, que es lo que interesa comprobar.
let creadas: string[];
let liberadas: string[];

beforeEach(() => {
  creadas = [];
  liberadas = [];
  let n = 0;
  URL.createObjectURL = vi.fn(() => {
    const url = `blob:vista-${++n}`;
    creadas.push(url);
    return url;
  });
  URL.revokeObjectURL = vi.fn((url: string) => {
    liberadas.push(url);
  });
});

afterEach(() => cleanup());

/** Un archivo con el tamano pedido, sin reservar esos megas en memoria. */
function imagen(nombre: string, tipo = "image/png", tamano = 2048, cuando = 1): File {
  const archivo = new File(["x"], nombre, { type: tipo, lastModified: cuando });
  Object.defineProperty(archivo, "size", { value: tamano });
  return archivo;
}

function pintar(props: { disabled?: boolean; error?: string } = {}) {
  const ref = createRef<EvidenciasSoporteHandle>();
  const vista = render(<EvidenciasSoporte ref={ref} {...props} />);
  return { ref, ...vista };
}

function campo(): HTMLInputElement {
  return document.querySelector('input[type="file"]') as HTMLInputElement;
}

function elegir(...archivos: File[]) {
  fireEvent.change(campo(), { target: { files: archivos } });
}

function vistasPrevias(): string[] {
  return screen.queryAllByRole("img").map((img) => img.getAttribute("alt") ?? "");
}

describe("elegir imagenes", () => {
  it("sin imagenes ofrece adjuntar, y el formulario no recibe ninguna", () => {
    const { ref } = pintar();

    expect(screen.getByText("Adjuntar imagenes")).toBeTruthy();
    expect(screen.getByText("(opcional)")).toBeTruthy();
    expect(vistasPrevias()).toEqual([]);
    expect(ref.current?.archivos()).toEqual([]);
  });

  it("el selector solo ofrece los formatos admitidos, y deja elegir varias", () => {
    pintar();

    expect(campo().accept).toBe("image/jpeg,image/png,image/gif,image/webp");
    expect(campo().multiple).toBe(true);
  });

  it("ensena la vista previa de cada una, cuantas van y cuanto pesan", () => {
    const { ref } = pintar();
    const a = imagen("error.png", "image/png", 1 * MB);
    const b = imagen("config.jpg", "image/jpeg", 512 * 1024);

    elegir(a, b);

    expect(vistasPrevias()).toEqual(["error.png", "config.jpg"]);
    expect(screen.getByText(/2 de 10 · 1,5 MB de 10 MB/)).toBeTruthy();
    // Y el formulario las recibe en el orden en que se eligieron.
    expect(ref.current?.archivos()).toEqual([a, b]);
    expect(screen.getByText("Adjuntar mas imagenes")).toBeTruthy();
  });

  it("se puede quitar una sola, y su vista previa se libera", () => {
    const { ref } = pintar();
    const a = imagen("error.png");
    const b = imagen("config.png", "image/png", 4096);
    elegir(a, b);

    fireEvent.click(screen.getByRole("button", { name: "Quitar error.png" }));

    expect(vistasPrevias()).toEqual(["config.png"]);
    expect(ref.current?.archivos()).toEqual([b]);
    expect(liberadas).toEqual([creadas[0]]);
  });

  it("la misma imagen elegida dos veces cuenta una", () => {
    pintar();
    const a = imagen("error.png");

    elegir(a);
    elegir(a);

    expect(vistasPrevias()).toEqual(["error.png"]);
  });
});

describe("lo que no entra", () => {
  it("un archivo que no es imagen no llega a la lista, y se dice por que", () => {
    const { ref } = pintar();

    elegir(imagen("factura.pdf", "application/pdf"));

    expect(vistasPrevias()).toEqual([]);
    expect(ref.current?.archivos()).toEqual([]);
    const aviso = screen.getByRole("alert").textContent ?? "";
    expect(aviso).toContain("factura.pdf");
    expect(aviso).toContain("no es una imagen admitida");
  });

  it("una imagen de mas de 10 MB no entra; las buenas de la misma tanda si", () => {
    pintar();

    elegir(imagen("bien.png"), imagen("enorme.png", "image/png", 10 * MB + 1));

    expect(vistasPrevias()).toEqual(["bien.png"]);
    expect(screen.getByRole("alert").textContent).toContain("pesa mas de 10 MB");
  });

  it("no pasa de 10 imagenes, y al llegar deja de ofrecer mas", () => {
    pintar();
    const once = Array.from({ length: 11 }, (_, i) => imagen(`img-${i}.png`, "image/png", 1024, i));

    elegir(...once);

    expect(vistasPrevias()).toHaveLength(10);
    expect(screen.getByRole("alert").textContent).toContain("hasta 10");
    expect(document.querySelector('input[type="file"]')).toBeNull();
  });

  it("ni de 10 MB entre todas", () => {
    pintar();

    elegir(imagen("a.png", "image/png", 6 * MB), imagen("b.png", "image/png", 6 * MB, 2));

    expect(vistasPrevias()).toEqual(["a.png"]);
    expect(screen.getByRole("alert").textContent).toContain("Entre todas");
  });

  it("quitar una borra el aviso: ya no dice nada que siga siendo cierto", () => {
    pintar();
    elegir(imagen("a.png", "image/png", 6 * MB), imagen("b.png", "image/png", 6 * MB, 2));

    fireEvent.click(screen.getByRole("button", { name: "Quitar a.png" }));

    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("dentro del formulario", () => {
  it("ensena el problema que devolvio el servidor", () => {
    pintar({ error: "'captura.png' no es lo que dice ser" });

    expect(screen.getByRole("alert").textContent).toBe("'captura.png' no es lo que dice ser");
  });

  it("mientras se envia no se puede elegir ni quitar", () => {
    const { rerender } = pintar();
    elegir(imagen("error.png"));

    rerender(<EvidenciasSoporte disabled />);

    expect(campo().disabled).toBe(true);
    expect((screen.getByRole("button", { name: "Quitar error.png" }) as HTMLButtonElement).disabled)
      .toBe(true);
  });

  it("al cerrarse el dialogo, libera todas las vistas previas", () => {
    const { unmount } = pintar();
    elegir(imagen("a.png"), imagen("b.png", "image/png", 4096));

    unmount();

    expect(liberadas.sort()).toEqual([...creadas].sort());
  });
});
