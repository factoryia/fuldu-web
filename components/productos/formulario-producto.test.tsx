import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Product } from "@/types";

// La accion es de servidor: aqui se prueba la pantalla, no el viaje al backend.
const guardar = vi.fn();
vi.mock("@/lib/actions/productos", () => ({
  guardarProductoAction: (...args: unknown[]) => guardar(...args),
  leerFichaTecnicaAction: vi.fn(),
}));

const { FormularioProducto } = await import("./formulario-producto");

beforeEach(() => {
  // jsdom no implementa el modal nativo.
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  guardar.mockReset();
});

afterEach(() => cleanup());

const CASA: Product = {
  id: "p1",
  sku: "casa-1",
  title: "Casa Space Luxury",
  description: null,
  priceCents: 5_000_000,
  salePriceCents: null,
  currency: "COP",
  available: true,
  published: true,
  category: "Casas",
  imageUrl: null,
  stockQuantity: null,
  updatedAt: "2026-10-11T00:00:00Z",
  brand: null,
  unit: "UNIDAD",
  unitShort: "und",
  attributes: [],
};

function pintar(producto: Product | null) {
  return render(<FormularioProducto businessId="b1" producto={producto} onClose={() => {}} />);
}

function cantidad(): HTMLInputElement {
  return screen.getByLabelText(/cantidad en inventario/i) as HTMLInputElement;
}

describe("FormularioProducto: cantidad en inventario", () => {
  it("en un producto nuevo el campo esta vacio y dice que vacio es sin control", () => {
    pintar(null);

    const campo = cantidad();
    expect(campo.value).toBe("");
    expect(campo.name).toBe("stockQuantity");
    expect(campo.type).toBe("number");
    expect(campo.min).toBe("0");
    expect(campo.step).toBe("1");
    expect(campo.placeholder).toBe("Sin control");
    expect(screen.getByText(/dejalo vacio si no llevas inventario/i)).toBeTruthy();
  });

  it("un producto sin control de inventario tambien sale vacio, no con 0", () => {
    pintar({ ...CASA, stockQuantity: null });

    expect(cantidad().value).toBe("");
  });

  it("muestra la cantidad guardada", () => {
    pintar({ ...CASA, stockQuantity: 12 });

    expect(cantidad().value).toBe("12");
  });

  it("cero es cero, no vacio: el producto esta agotado", () => {
    pintar({ ...CASA, stockQuantity: 0 });

    expect(cantidad().value).toBe("0");
  });

  it("la cantidad viaja en el formulario al guardar", async () => {
    guardar.mockResolvedValue({ guardadoAt: 1 });
    pintar(CASA);

    fireEvent.change(cantidad(), { target: { value: "7" } });
    fireEvent.click(screen.getByRole("button", { name: /^guardar$/i }));

    await waitFor(() => expect(guardar).toHaveBeenCalledTimes(1));
    // bind(null, businessId, productId) + (prev, formData)
    const formData = guardar.mock.calls[0][3] as FormData;
    expect(formData.get("stockQuantity")).toBe("7");
    expect(formData.get("available")).toBe("on");
  });
});
