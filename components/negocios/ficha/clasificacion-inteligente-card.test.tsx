import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { CustomerTypeClassificationStatus } from "@/types";

const toast = vi.hoisted(() => vi.fn());
vi.mock("@/lib/toast", () => ({ toast }));
const acciones = vi.hoisted(() => ({
  cambiarClasificacionInteligenteAction: vi.fn(),
  setModulesAction: vi.fn(),
}));
vi.mock("@/lib/actions/plataforma", () => acciones);

const { ClasificacionInteligenteCard } = await import("./clasificacion-inteligente-card");
const { ModulosTab } = await import("./modulos-tab");

afterEach(() => {
  cleanup();
  Object.values(acciones).forEach((f) => f.mockReset());
  toast.mockReset();
});

const NEGOCIO = "b-1";
const APAGADA: CustomerTypeClassificationStatus = {
  enabled: false,
  effective: false,
  catalogEnabled: true,
  businessActive: true,
  suggestTypes: 2,
  pendingSuggestions: 3,
};

function interruptor() {
  return screen.getByRole("switch", { name: "Habilitar clasificacion inteligente" }) as HTMLButtonElement;
}

describe("Superadmin: clasificacion inteligente de clientes", () => {
  it("muestra el estado, que explica que hace, el consumo y que no cambia tipos solo", () => {
    render(<ClasificacionInteligenteCard businessId={NEGOCIO} inicial={APAGADA} />);

    expect(interruptor().getAttribute("aria-checked")).toBe("false");
    expect(screen.getByText("Desactivada")).toBeTruthy();
    expect(screen.getByText(/Las sugerencias requieren aprobacion administrativa/)).toBeTruthy();
    expect(screen.getByText(/consumo adicional de IA/)).toBeTruthy();
    expect(screen.getByText(/No modifica automaticamente el tipo de ningun cliente/)).toBeTruthy();
    expect(screen.getByText(/modo Sugerencia con un criterio/)).toBeTruthy();
  });

  it("al activarla espera al backend, bloquea el interruptor mientras tanto y pinta lo que respondio", async () => {
    let responder: (v: unknown) => void = () => {};
    acciones.cambiarClasificacionInteligenteAction.mockReturnValue(new Promise((r) => (responder = r)));
    render(<ClasificacionInteligenteCard businessId={NEGOCIO} inicial={APAGADA} />);

    fireEvent.click(interruptor());
    await waitFor(() => expect(interruptor().disabled).toBe(true));
    expect(interruptor().getAttribute("aria-checked")).toBe("false");
    fireEvent.click(interruptor());
    expect(acciones.cambiarClasificacionInteligenteAction).toHaveBeenCalledTimes(1);

    responder({ ok: true, estado: { ...APAGADA, enabled: true, effective: true } });
    await waitFor(() => expect(interruptor().getAttribute("aria-checked")).toBe("true"));
    expect(acciones.cambiarClasificacionInteligenteAction).toHaveBeenCalledWith(NEGOCIO, true);
    expect(screen.getByText("Activada")).toBeTruthy();
    expect(toast).toHaveBeenCalledWith("Clasificacion inteligente activada para este negocio.", "success");
  });

  it("si el backend falla, dice por que y el interruptor se queda como estaba", async () => {
    acciones.cambiarClasificacionInteligenteAction.mockResolvedValue({ ok: false, error: "Acceso denegado" });
    render(<ClasificacionInteligenteCard businessId={NEGOCIO} inicial={APAGADA} />);

    fireEvent.click(interruptor());

    expect(await screen.findByText("Acceso denegado")).toBeTruthy();
    expect(interruptor().getAttribute("aria-checked")).toBe("false");
    expect(toast).not.toHaveBeenCalled();
  });

  it("sin Productos (Tienda) no se puede activar y dice por que", () => {
    render(<ClasificacionInteligenteCard businessId={NEGOCIO} inicial={{ ...APAGADA, catalogEnabled: false }} />);
    expect(interruptor().disabled).toBe(true);
    expect(screen.getByText("Requiere el modulo Productos (Tienda)")).toBeTruthy();
  });

  it("activada pero sin efecto (sin Tienda) se puede apagar y lo explica", async () => {
    acciones.cambiarClasificacionInteligenteAction.mockResolvedValue({
      ok: true,
      estado: { ...APAGADA, catalogEnabled: false },
    });
    render(
      <ClasificacionInteligenteCard
        businessId={NEGOCIO}
        inicial={{ ...APAGADA, enabled: true, effective: false, catalogEnabled: false }}
      />,
    );
    expect(screen.getByText("Activada, sin efecto")).toBeTruthy();
    expect(interruptor().disabled).toBe(false);
    fireEvent.click(interruptor());
    await waitFor(() => expect(acciones.cambiarClasificacionInteligenteAction).toHaveBeenCalledWith(NEGOCIO, false));
  });

  it("si no se pudo leer el estado, lo dice y no ofrece el interruptor", () => {
    render(<ClasificacionInteligenteCard businessId={NEGOCIO} inicial="No se pudo leer el estado." />);
    expect(screen.getByText("No se pudo leer el estado.")).toBeTruthy();
    expect(screen.queryByRole("switch")).toBeNull();
  });
});

describe("Superadmin: pestana Modulos", () => {
  it("la lista no ofrece la clasificacion (va en su tarjeta) y guardarla no cuenta como cambio", () => {
    render(
      <ModulosTab businessId={NEGOCIO} actuales={["CATALOG", "AI_CUSTOMER_TYPES"]} clasificacion={APAGADA} />,
    );
    expect(screen.queryByRole("checkbox", { name: /Clasificacion inteligente/ })).toBeNull();
    expect(screen.getByRole("switch", { name: "Habilitar clasificacion inteligente" })).toBeTruthy();
    const guardar = screen.getByRole("button", { name: /Guardar cambios/ }) as HTMLButtonElement;
    expect(guardar.disabled).toBe(true);
  });
});
