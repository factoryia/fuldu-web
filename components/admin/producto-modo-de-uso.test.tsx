import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Product } from "@/types";

/**
 * El modo de uso (V224) en las dos pantallas del panel: el formulario (que lo
 * guardado vuelva al campo para editarlo o borrarlo) y el detalle (que el
 * equipo vea lo que el agente va a explicar, o que no hay nada).
 */
vi.mock("@/lib/actions/categorias", () => ({ crearCategoriaAction: vi.fn() }));
vi.mock("@/lib/actions/productos", () => ({
  guardarProductoAction: vi.fn(),
  leerFichaTecnicaAction: vi.fn(),
  borrarProductoAction: vi.fn(),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock("@/components/ui/galeria-de-fotos", () => ({ GaleriaDeFotos: () => null }));
vi.mock("@/components/admin/ficha-de-producto", () => ({ AtributosEditor: () => null }));
// La ficha trae la seccion de inventario (Fase 2): sus acciones son de servidor.
vi.mock("@/lib/actions/inventario", () => ({ cambiarUmbralAction: vi.fn(), dejarDeLlevarAction: vi.fn(), registrarOperacionAction: vi.fn() }));

const { ProductoFormularioPagina } = await import("./producto-formulario-pagina");
const { ProductoDetalleAdmin } = await import("./producto-detalle-admin");

beforeEach(() => {
  // jsdom no implementa los comandos de edicion del navegador (el editor de la descripcion).
  Object.defineProperty(document, "execCommand", { value: vi.fn(() => true), configurable: true, writable: true });
  Object.defineProperty(document, "queryCommandState", { value: vi.fn(() => false), configurable: true, writable: true });
});

afterEach(() => cleanup());

const MASCARILLA: Product = {
  id: "p1",
  sku: "mascarilla-1",
  title: "Mascarilla Bomba Ritual Botanico",
  description: null,
  priceCents: 5_700_000,
  salePriceCents: null,
  currency: "COP",
  available: true,
  published: true,
  category: "Capilar",
  imageUrl: null,
  stockQuantity: null,
  updatedAt: "2026-11-03T00:00:00Z",
  brand: null,
  unit: "UNIDAD",
  unitShort: "und",
  attributes: [],
};

const PASOS = "1. Despues del shampoo, aplica de medios a puntas.\n2. Deja actuar 5 minutos.\n3. Enjuaga.";

/** Lo que guarda el editor (el mismo de la descripcion) con negrita, cursiva y una lista. */
const CON_FORMATO =
  "<p><strong>Despues del shampoo</strong>, aplica:</p><ol><li>De medios a puntas.</li><li>Deja <em>5 minutos</em>.</li></ol>";

function campo(): HTMLElement {
  return screen.getByRole("textbox", { name: "Modo de uso" });
}

/** Lo que viaja al guardar: el campo oculto del editor. */
function enviado(): string {
  return (document.querySelector('input[name="usageInstructions"]') as HTMLInputElement).value;
}

function botones(barra: string): string[] {
  return within(screen.getByRole("toolbar", { name: barra }))
    .getAllByRole("button")
    .map((b) => b.getAttribute("aria-label") ?? "");
}

describe("el formulario del producto: el modo de uso", () => {
  it("tiene la misma barra de formato que la descripcion", () => {
    render(<ProductoFormularioPagina businessId="b1" producto={null} modo="crear" />);
    const deModoDeUso = botones("Formato de modo de uso");
    expect(deModoDeUso).toEqual(botones("Formato de descripcion"));
    expect(deModoDeUso).toEqual(expect.arrayContaining(["Negrita", "Cursiva", "Lista", "Lista numerada"]));
  });

  it("al volver a editar, el formato guardado sigue ahi y se vuelve a enviar igual", () => {
    render(<ProductoFormularioPagina businessId="b1" producto={{ ...MASCARILLA, usageInstructions: CON_FORMATO }} modo="editar" />);
    expect(campo().innerHTML).toBe(CON_FORMATO);
    expect(enviado()).toBe(CON_FORMATO);
  });

  it("el texto plano de antes vuelve al campo con sus renglones, listo para cambiarlo o borrarlo", () => {
    render(<ProductoFormularioPagina businessId="b1" producto={{ ...MASCARILLA, usageInstructions: PASOS }} modo="editar" />);
    expect(campo().querySelectorAll("p")).toHaveLength(3);
    expect(campo().textContent).toBe(PASOS.replaceAll("\n", ""));
    expect(campo().isContentEditable || campo().getAttribute("contenteditable") === "true").toBe(true);
  });

  it("un producto sin modo de uso (los de antes de la V224) abre el campo vacio", () => {
    render(<ProductoFormularioPagina businessId="b1" producto={{ ...MASCARILLA, usageInstructions: null }} modo="editar" />);
    expect(enviado()).toBe("");
  });

  it("al crear sale vacio", () => {
    render(<ProductoFormularioPagina businessId="b1" producto={null} modo="crear" />);
    expect(enviado()).toBe("");
  });
});

describe("el detalle del producto: el modo de uso", () => {
  it("se ve con su formato, como la descripcion", () => {
    render(<ProductoDetalleAdmin businessId="b1" producto={{ ...MASCARILLA, usageInstructions: CON_FORMATO }} puedeEditar={false} />);
    const negrita = screen.getByText("Despues del shampoo");
    expect(negrita.tagName).toBe("STRONG");
    expect(negrita.closest(".descripcion-producto")?.querySelectorAll("ol li")).toHaveLength(2);
    expect(screen.queryByText(/Sin modo de uso/)).toBeNull();
  });

  it("el texto plano de antes se ve con sus renglones", () => {
    render(<ProductoDetalleAdmin businessId="b1" producto={{ ...MASCARILLA, usageInstructions: PASOS }} puedeEditar={false} />);
    const renglon = screen.getByText("2. Deja actuar 5 minutos.");
    expect(renglon.tagName).toBe("P");
    expect(renglon.closest(".descripcion-producto")?.querySelectorAll("p")).toHaveLength(3);
  });

  it("sin modo de uso lo dice: el agente no explica como se usa", () => {
    render(<ProductoDetalleAdmin businessId="b1" producto={MASCARILLA} puedeEditar={false} />);
    expect(screen.getByText(/Sin modo de uso/)).toBeTruthy();
  });
});
