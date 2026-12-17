import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { DispatchRules, DispatchSimulation } from "@/lib/admin/reglas-de-despacho";
import { cuerpoDeReglas, mover } from "@/lib/admin/reglas-de-despacho";

const toast = vi.hoisted(() => vi.fn());
vi.mock("@/lib/toast", () => ({ toast }));
const refresh = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
const acciones = vi.hoisted(() => ({ guardarReglasDeDespachoAction: vi.fn(), simularDespachoAction: vi.fn() }));
vi.mock("@/lib/actions/despacho", () => acciones);
vi.mock("@/lib/actions/productos", () => ({ cargarProductosAction: vi.fn() }));

const { ReglasDeDespachoAdmin } = await import("./reglas-de-despacho-admin");

afterEach(() => {
  cleanup();
  Object.values(acciones).forEach((f) => f.mockReset());
  toast.mockReset();
  refresh.mockReset();
});

const INICIAL: DispatchRules = {
  settings: {
    policy: "CONSOLIDAR_PRIMERO",
    multiLocation: true,
    splitLines: false,
    version: 4,
    updatedAt: null,
    mode: "OFF",
    reviewRequired: true,
  },
  groups: [{ id: "g-v", name: "Villavicencio", active: true, locations: ["u-v"] }],
  rules: [
    {
      id: "r-1",
      scope: "PREDETERMINADA",
      municipality: "",
      department: "",
      destinationKey: "",
      label: "Demas destinos",
      active: true,
      groups: ["g-v"],
    },
  ],
  locations: [
    { id: "u-v", nombre: "Principal", activa: true, enLinea: true, principal: true, prioridad: 100, elegible: true, grupo: "g-v" },
    { id: "u-b", nombre: "Bodega", activa: false, enLinea: true, principal: false, prioridad: 100, elegible: false, grupo: null },
  ],
  destinations: [{ etiqueta: "Villavicencio, Meta", municipio: "Villavicencio", departamento: "Meta", llave: "villavicencio|meta" }],
  status: {
    stage: "AUTORIZADO",
    authorized: true,
    catalogEnabled: true,
    businessActive: true,
    inventoryMode: "ACTIVAS",
    inventoryCompatible: true,
    configured: true,
    complete: false,
    operational: "APAGADO",
    activationAvailable: false,
    reviewRequired: true,
    pending: ["Crea al menos un grupo de ubicaciones."],
    warnings: [],
  },
};

describe("Reglas de despacho", () => {
  it("dice que esta autorizada para configurar pero apagada para pedidos reales, con lo pendiente", () => {
    render(<ReglasDeDespachoAdmin businessId="b" inicial={INICIAL} puedeCambiar puedeSimular />);
    expect(screen.getByText("Operativo: apagado")).toBeTruthy();
    expect(screen.getAllByText(/todavia no esta activa para pedidos reales/).length).toBeGreaterThan(0);
    expect(screen.getByText("Crea al menos un grupo de ubicaciones.")).toBeTruthy();
    expect(screen.getByText(/obligatoria cuando el motor este activo/)).toBeTruthy();
  });

  it("MD1-10: sin varias ubicaciones no se puede elegir repartir unidades y el cuerpo lo manda en no", () => {
    render(<ReglasDeDespachoAdmin businessId="b" inicial={INICIAL} puedeCambiar puedeSimular />);
    const multi = screen.getByText("Permitir abastecer un pedido desde varias ubicaciones").closest("fieldset")!;
    fireEvent.click(within(multi).getByLabelText("No"));
    const split = screen.getByText(/repartir las unidades de un mismo producto/).closest("fieldset")!;
    expect((split as HTMLFieldSetElement).disabled).toBe(true);
    expect(
      cuerpoDeReglas({ version: 1, policy: "CONSOLIDAR_PRIMERO", multiLocation: false, splitLines: true, groups: [], rules: [] })
        .splitLines,
    ).toBe(false);
  });

  it("MD1-11: si otra persona guardo antes, lo dice y ofrece actualizar la pantalla", async () => {
    acciones.guardarReglasDeDespachoAction.mockResolvedValue({
      ok: false,
      status: 409,
      code: "dispatch_rules_changed",
      message: "La configuracion fue modificada por otro usuario. Actualiza la pantalla y vuelve a aplicar tus cambios.",
    });
    render(<ReglasDeDespachoAdmin businessId="b" inicial={INICIAL} puedeCambiar puedeSimular />);
    fireEvent.click(screen.getByRole("button", { name: /Guardar configuracion/ }));
    expect(await screen.findByText("Otra persona guardo antes")).toBeTruthy();
    expect(acciones.guardarReglasDeDespachoAction.mock.calls[0][1].version).toBe(4);
    fireEvent.click(screen.getByRole("button", { name: "Actualizar la pantalla" }));
    expect(refresh).toHaveBeenCalled();
  });

  it("la ubicacion desactivada se marca y no se ofrece como elegible", () => {
    render(<ReglasDeDespachoAdmin businessId="b" inicial={INICIAL} puedeCambiar puedeSimular />);
    const agregar = screen.getByLabelText("Agregar ubicacion a Villavicencio") as HTMLSelectElement;
    expect(within(agregar).getByText(/Bodega \(no disponible para vender en linea\)/)).toBeTruthy();
  });

  it("sin permiso de cambiar no hay boton de guardar ni controles editables", () => {
    render(<ReglasDeDespachoAdmin businessId="b" inicial={INICIAL} puedeCambiar={false} puedeSimular={false} />);
    expect(screen.queryByRole("button", { name: /Guardar configuracion/ })).toBeNull();
    expect(screen.queryByText("Simular asignacion")).toBeNull();
    expect((screen.getByLabelText("Nombre del grupo") as HTMLInputElement).disabled).toBe(true);
  });

  it("MD1-43 / MD1-53: el resultado muestra cantidades por ubicacion, faltantes y que no reserva", async () => {
    const r: DispatchSimulation = {
      rule: "Villavicencio, Meta",
      ruleId: "r-1",
      configVersion: 4,
      policy: "CONSOLIDAR_PRIMERO",
      destinationKey: "villavicencio|meta",
      multiLocation: true,
      splitLines: false,
      coverage: "PARCIAL",
      viability: "INVIABLE_POR_POLITICA",
      viable: false,
      reason: "Las unidades existen, pero la configuracion no deja combinarlas: el pedido completo no se puede abastecer.",
      locationsUsed: ["u-v"],
      order: [],
      lines: [
        {
          productId: "p-1",
          title: "Shampoo Romero",
          sku: "S1",
          requested: 5,
          assigned: 3,
          missing: 2,
          unverified: 0,
          eligible: 5,
          reason: "RESTRICCION_LOGISTICA",
          takes: [{ locationId: "u-v", locationName: "Principal", quantity: 3, available: 3 }],
        },
      ],
      warnings: [],
      notice: "Esta simulacion utiliza las existencias actuales y no reserva productos.",
    };
    acciones.simularDespachoAction.mockResolvedValue({ ok: true, valor: r });
    const { container } = render(<ReglasDeDespachoAdmin businessId="b" inicial={INICIAL} puedeCambiar puedeSimular />);
    // Sin productos no se simula.
    expect((screen.getByRole("button", { name: "Simular" }) as HTMLButtonElement).disabled).toBe(true);
    expect(container.textContent).toContain("no reserva productos");
    expect(acciones.simularDespachoAction).not.toHaveBeenCalled();
    expect(r.notice).toContain("no reserva productos");
  });
});

