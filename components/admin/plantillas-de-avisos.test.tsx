import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

import { PlantillasDeAvisos } from "@/components/admin/plantillas-de-avisos";
import type { OrderNoticeTemplate } from "@/types";

const leer = vi.fn();
const elegir = vi.fn();
vi.mock("@/lib/actions/pedidos", () => ({
  plantillasDeAvisosAction: (...args: unknown[]) => leer(...args),
  elegirPlantillaDeAvisoAction: (...args: unknown[]) => elegir(...args),
}));
vi.mock("@/lib/toast", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

function evento(
  event: OrderNoticeTemplate["event"],
  extra: Partial<OrderNoticeTemplate> = {},
): OrderNoticeTemplate {
  return {
    event,
    parameters: ["numero", "total"],
    selected: null,
    options: [{ name: "pago_confirmado", language: "es", preview: "Confirmamos el pago de P-0001 por $44.800." }],
    metaRead: true,
    ...extra,
  };
}

beforeEach(() => {
  leer.mockReset();
  elegir.mockReset();
});

afterEach(() => cleanup());

describe("las plantillas de los avisos del pedido (CT19)", () => {
  it("se leen al abrir, se elige una de las validas y una que dejo de servir se marca", async () => {
    leer.mockResolvedValue({
      ok: true,
      plantillas: [
        evento("PAGO_CONFIRMADO"),
        evento("PEDIDO_CANCELADO", {
          parameters: ["numero"],
          options: [],
          selected: {
            name: "cancelado",
            language: "es",
            status: "PAUSED",
            category: "UTILITY",
            usable: false,
            problem: "La plantilla no esta aprobada en Meta (estado PAUSED).",
          },
        }),
      ],
    });
    elegir.mockResolvedValue({ ok: true, plantillas: [evento("PAGO_CONFIRMADO")] });

    render(<PlantillasDeAvisos businessId="b1" puedeEditar />);
    expect(leer).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Configurar" }));
    expect(await screen.findByText(/no esta aprobada en Meta/)).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Plantilla para Pago confirmado"), {
      target: { value: "pago_confirmado|es" },
    });
    await waitFor(() => expect(elegir).toHaveBeenCalledWith("b1", "PAGO_CONFIRMADO", "pago_confirmado", "es"));
  });

  it("sin PUT_CONFIG_TIENDA se ve pero no se cambia", async () => {
    leer.mockResolvedValue({ ok: true, plantillas: [evento("PAGO_CONFIRMADO")] });
    render(<PlantillasDeAvisos businessId="b1" puedeEditar={false} />);
    fireEvent.click(screen.getByRole("button", { name: "Configurar" }));
    const select = (await screen.findByLabelText("Plantilla para Pago confirmado")) as HTMLSelectElement;
    expect(select.disabled).toBe(true);
  });
});
