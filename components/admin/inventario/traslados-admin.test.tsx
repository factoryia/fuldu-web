import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { UbicacionDeInventario } from "@/types";

const existencias = vi.fn();
const trasladar = vi.fn();
vi.mock("@/lib/actions/ubicaciones", () => ({
  existenciasDelProductoAction: (...a: unknown[]) => existencias(...a),
  trasladarAction: (...a: unknown[]) => trasladar(...a),
}));
const cargar = vi.fn();
vi.mock("@/lib/actions/productos", () => ({ cargarProductosAction: (...a: unknown[]) => cargar(...a) }));

const { TrasladoDialog } = await import("./traslados-admin");

const NEGOCIO = "b0000000-0000-0000-0000-000000000001";
const u = (id: string, nombre: string, principal = false): UbicacionDeInventario => ({
  id, businessId: NEGOCIO, nombre, tipo: "STORE", sedeId: null, activa: true, principal, vendeEnLinea: true,
  prioridad: 100, unidades: 0, productos: 0,
});
const UBICACIONES = [u("u-principal", "Tienda Principal", true), u("u-bodega", "Bodega Master")];

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  existencias.mockReset().mockResolvedValue({
    ok: true,
    valor: {
      ubicaciones: [
        { ubicacionId: "u-principal", ubicacion: "Tienda Principal", tipo: "STORE", activa: true, principal: true, vendeEnLinea: true, cantidad: 15 },
        { ubicacionId: "u-bodega", ubicacion: "Bodega Master", tipo: "STORE", activa: true, principal: false, vendeEnLinea: true, cantidad: 40 },
      ],
      sedesDeLucia: [],
    },
  });
  trasladar.mockReset();
  cargar.mockReset().mockResolvedValue({
    ok: true,
    pagina: { items: [{ id: "p1", sku: "CR-1", title: "Crema corporal", stockQuantity: 15 }], total: 1, page: 0, size: 8 },
  });
});
afterEach(cleanup);

async function conUnProducto() {
  render(<TrasladoDialog businessId={NEGOCIO} ubicaciones={UBICACIONES} onClose={() => {}} onHecho={() => {}} />);
  fireEvent.change(screen.getByLabelText("Agregar producto al traslado"), { target: { value: "crema" } });
  fireEvent.click(await screen.findByRole("button", { name: /Crema corporal/ }));
  await screen.findByText(/En Bodega Master: 40/);
}

describe("Trasladar mercancia", () => {
  it("propone de la bodega a la principal y dice cuanto hay en cada una", async () => {
    await conUnProducto();
    expect((screen.getByLabelText("Sale de") as HTMLSelectElement).value).toBe("u-bodega");
    expect((screen.getByLabelText("Entra a") as HTMLSelectElement).value).toBe("u-principal");
    expect(screen.getByText(/en Tienda Principal: 15/)).toBeTruthy();
  });

  it("no deja trasladar mas de lo que hay en el origen ni a la misma ubicacion", async () => {
    await conUnProducto();
    fireEvent.change(screen.getByLabelText("Cantidad de Crema corporal"), { target: { value: "41" } });
    expect(screen.getByText("En el origen hay 40")).toBeTruthy();
    expect((screen.getByRole("button", { name: "Trasladar" }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("Cantidad de Crema corporal"), { target: { value: "10" } });
    fireEvent.change(screen.getByLabelText("Entra a"), { target: { value: "u-bodega" } });
    expect((screen.getByRole("button", { name: "Trasladar" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("manda el traslado con una llave que se repite solo ante un conflicto", async () => {
    trasladar.mockResolvedValueOnce({ ok: false, code: "CONFLICTO_CONCURRENTE", message: "Otra operacion" });
    trasladar.mockResolvedValueOnce({
      ok: true,
      valor: { id: "t1", origenId: "u-bodega", origen: "Bodega Master", destinoId: "u-principal", destino: "Tienda Principal",
        lineas: 1, unidades: 10, nota: null, creadoPor: null, creadoPorNombre: null, creado: "2026-11-18T15:00:00Z", repetido: false },
    });
    const onHecho = vi.fn();
    render(<TrasladoDialog businessId={NEGOCIO} ubicaciones={UBICACIONES} onClose={() => {}} onHecho={onHecho} />);
    fireEvent.change(screen.getByLabelText("Agregar producto al traslado"), { target: { value: "crema" } });
    fireEvent.click(await screen.findByRole("button", { name: /Crema corporal/ }));
    await screen.findByText(/En Bodega Master: 40/);
    fireEvent.change(screen.getByLabelText("Cantidad de Crema corporal"), { target: { value: "10" } });
    const boton = screen.getByRole("button", { name: "Trasladar" });
    fireEvent.click(boton);
    await screen.findByText("Otra operacion");
    fireEvent.click(boton);
    await waitFor(() => expect(onHecho).toHaveBeenCalled());
    expect(trasladar.mock.calls[0][1]).toEqual({
      fromLocationId: "u-bodega",
      toLocationId: "u-principal",
      lines: [{ productId: "p1", quantity: 10 }],
      note: null,
    });
    expect(trasladar.mock.calls[1][2]).toBe(trasladar.mock.calls[0][2]);
  });
});
