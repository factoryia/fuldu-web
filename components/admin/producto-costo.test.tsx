import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Product } from "@/types";

/**
 * El costo en la ficha del producto (permisos v2): va aparte de editar el
 * producto. Con GET_ y PUT_COSTOS_PRODUCTOS es un campo; con solo GET_ se ve
 * como texto y no viaja en el formulario (un campo vacio que no se puede leer
 * borraria el costo al guardar); sin GET_ no aparece.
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

const { ProductoFormularioPagina } = await import("./producto-formulario-pagina");

beforeEach(() => {
  Object.defineProperty(document, "execCommand", { value: vi.fn(() => true), configurable: true, writable: true });
  Object.defineProperty(document, "queryCommandState", { value: vi.fn(() => false), configurable: true, writable: true });
});

afterEach(() => cleanup());

const PAN: Product = {
  id: "p1",
  sku: "pan-1",
  title: "Pan",
  description: null,
  priceCents: 1_000_000,
  salePriceCents: null,
  currency: "COP",
  available: true,
  published: true,
  category: null,
  imageUrl: null,
  stockQuantity: null,
  updatedAt: "2026-11-04T00:00:00Z",
  brand: null,
  unit: "UNIDAD",
  unitShort: "und",
  attributes: [],
  unitCostCents: 600_000,
};

const campoDeCosto = () => document.querySelector('input[name="unitCostCents"]');

describe("el costo en la ficha del producto", () => {
  it("con ver y cambiar costos es un campo con lo guardado", () => {
    render(<ProductoFormularioPagina businessId="b1" producto={PAN} modo="editar" costo="cambiar" />);
    expect((campoDeCosto() as HTMLInputElement).value).toBe("6.000");
  });

  it("con solo ver costos se lee y no viaja en el formulario", () => {
    render(<ProductoFormularioPagina businessId="b1" producto={PAN} modo="editar" costo="ver" />);
    expect(campoDeCosto()).toBeNull();
    expect(screen.getByText(/te deja verlo, no cambiarlo/)).toBeTruthy();
  });

  it("sin ver costos no aparece", () => {
    render(<ProductoFormularioPagina businessId="b1" producto={{ ...PAN, unitCostCents: null }} modo="editar" costo="nada" />);
    expect(campoDeCosto()).toBeNull();
    expect(screen.queryByText(/te deja verlo/)).toBeNull();
  });
});
