import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { CommercialCondition } from "@/lib/admin/condiciones-comerciales";

// El Dialog usa showModal, que jsdom no trae.
HTMLDialogElement.prototype.showModal ??= function showModal(this: HTMLDialogElement) {
  this.setAttribute("open", "");
};
HTMLDialogElement.prototype.close ??= function close(this: HTMLDialogElement) {
  this.removeAttribute("open");
};

// Las acciones son de servidor: se prueba lo que la pantalla les manda y como pinta lo que vuelve.
const crear = vi.fn();
const editar = vi.fn();
const cambiarEstado = vi.fn();
const vistaPrevia = vi.fn();
vi.mock("@/lib/actions/condiciones-comerciales", () => ({
  crearCondicionAction: (...a: unknown[]) => crear(...a),
  editarCondicionAction: (...a: unknown[]) => editar(...a),
  cambiarEstadoCondicionAction: (...a: unknown[]) => cambiarEstado(...a),
  vistaPreviaCondicionAction: (...a: unknown[]) => vistaPrevia(...a),
}));
const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh, push: vi.fn() }) }));
vi.mock("@/lib/toast", () => ({ toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }) }));

const { CondicionesComercialesAdmin } = await import("./condiciones-comerciales-admin");

const NEGOCIO = "b0000000-0000-0000-0000-000000000001";
const TIPOS = [
  { id: "t-may", name: "Mayorista" },
  { id: "t-det", name: "Detal" },
];
const MAYORISTAS: CommercialCondition = {
  id: "c1",
  name: "Mayoristas",
  description: null,
  audience: "SEGMENTADA",
  customerTypeIds: ["t-may"],
  includeUntyped: false,
  includeNew: false,
  priceMode: "GENERAL",
  priceModeAvailable: true,
  priceAdjustmentBasisPoints: null,
  initialMinimumCents: 85_000_000,
  repurchaseMinimumCents: 85_000_000,
  tiers: [
    { name: "Bronce", fromCents: 85_000_000, discountBasisPoints: 0, discountLabel: "0 %" },
    { name: "Plata", fromCents: 180_000_000, discountBasisPoints: 250, discountLabel: "2,5 %" },
  ],
  promotionPolicy: "EXCLUIDAS",
  priority: 100,
  active: false,
  startsOn: null,
  endsOn: null,
  version: 3,
  createdAt: "2026-11-23T00:00:00Z",
  updatedAt: "2026-11-23T00:00:00Z",
};

const TODO = { crear: true, editar: true, activar: true };

function pintar(permisos = TODO, condiciones = [MAYORISTAS]) {
  return render(
    <CondicionesComercialesAdmin
      businessId={NEGOCIO}
      condiciones={condiciones}
      tipos={TIPOS}
      error={null}
      permisos={permisos}
    />,
  );
}

beforeEach(() => {
  crear.mockReset();
  editar.mockReset();
  cambiarEstado.mockReset();
  vistaPrevia.mockReset();
  refresh.mockReset();
});
afterEach(cleanup);

