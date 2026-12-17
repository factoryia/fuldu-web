import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { DispatchStatus } from "@/lib/admin/reglas-de-despacho";

const toast = vi.hoisted(() => vi.fn());
vi.mock("@/lib/toast", () => ({ toast }));
const acciones = vi.hoisted(() => ({ cambiarDespachoPorDestinoAction: vi.fn() }));
vi.mock("@/lib/actions/plataforma", () => acciones);

const { DespachoPorDestinoCard } = await import("./despacho-por-destino-card");

afterEach(() => {
  cleanup();
  acciones.cambiarDespachoPorDestinoAction.mockReset();
  toast.mockReset();
});

const NO_AUTORIZADO: DispatchStatus = {
  stage: "NO_AUTORIZADO",
  authorized: false,
  catalogEnabled: true,
  businessActive: true,
  inventoryMode: "ACTIVAS",
  inventoryCompatible: true,
  configured: false,
  complete: false,
  operational: "APAGADO",
  activationAvailable: false,
  reviewRequired: true,
  pending: ["La plataforma no ha autorizado la asignacion y despacho por destino."],
  warnings: [],
};

function interruptor() {
  return screen.getByRole("switch", { name: "Autorizar asignacion y despacho por destino" }) as HTMLButtonElement;
}

describe("Superadmin: asignacion y despacho por destino (MD1-01 a MD1-04)", () => {
  it("separa autorizar de activar: el estado operativo es apagado aunque este autorizada", () => {
    render(<DespachoPorDestinoCard businessId="b-1" inicial={{ ...NO_AUTORIZADO, authorized: true, stage: "AUTORIZADO" }} />);
    expect(screen.getByText("Autorizada para configurar")).toBeTruthy();
    expect(screen.getByText(/Apagado: las ventas usan el descuento de siempre/)).toBeTruthy();
    expect(screen.getByText(/Autorizar no activa el comportamiento real/)).toBeTruthy();
  });

  it("autorizar espera al backend y pinta lo que respondio", async () => {
    acciones.cambiarDespachoPorDestinoAction.mockResolvedValue({
      ok: true,
      estado: { ...NO_AUTORIZADO, authorized: true, stage: "AUTORIZADO", pending: [] },
    });
    render(<DespachoPorDestinoCard businessId="b-1" inicial={NO_AUTORIZADO} />);
    expect(interruptor().getAttribute("aria-checked")).toBe("false");
    fireEvent.click(interruptor());
    await waitFor(() => expect(interruptor().getAttribute("aria-checked")).toBe("true"));
    expect(acciones.cambiarDespachoPorDestinoAction).toHaveBeenCalledWith("b-1", true);
    expect(toast).toHaveBeenCalledWith(
      "Autorizada para configuracion y simulacion. Las ventas siguen como siempre.",
      "success",
    );
  });

  it("revocar avisa que las reglas se conservan; un fallo deja el interruptor como estaba", async () => {
    acciones.cambiarDespachoPorDestinoAction.mockResolvedValueOnce({ ok: false, error: "Acceso denegado" });
    render(<DespachoPorDestinoCard businessId="b-1" inicial={{ ...NO_AUTORIZADO, authorized: true }} />);
    fireEvent.click(interruptor());
    expect(await screen.findByText("Acceso denegado")).toBeTruthy();
    expect(interruptor().getAttribute("aria-checked")).toBe("true");
    expect(screen.getByText(/grupos y reglas se conservan/)).toBeTruthy();
  });

  it("sin Tienda no se puede autorizar; con Lucia avisa que no se podra simular (MD1-50)", () => {
    render(<DespachoPorDestinoCard businessId="b-1" inicial={{ ...NO_AUTORIZADO, catalogEnabled: false }} />);
    expect(interruptor().disabled).toBe(true);
    cleanup();
    render(
      <DespachoPorDestinoCard
        businessId="b-1"
        inicial={{ ...NO_AUTORIZADO, inventoryMode: "CON_LUCIA", inventoryCompatible: false }}
      />,
    );
    expect(screen.getByText("Inventario no compatible")).toBeTruthy();
  });
});
