import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { PaginaDeInventario, RegistroDeImportacion } from "@/types";

const revertir = vi.fn();
const reporte = vi.fn();
vi.mock("@/lib/actions/importacion-de-existencias", () => ({
  revertirImportacionAction: (...a: unknown[]) => revertir(...a),
  reporteDeImportacionAction: (...a: unknown[]) => reporte(...a),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
// El asistente no se abre en estas pruebas: no hace falta su servidor.
vi.mock("@/components/admin/inventario/importar-existencias", () => ({ ImportarExistencias: () => null }));

const { ImportacionesAdmin } = await import("./importaciones-admin");

const NEGOCIO = "b0000000-0000-0000-0000-000000000001";
const registro: RegistroDeImportacion = {
  id: "imp-1",
  archivo: "products_stock_2026-10-29 14_06_28.xlsx",
  hoja: "Informe",
  foto: "2026-10-29T19:06:28Z",
  modo: "LOCATIONS",
  estado: "APPLIED",
  filas: 3207,
  productos: 2162,
  celdasQueCambian: 5009,
  celdasIguales: 14449,
  celdasOmitidas: 0,
  celdasRechazadas: 1045,
  aplicadaPor: null,
  aplicadaPorNombre: "Ana",
  aplicada: "2026-11-18T20:00:00Z",
  revertidaPor: null,
  revertida: null,
  repetida: false,
};
const pagina: PaginaDeInventario<RegistroDeImportacion> = { elementos: [registro], pagina: 0, tamano: 25, total: 1 };

beforeEach(() => {
  revertir.mockReset();
  reporte.mockReset();
  vi.spyOn(window, "confirm").mockReturnValue(true);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("ImportacionesAdmin", () => {
  it("revierte una sola vez aunque se haga doble clic y muestra lo que no se revirtio con su motivo", async () => {
    let terminar: (v: unknown) => void = () => {};
    revertir.mockReturnValue(new Promise((r) => (terminar = r)));
    render(<ImportacionesAdmin businessId={NEGOCIO} importaciones={pagina} delNegocio puedeImportar />);

    const boton = screen.getByRole("button", { name: "Revertir" });
    fireEvent.click(boton);
    fireEvent.click(boton);
    await waitFor(() => expect(revertir).toHaveBeenCalled());
    expect(window.confirm).toHaveBeenCalledTimes(1);
    expect(revertir).toHaveBeenCalledTimes(1);

    terminar({
      ok: true,
      valor: {
        importacionId: "imp-1",
        revertidos: 4,
        saltados: 2,
        yaEstaba: false,
        noRevertidos: [
          { productId: "p1", sku: "B2", producto: "Crema B", ubicacion: null, motivo: "No llevaba stock antes de la importacion y despues tuvo otros movimientos." },
          { productId: "p2", sku: "C3", producto: "Crema C", ubicacion: "Bodega Master", motivo: "Cambio despues de la importacion (3 -> 1): se deja como esta." },
        ],
      },
    });
    await waitFor(() => expect(screen.getByTestId("no-revertidos")).toBeTruthy());
    expect(screen.getByText(/Revertida en parte/)).toBeTruthy();
    expect(screen.getByText("Crema B")).toBeTruthy();
    expect(screen.getByText(/Bodega Master/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Descargar lista" })).toBeTruthy();
  });

  it("sin permiso de importar o con Lucia no ofrece revertir", () => {
    render(<ImportacionesAdmin businessId={NEGOCIO} importaciones={pagina} delNegocio={false} puedeImportar />);
    expect(screen.queryByRole("button", { name: "Revertir" })).toBeNull();
    expect(screen.getByText("El stock lo actualiza Lucia")).toBeTruthy();
  });
});
