import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Product } from "@/types";

/**
 * La ficha tecnica (V342) en las dos pantallas del panel: el formulario (que lo
 * guardado vuelva al campo para editarlo o borrarlo) y el detalle (que el
 * equipo vea lo que el agente va a usar, o que no hay nada).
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

const RENGLONES = "Potencia: 1200 W\nCapacidad: 1,5 litros\nVoltaje: 110 V";

/** Lo que guarda el editor (el mismo de la descripcion) con negrita, cursiva y una lista. */
const CON_FORMATO =
  "<p><strong>Medidas</strong>, con caja:</p><ol><li>Alto 30 cm.</li><li>Ancho <em>20 cm</em>.</li></ol>";

function campo(): HTMLElement {
  return screen.getByRole("textbox", { name: "Ficha técnica" });
}

/** Lo que viaja al guardar: el campo oculto del editor. */
function enviado(): string {
  return (document.querySelector('input[name="technicalSheet"]') as HTMLInputElement).value;
}

function botones(barra: string): string[] {
  return within(screen.getByRole("toolbar", { name: barra }))
    .getAllByRole("button")
    .map((b) => b.getAttribute("aria-label") ?? "");
}

describe("el formulario del producto: la ficha tecnica", () => {
  it("tiene la misma barra de formato que la descripcion", () => {
    render(<ProductoFormularioPagina businessId="b1" producto={null} modo="crear" />);
    const deLaFicha = botones("Formato de ficha técnica");
    expect(deLaFicha).toEqual(botones("Formato de descripcion"));
    expect(deLaFicha).toEqual(expect.arrayContaining(["Negrita", "Cursiva", "Lista", "Lista numerada"]));
  });

  it("al volver a editar, el formato guardado sigue ahi y se vuelve a enviar igual", () => {
    render(<ProductoFormularioPagina businessId="b1" producto={{ ...MASCARILLA, technicalSheet: CON_FORMATO }} modo="editar" />);
    expect(campo().innerHTML).toBe(CON_FORMATO);
    expect(enviado()).toBe(CON_FORMATO);
  });

  it("el texto plano de antes vuelve al campo con sus renglones, listo para cambiarlo o borrarlo", () => {
    render(<ProductoFormularioPagina businessId="b1" producto={{ ...MASCARILLA, technicalSheet: RENGLONES }} modo="editar" />);
    expect(campo().querySelectorAll("p")).toHaveLength(3);
    expect(campo().textContent).toBe(RENGLONES.replaceAll("\n", ""));
    expect(campo().isContentEditable || campo().getAttribute("contenteditable") === "true").toBe(true);
  });

  it("un producto sin ficha tecnica (los de antes de la V342) abre el campo vacio", () => {
    render(<ProductoFormularioPagina businessId="b1" producto={{ ...MASCARILLA, technicalSheet: null }} modo="editar" />);
    expect(enviado()).toBe("");
  });

  it("al crear sale vacio", () => {
    render(<ProductoFormularioPagina businessId="b1" producto={null} modo="crear" />);
    expect(enviado()).toBe("");
  });
});

describe("el detalle del producto: la ficha tecnica", () => {
  it("se ve con su formato, como la descripcion", () => {
    render(<ProductoDetalleAdmin businessId="b1" producto={{ ...MASCARILLA, technicalSheet: CON_FORMATO }} puedeEditar={false} />);
    const negrita = screen.getByText("Medidas");
    expect(negrita.tagName).toBe("STRONG");
    expect(negrita.closest(".descripcion-producto")?.querySelectorAll("ol li")).toHaveLength(2);
    expect(screen.queryByText(/Sin ficha técnica/)).toBeNull();
  });

  it("el texto plano de antes se ve con sus renglones", () => {
    render(<ProductoDetalleAdmin businessId="b1" producto={{ ...MASCARILLA, technicalSheet: RENGLONES }} puedeEditar={false} />);
    const renglon = screen.getByText("Capacidad: 1,5 litros");
    expect(renglon.tagName).toBe("P");
    expect(renglon.closest(".descripcion-producto")?.querySelectorAll("p")).toHaveLength(3);
  });

  it("sin ficha tecnica lo dice", () => {
    render(<ProductoDetalleAdmin businessId="b1" producto={MASCARILLA} puedeEditar={false} />);
    expect(screen.getByText(/Sin ficha técnica/)).toBeTruthy();
  });

  it("el archivo original sale con su enlace (V343)", () => {
    const technicalSheetFile = { name: "manual.pdf", contentType: "application/pdf", size: 9, url: "https://x/f" };
    render(<ProductoDetalleAdmin businessId="b1" producto={{ ...MASCARILLA, technicalSheetFile }} puedeEditar={false} />);
    expect(screen.getByRole("link", { name: "manual.pdf" }).getAttribute("href")).toBe("https://x/f");
  });
});
