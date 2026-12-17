import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { StorefrontProduct } from "@/types";

// Cierre de la Fase 3 (CE-09, CE-10): un agotado se ve, pero no se puede agregar al carrito desde la tienda.
const agregar = vi.fn();
vi.mock("@/components/tienda/carrito-context", () => ({
  useCarritoOpcional: () => ({ agregar }),
}));

const { AgregarAlCarrito } = await import("./carrito-ui");

function producto(inStock?: boolean): StorefrontProduct {
  return {
    id: "p1",
    title: "Shampoo Romero",
    description: null,
    priceCents: 4_500_000,
    salePriceCents: null,
    currency: "COP",
    category: null,
    imageUrl: null,
    inStock,
  } as StorefrontProduct;
}

afterEach(() => {
  cleanup();
  agregar.mockReset();
});

describe("AgregarAlCarrito con la disponibilidad del servidor", () => {
  it("CE-10: un agotado dice Agotado, esta deshabilitado y no agrega", () => {
    render(<AgregarAlCarrito producto={producto(false)} />);
    const boton = screen.getByRole("button", { name: "Agotado" });
    expect((boton as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(boton);
    expect(agregar).not.toHaveBeenCalled();
  });

  it("con existencias (o sin dato, como antes) se agrega", () => {
    render(<AgregarAlCarrito producto={producto(true)} />);
    fireEvent.click(screen.getByRole("button", { name: "Agregar al carrito" }));
    expect(agregar).toHaveBeenCalledTimes(1);
    cleanup();
    render(<AgregarAlCarrito producto={producto(undefined)} />);
    fireEvent.click(screen.getByRole("button", { name: "Agregar al carrito" }));
    expect(agregar).toHaveBeenCalledTimes(2);
  });
});
