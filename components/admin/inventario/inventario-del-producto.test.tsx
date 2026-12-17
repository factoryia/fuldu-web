import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Product } from "@/types";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh, push: vi.fn() }) }));
const cambiarUmbral = vi.fn();
vi.mock("@/lib/actions/inventario", () => ({
  cambiarUmbralAction: (...args: unknown[]) => cambiarUmbral(...args),
  dejarDeLlevarAction: vi.fn(),
  registrarOperacionAction: vi.fn(),
}));

const { InventarioDelProducto } = await import("./inventario-del-producto");

const NEGOCIO = "b0000000-0000-0000-0000-000000000001";
const PRODUCTO: Product = {
  id: "p1", sku: "CR-1", title: "Crema corporal", description: null, priceCents: 100, salePriceCents: null,
  currency: "COP", available: true, published: true, category: null, imageUrl: null, stockQuantity: 4,
  updatedAt: "2026-11-18", brand: null, unit: "UNIDAD", unitShort: "und", attributes: [],
};
const BASE = {
  fuente: "MEZZI" as const,
  umbral: { productId: "p1", own: null, effective: 5 },
  umbralDelNegocio: 5,
  movimientos: [
    {
      occurredAt: "2026-11-18T15:00:00Z", productId: "p1", product: "Crema corporal", reason: "RESTOCK",
      before: 1, after: 4, delta: 3, shortfall: 0, orderId: null, orderLabel: null, reference: null,
      note: "factura 12", cause: "PURCHASE", actor: "Ana",
    },
  ],
  totalDeMovimientos: 7,
  puedeRegistrar: true,
};

beforeEach(() => {
  refresh.mockReset();
  cambiarUmbral.mockReset();
});
afterEach(cleanup);

describe("Ficha > Inventario", () => {
  it("dice el stock con el aviso que vale, los ultimos movimientos y el enlace al historial completo", () => {
    render(<InventarioDelProducto businessId={NEGOCIO} producto={PRODUCTO} inventario={BASE} />);
    expect(screen.getByText("Quedan 4")).toBeTruthy();
    expect(screen.getByText("factura 12")).toBeTruthy();
    expect(screen.getByText(/Compra a un proveedor/)).toBeTruthy();
    expect(screen.getByRole("link", { name: /Ver todo el historial \(7\)/ }).getAttribute("href")).toBe(
      "/admin/inventario/movimientos?producto=p1",
    );
    expect(screen.getByRole("button", { name: "Entrada" })).toBeTruthy();
  });

  it("el aviso propio se guarda; en blanco vuelve al del negocio", async () => {
    cambiarUmbral.mockResolvedValue({ ok: true, valor: { productId: "p1", own: 2, effective: 2 } });
    render(<InventarioDelProducto businessId={NEGOCIO} producto={PRODUCTO} inventario={BASE} />);
    fireEvent.change(screen.getByLabelText("Avisar cuando queden"), { target: { value: "2" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar aviso" }));
    await waitFor(() => expect(cambiarUmbral).toHaveBeenCalledWith(NEGOCIO, "p1", 2));
    expect(refresh).toHaveBeenCalled();
  });

  it("con Lucia o sin permiso no se registra nada", () => {
    const { unmount } = render(
      <InventarioDelProducto businessId={NEGOCIO} producto={PRODUCTO} inventario={{ ...BASE, fuente: "LUCIA" }} />,
    );
    expect(screen.getByText("El stock lo actualiza Lucia")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Entrada" })).toBeNull();
    unmount();
    render(
      <InventarioDelProducto businessId={NEGOCIO} producto={PRODUCTO} inventario={{ ...BASE, puedeRegistrar: false }} />,
    );
    expect(screen.queryByRole("button", { name: "Entrada" })).toBeNull();
    expect((screen.getByLabelText("Avisar cuando queden") as HTMLInputElement).disabled).toBe(true);
  });

  it("por ubicacion dice lo mismo que el panel de Inventario: 0 registrado, sin registro y total", () => {
    const fila = (id: string, ubicacion: string, cantidad: number, registrada: boolean) => ({
      ubicacionId: id, ubicacion, tipo: "STORE" as const, activa: true, principal: id === "u1", vendeEnLinea: true,
      cantidad, registrada,
    });
    render(
      <InventarioDelProducto
        businessId={NEGOCIO}
        producto={PRODUCTO}
        inventario={{
          ...BASE,
          ubicaciones: [{ id: "u1", name: "Principal", cantidad: 4 }, { id: "u2", name: "Unico", cantidad: 0 }, { id: "u3", name: "Llanocentro", cantidad: 0 }],
          existencias: [fila("u1", "Principal", 4, true), fila("u2", "Unico", 0, true), fila("u3", "Llanocentro", 0, false)],
        }}
      />,
    );
    const tabla = screen.getByRole("table", { name: /Existencias de Crema corporal por ubicacion/ });
    const filas = Array.from(tabla.querySelectorAll("tbody tr")).map((r) => r.textContent);
    expect(filas).toEqual(["PrincipalPrincipal4", "Unico0", "LlanocentroSin registro"]);
    expect(tabla.querySelector("tfoot")?.textContent).toBe("Total4");
  });
});