describe("Tienda > Condiciones comerciales", () => {
  it("lista la condicion con su audiencia, minimo, tramos y estado, y avisa que no se aplica todavia", () => {
    pintar();
    expect(screen.getByText("Donde se aplican")).toBeTruthy();
    expect(screen.getByText(/Una condicion inactiva no impide comprar/)).toBeTruthy();
    const fila = screen.getByText("Mayoristas").closest("tr")!;
    expect(within(fila).getByText("Mayorista")).toBeTruthy();
    expect(within(fila).getAllByText(/850\.000/).length).toBe(2);
    expect(within(fila).getByText(/Plata 2,5 % desde/)).toBeTruthy();
    expect(within(fila).getByText("Inactiva")).toBeTruthy();
    expect(within(fila).getByText(/v3/)).toBeTruthy();
  });

  it("sin permisos de escritura no ofrece crear, editar ni activar", () => {
    pintar({ crear: false, editar: false, activar: false });
    expect(screen.queryByRole("button", { name: /Crear condicion/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /Editar/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /Activar/ })).toBeNull();
  });

  it("activar manda la version leida", async () => {
    cambiarEstado.mockResolvedValue({ ok: true, valor: { ...MAYORISTAS, active: true, version: 4 } });
    pintar();
    fireEvent.click(screen.getByRole("button", { name: /Activar/ }));
    await waitFor(() => expect(cambiarEstado).toHaveBeenCalledWith(NEGOCIO, "c1", true, 3));
    expect(refresh).toHaveBeenCalled();
  });

  it("crear: valida antes de enviar y nace inactiva", async () => {
    crear.mockResolvedValue({ ok: true, valor: { ...MAYORISTAS, id: "c2", name: "Nueva", version: 1 } });
    pintar();
    fireEvent.click(screen.getByRole("button", { name: /Crear condicion/ }));
    const dialogo = screen.getByRole("dialog");
    fireEvent.click(within(dialogo).getByRole("button", { name: "Guardar" }));
    expect(await within(dialogo).findByText("Escribe un nombre para la condicion.")).toBeTruthy();
    expect(crear).not.toHaveBeenCalled();

    fireEvent.change(within(dialogo).getByLabelText("Nombre"), { target: { value: "Nueva" } });
    fireEvent.click(within(dialogo).getByLabelText("Mayorista"));
    fireEvent.change(within(dialogo).getByLabelText("Minimo de la compra inicial ($)"), {
      target: { value: "850.000" },
    });
    fireEvent.click(within(dialogo).getByRole("button", { name: "Guardar" }));
    await waitFor(() => expect(crear).toHaveBeenCalledTimes(1));
    expect(crear.mock.calls[0][1]).toMatchObject({
      name: "Nueva",
      customerTypeIds: ["t-may"],
      initialMinimumCents: 85_000_000,
      priceMode: "GENERAL",
      active: false,
    });
  });

  it("el precio base solo ofrece el catalogo general y la politica avisa que la decision esta pendiente", () => {
    pintar();
    fireEvent.click(screen.getByRole("button", { name: /Editar/ }));
    const dialogo = screen.getByRole("dialog");
    const modo = within(dialogo).getByLabelText("Precio base") as HTMLSelectElement;
    expect(Array.from(modo.options).map((o) => o.value)).toEqual(["GENERAL"]);
    expect(within(dialogo).queryByText(/pendiente de aprobacion/)).toBeNull();
    expect(within(dialogo).getByLabelText("Como funciona la politica").textContent).toMatch(/no cuentan para el minimo/);
  });

  it("la vista previa la calcula el servidor con el borrador y la condicion que se edita", async () => {
    vistaPrevia.mockResolvedValue({
      ok: true,
      valor: {
        buyer: "ANONIMO",
        buyerType: null,
        conditionId: "c1",
        conditionName: "Mayoristas",
        conditionVersion: 3,
        subtotalCents: 180_000_000,
        eligibleSubtotalCents: 180_000_000,
        minimumCents: 85_000_000,
        missingCents: 0,
        tier: { name: "Plata", fromCents: 180_000_000, discountBasisPoints: 250, discountLabel: "2,5 %" },
        cartDiscountCents: 4_500_000,
        totalCents: 175_500_000,
        orderable: true,
        issues: [],
        currency: "COP",
      },
    });
    pintar();
    fireEvent.click(screen.getByRole("button", { name: /Editar/ }));
    const dialogo = screen.getByRole("dialog");
    fireEvent.change(within(dialogo).getByLabelText("Subtotal elegible ($)"), { target: { value: "1.800.000" } });
    fireEvent.click(within(dialogo).getByRole("button", { name: "Calcular" }));
    await waitFor(() => expect(vistaPrevia).toHaveBeenCalledTimes(1));
    expect(vistaPrevia.mock.calls[0][1]).toMatchObject({ conditionId: "c1", eligibleSubtotalCents: 180_000_000 });
    const resultado = await within(dialogo).findByLabelText("Resultado de la vista previa");
    expect(within(resultado).getByText("Plata (2,5 %)")).toBeTruthy();
    expect(within(resultado).getByText(/1\.755\.000/)).toBeTruthy();
  });

  it("editar manda la version leida y conserva si estaba activa", async () => {
    editar.mockResolvedValue({ ok: true, valor: { ...MAYORISTAS, version: 4 } });
    pintar(TODO, [{ ...MAYORISTAS, active: true }]);
    fireEvent.click(screen.getByRole("button", { name: /Editar/ }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Guardar" }));
    await waitFor(() => expect(editar).toHaveBeenCalledTimes(1));
    expect(editar.mock.calls[0][2]).toMatchObject({ active: true });
    expect(editar.mock.calls[0][3]).toBe(3);
  });
});
