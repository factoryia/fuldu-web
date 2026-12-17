import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { Order, PedidoEnLucia } from "@/types";

const consultar = vi.fn();
const reenviar = vi.fn();
vi.mock("@/lib/actions/lucia", () => ({
  pedidoEnLuciaAction: (...a: unknown[]) => consultar(...a),
  reenviarALuciaAction: (...a: unknown[]) => reenviar(...a),
}));
vi.mock("@/lib/toast", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/lib/actions/despacho-del-pedido", () => ({ resolverLuciaAction: vi.fn() }));

import { PedidoEnLuciaSeccion } from "./pedido-en-lucia";

const pedido = { id: "o-1", status: "PAID" } as Order;
const base: PedidoEnLucia = {
  connected: true, status: null, documentType: null, luciaId: null, consecutive: null,
  total: null, error: null, attempts: null, updatedAt: null,
};

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("el pedido en Lucia", () => {
  it("si no entro, dice por que y deja reenviarlo; al entrar muestra el consecutivo", async () => {
    consultar.mockResolvedValue({ ok: true, valor: { ...base, status: "FAILED", error: "Productos no encontrados: SKU-9" } });
    reenviar.mockResolvedValue({ ok: true, valor: { ...base, status: "SENT", documentType: "sale", consecutive: 15 } });
    render(<PedidoEnLuciaSeccion businessId="b-1" pedido={pedido} />);

    expect(await screen.findByText(/Productos no encontrados: SKU-9/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Reenviar a Lucia" }));
    await waitFor(() => expect(screen.getByText(/Venta 15 en Lucia/)).toBeTruthy());
    expect(reenviar).toHaveBeenCalledWith("b-1", "o-1");
    expect(screen.queryByRole("button", { name: /Lucia/ })).toBeNull();
  });

  it("sin Lucia conectada, o con el pedido sin pagar, no se ve", async () => {
    consultar.mockResolvedValue({ ok: true, valor: { ...base, connected: false } });
    const { container } = render(<PedidoEnLuciaSeccion businessId="b-1" pedido={pedido} />);
    await waitFor(() => expect(consultar).toHaveBeenCalled());
    expect(container.textContent).toBe("");

    cleanup();
    render(<PedidoEnLuciaSeccion businessId="b-1" pedido={{ ...pedido, status: "PENDING" }} />);
    expect(consultar).toHaveBeenCalledTimes(1);
  });
});