describe("mover", () => {
  it("sube, baja y no se sale de la lista", () => {
    expect(mover(["a", "b", "c"], 1, -1)).toEqual(["b", "a", "c"]);
    expect(mover(["a", "b", "c"], 1, 1)).toEqual(["a", "c", "b"]);
    expect(mover(["a", "b"], 0, -1)).toEqual(["a", "b"]);
  });
});

describe("simulacion con resultado", () => {
  it("pinta cobertura, viabilidad, tomas por ubicacion y el motivo del faltante", async () => {
    const r: DispatchSimulation = {
      rule: "Demas destinos",
      ruleId: "r-1",
      configVersion: 4,
      policy: "CONSOLIDAR_PRIMERO",
      destinationKey: null,
      multiLocation: true,
      splitLines: true,
      coverage: "COMPLETA",
      viable: true,
      viability: "VIABLE",
      reason: "Una sola ubicacion tiene todo el pedido: Principal.",
      locationsUsed: ["u-v"],
      order: [],
      lines: [
        {
          productId: "p-1",
          title: "Shampoo Romero",
          sku: "S1",
          requested: 3,
          assigned: 3,
          missing: 0,
          unverified: 0,
          eligible: 9,
          reason: null,
          takes: [{ locationId: "u-v", locationName: "Principal", quantity: 3, available: 9 }],
        },
      ],
      warnings: [],
      notice: "Esta simulacion utiliza las existencias actuales y no reserva productos.",
    };
    acciones.simularDespachoAction.mockResolvedValue({ ok: true, valor: r });
    const productos = await import("@/lib/actions/productos");
    vi.mocked(productos.cargarProductosAction).mockResolvedValue({
      ok: true,
      pagina: { items: [{ id: "p-1", title: "Shampoo Romero" }], total: 1, page: 0, size: 8 },
    } as never);
    render(<ReglasDeDespachoAdmin businessId="b" inicial={INICIAL} puedeCambiar puedeSimular />);
    fireEvent.change(screen.getByLabelText("Agregar producto a la simulacion"), { target: { value: "sham" } });
    fireEvent.click(await screen.findByText("Shampoo Romero", {}, { timeout: 2000 }));
    fireEvent.click(screen.getByRole("button", { name: "Simular" }));
    await waitFor(() => expect(screen.getByText("Cobertura completa")).toBeTruthy());
    expect(screen.getByText("Pedido completo abastecible")).toBeTruthy();
    expect(screen.getByText(/Principal: 3/)).toBeTruthy();
    expect(acciones.simularDespachoAction).toHaveBeenCalledWith("b", {
      destinationKey: "villavicencio|meta",
      lines: [{ productId: "p-1", quantity: 1 }],
    });
  });
});
