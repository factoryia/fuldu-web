import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { PanelCatalogItem, PanelQuote } from "@/lib/admin/pedido-del-panel";
import type { Customer, Order } from "@/types";

// El Dialog usa showModal, que jsdom no trae.
HTMLDialogElement.prototype.showModal ??= function showModal(this: HTMLDialogElement) {
  this.setAttribute("open", "");
};
HTMLDialogElement.prototype.close ??= function close(this: HTMLDialogElement) {
  this.removeAttribute("open");
};

// Las acciones son de servidor: se prueba lo que la pantalla les manda y como pinta lo que vuelve.
const buscarClientes = vi.fn();
const catalogo = vi.fn();
const cotizar = vi.fn();
const crear = vi.fn();
vi.mock("@/lib/actions/pedidos", () => ({
  buscarClientesParaVincularAction: (...a: unknown[]) => buscarClientes(...a),
  catalogoParaPedidoAction: (...a: unknown[]) => catalogo(...a),
  cotizarPedidoDelPanelAction: (...a: unknown[]) => cotizar(...a),
  crearPedidoDelPanelAction: (...a: unknown[]) => crear(...a),
}));

const { CrearPedidoDialog } = await import("./crear-pedido-dialog");

const NEGOCIO = "b0000000-0000-0000-0000-000000000001";

const DISTRIBUIDORA: Customer = {
  id: "c-1",
  name: "Distribuidora Andina",
  phone: "573001112233",
  email: null,
  document: null,
  address: null,
  city: null,
  type: { id: "t-may", name: "Mayorista" },
  source: "MANUAL",
  createdAt: "2026-11-01T00:00:00Z",
  updatedAt: "2026-11-01T00:00:00Z",
  orders: null,
  conversationId: null,
  agent: null,
} as unknown as Customer;

const KIT: PanelCatalogItem = {
  id: "p-kit",
  title: "Kit de regalo",
  sku: "KIT",
  priceCents: 5_000_000,
  listPriceCents: 5_000_000,
  stock: null,
  orderable: true,
  variantGroup: null,
  attributes: [],
};
const AGOTADO: PanelCatalogItem = { ...KIT, id: "p-x", title: "Crema agotada", sku: "X", stock: 0, orderable: false };

function cotizacion(extra: Partial<PanelQuote> = {}): PanelQuote {
  return {
    customerId: "c-1",
    customerName: "Distribuidora Andina",
    customerType: "Mayorista",
    segment: "TIPO",
    benefits: "ACTIVOS",
    lines: [
      {
        productId: "p-kit",
        title: "Kit de regalo",
        quantity: 36,
        listUnitPriceCents: 5_000_000,
        unitPriceCents: 5_000_000,
        lineDiscountCents: 0,
        lineCents: 180_000_000,
        priceSource: "LISTA",
        promotionName: null,
        countsForCondition: true,
        issue: null,
      },
    ],
    subtotalCents: 180_000_000,
    eligibleSubtotalCents: 180_000_000,
    condition: { id: "cc-1", name: "Mayoristas", version: 1, promotionPolicy: "EXCLUIDAS" },
    tier: { name: "Plata", discountBasisPoints: 250, discountLabel: "2,5 %" },
    minimumCents: 85_000_000,
    missingCents: 0,
    cartDiscountCents: 4_500_000,
    shippingCents: null,
    totalCents: 175_500_000,
    currency: "COP",
    orderable: true,
    issues: [],
    quoteToken: "tok.firma",
    quotedAt: "2026-11-23T15:00:00Z",
    expiresAt: "2026-11-23T15:15:00Z",
    ...extra,
  };
}

function pedido(): Order {
  return {
    id: "o-1",
    number: 12,
    numeroLegible: "P-0012",
    status: "PENDING",
    paymentMethod: "WHATSAPP",
    origin: "PANEL",
    customer: { name: "Distribuidora Andina", phone: "573001112233", email: null, address: null, notes: null },
    commercialCustomer: { id: "c-1", link: "PANEL", name: "Distribuidora Andina" },
    items: [],
    subtotalCents: 180_000_000,
    totalCents: 175_500_000,
    currency: "COP",
    shippingDestination: null,
    shippingCents: null,
    createdAt: "2026-11-23T15:01:00Z",
  } as unknown as Order;
}

const onCreado = vi.fn();
const onCerrar = vi.fn();

function abrir() {
  render(<CrearPedidoDialog businessId={NEGOCIO} onCerrar={onCerrar} onCreado={onCreado} />);
  return screen.getByRole("dialog");
}

/** Elige la distribuidora y agrega el kit, como lo haria alguien del equipo. */
async function armar(dialogo: HTMLElement) {
  fireEvent.change(within(dialogo).getByLabelText("Buscar cliente"), { target: { value: "dist" } });
  fireEvent.click(await within(dialogo).findByRole("button", { name: "Elegir" }));
  fireEvent.change(within(dialogo).getByLabelText("Buscar productos"), { target: { value: "kit" } });
  fireEvent.click(await within(dialogo).findByRole("button", { name: "Agregar Kit de regalo" }));
  fireEvent.change(within(dialogo).getByLabelText("Cantidad de Kit de regalo"), { target: { value: "36" } });
}

beforeEach(() => {
  for (const f of [buscarClientes, catalogo, cotizar, crear, onCreado, onCerrar]) f.mockReset();
  buscarClientes.mockResolvedValue({ ok: true, clientes: [DISTRIBUIDORA] });
  catalogo.mockResolvedValue({ ok: true, pagina: { items: [KIT, AGOTADO], total: 2, page: 0, size: 12 } });
  cotizar.mockResolvedValue({ ok: true, cotizacion: cotizacion() });
});
afterEach(cleanup);

describe("Crear pedido desde el panel", () => {
  it("sin cliente ni productos no cotiza, y lo dice", async () => {
    const dialogo = abrir();
    fireEvent.click(within(dialogo).getByRole("button", { name: "Cotizar" }));
    expect(await within(dialogo).findByText("Elige el cliente del pedido.")).toBeTruthy();
    expect(cotizar).not.toHaveBeenCalled();
    expect((within(dialogo).getByRole("button", { name: "Revisar y confirmar" }) as HTMLButtonElement).disabled).toBe(
      true,
    );
  });

  it("elige el cliente por su id, agrega y quita productos; un agotado no se puede agregar", async () => {
    const dialogo = abrir();
    await armar(dialogo);
    expect(within(dialogo).getByText(/Tipo: Mayorista/)).toBeTruthy();
    expect((within(dialogo).getByRole("button", { name: "Agregar Crema agotada" }) as HTMLButtonElement).disabled).toBe(
      true,
    );
    fireEvent.click(within(dialogo).getByRole("button", { name: "Quitar una unidad de Kit de regalo" }));
    expect((within(dialogo).getByLabelText("Cantidad de Kit de regalo") as HTMLInputElement).value).toBe("35");
    fireEvent.click(within(dialogo).getByRole("button", { name: "Quitar Kit de regalo" }));
    expect(within(dialogo).queryByLabelText("Cantidad de Kit de regalo")).toBeNull();
  });

  it("la cotizacion la hace el servidor con ids y cantidades; muestra condicion, tramo, descuento y total", async () => {
    const dialogo = abrir();
    await armar(dialogo);
    fireEvent.click(within(dialogo).getByRole("button", { name: "Cotizar" }));
    await waitFor(() => expect(cotizar).toHaveBeenCalledWith(NEGOCIO, "c-1", [{ productId: "p-kit", quantity: 36 }]));
    const totales = await within(dialogo).findByLabelText("Totales cotizados");
    expect(within(totales).getByText(/Descuento Plata \(2,5 %\)/)).toBeTruthy();
    expect(within(totales).getByText(/1\.755\.000/)).toBeTruthy();
    expect(within(dialogo).getByText(/Condicion "Mayoristas" \(v1\), tramo Plata/)).toBeTruthy();
  });

  it("por debajo del minimo: dice cuanto falta y no deja confirmar", async () => {
    cotizar.mockResolvedValue({
      ok: true,
      cotizacion: cotizacion({
        orderable: false,
        quoteToken: null,
        missingCents: 100,
        tier: null,
        cartDiscountCents: 0,
        totalCents: 84_999_900,
        issues: [{ code: "MINIMO_NO_ALCANZADO", message: "El pedido no alcanza el minimo de compra de $850.000: faltan $1.", missingCents: 100 }],
      }),
    });
    const dialogo = abrir();
    await armar(dialogo);
    fireEvent.click(within(dialogo).getByRole("button", { name: "Cotizar" }));
    expect(await within(dialogo).findByText(/faltan \$1/)).toBeTruthy();
    expect((within(dialogo).getByRole("button", { name: "Revisar y confirmar" }) as HTMLButtonElement).disabled).toBe(
      true,
    );
  });

  it("sin condicion para el cliente lo dice claro: precio general", async () => {
    cotizar.mockResolvedValue({
      ok: true,
      cotizacion: cotizacion({ condition: null, tier: null, cartDiscountCents: 0, totalCents: 180_000_000 }),
    });
    const dialogo = abrir();
    await armar(dialogo);
    fireEvent.click(within(dialogo).getByRole("button", { name: "Cotizar" }));
    expect(await within(dialogo).findByText(/Sin condicion comercial activa para este cliente: precio general/)).toBeTruthy();
  });

  it("un mayorista cuya condicion esta inactiva compra a precio general: se puede confirmar", async () => {
    cotizar.mockResolvedValue({
      ok: true,
      cotizacion: cotizacion({
        condition: null,
        tier: null,
        minimumCents: 0,
        cartDiscountCents: 0,
        subtotalCents: 50_000_000,
        eligibleSubtotalCents: 50_000_000,
        totalCents: 50_000_000,
      }),
    });
    const dialogo = abrir();
    await armar(dialogo);
    fireEvent.click(within(dialogo).getByRole("button", { name: "Cotizar" }));
    expect(await within(dialogo).findByText(/Sin condicion comercial activa/)).toBeTruthy();
    expect(within(dialogo).queryByText(/No se puede crear asi/)).toBeNull();
    expect(within(dialogo).queryByText(/Compra minima/)).toBeNull();
    expect((within(dialogo).getByRole("button", { name: "Revisar y confirmar" }) as HTMLButtonElement).disabled).toBe(
      false,
    );
  });

  it("beneficios suspendidos: la condicion aplica sin descuento por tramo, con su minimo", async () => {
    cotizar.mockResolvedValue({
      ok: true,
      cotizacion: cotizacion({ benefits: "SUSPENDIDOS", tier: null, cartDiscountCents: 0, totalCents: 180_000_000 }),
    });
    const dialogo = abrir();
    await armar(dialogo);
    fireEvent.click(within(dialogo).getByRole("button", { name: "Cotizar" }));
    expect(await within(dialogo).findByText(/beneficios suspendidos: mantiene su minimo y sus promociones, sin descuento por tramo/)).toBeTruthy();
    const totales = within(dialogo).getByLabelText("Totales cotizados");
    expect(within(totales).queryByText(/Descuento/)).toBeNull();
    expect(within(totales).getByText(/850\.000/)).toBeTruthy();
  });

  it("cambiar una cantidad descarta la cotizacion: hay que volver a cotizar", async () => {
    const dialogo = abrir();
    await armar(dialogo);
    fireEvent.click(within(dialogo).getByRole("button", { name: "Cotizar" }));
    await within(dialogo).findByLabelText("Totales cotizados");
    fireEvent.change(within(dialogo).getByLabelText("Cantidad de Kit de regalo"), { target: { value: "37" } });
    expect(within(dialogo).queryByLabelText("Totales cotizados")).toBeNull();
    expect((within(dialogo).getByRole("button", { name: "Revisar y confirmar" }) as HTMLButtonElement).disabled).toBe(
      true,
    );
  });

  it("confirmar explicitamente crea el pedido PENDING, con la llave y sin doble envio", async () => {
    let terminar: (v: unknown) => void = () => {};
    crear.mockReturnValue(new Promise((r) => (terminar = r)));
    const dialogo = abrir();
    await armar(dialogo);
    fireEvent.click(within(dialogo).getByRole("button", { name: "Cotizar" }));
    await within(dialogo).findByLabelText("Totales cotizados");
    fireEvent.click(within(dialogo).getByRole("button", { name: "Revisar y confirmar" }));
    expect(within(dialogo).getByText(/Queda pendiente de pago/)).toBeTruthy();
    const boton = within(dialogo).getByRole("button", { name: /Crear pedido/ });
    fireEvent.click(boton);
    fireEvent.click(boton);
    expect(crear).toHaveBeenCalledTimes(1);
    const enviado = crear.mock.calls[0][1];
    expect(enviado).toMatchObject({ customerId: "c-1", items: [{ productId: "p-kit", quantity: 36 }], quoteToken: "tok.firma" });
    expect(enviado.idempotencyKey).toMatch(/^[A-Za-z0-9_-]{16,64}$/);
    expect(enviado).not.toHaveProperty("totalCents");
    expect(enviado).not.toHaveProperty("origin");
    terminar({ ok: true, pedido: pedido() });
    expect(await within(dialogo).findByText("Pedido P-0012 creado")).toBeTruthy();
    expect(within(dialogo).getByText(/pendiente de pago/)).toBeTruthy();
    expect(onCreado).toHaveBeenCalledWith(expect.objectContaining({ id: "o-1", origin: "PANEL" }), false);
    fireEvent.click(within(dialogo).getByRole("button", { name: "Ver el pedido" }));
    expect(onCreado).toHaveBeenLastCalledWith(expect.objectContaining({ id: "o-1" }), true);
  });

  it("si el total cambio: muestra la cotizacion de ahora y pide confirmar de nuevo", async () => {
    crear.mockResolvedValue({
      ok: false,
      codigo: "TOTAL_CAMBIO",
      message: "Cambio un precio desde que cotizaste.",
      cotizacion: cotizacion({ totalCents: 179_400_000, cartDiscountCents: 4_600_000 }),
    });
    const dialogo = abrir();
    await armar(dialogo);
    fireEvent.click(within(dialogo).getByRole("button", { name: "Cotizar" }));
    await within(dialogo).findByLabelText("Totales cotizados");
    fireEvent.click(within(dialogo).getByRole("button", { name: "Revisar y confirmar" }));
    fireEvent.click(within(dialogo).getByRole("button", { name: /Crear pedido/ }));
    expect(await within(dialogo).findByText(/Cambio un precio desde que cotizaste/)).toBeTruthy();
    expect(within(within(dialogo).getByLabelText("Totales cotizados")).getByText(/1\.794\.000/)).toBeTruthy();
    expect(within(dialogo).getByRole("button", { name: "Revisar y confirmar" })).toBeTruthy();
    expect(onCreado).not.toHaveBeenCalled();
  });

  it("un corte de red: reintenta con la MISMA llave para no crear dos pedidos", async () => {
    crear
      .mockResolvedValueOnce({ ok: false, codigo: "incierto", message: "No hubo respuesta. Reintenta: no se creara dos veces." })
      .mockResolvedValueOnce({ ok: true, pedido: pedido() });
    const dialogo = abrir();
    await armar(dialogo);
    fireEvent.click(within(dialogo).getByRole("button", { name: "Cotizar" }));
    await within(dialogo).findByLabelText("Totales cotizados");
    fireEvent.click(within(dialogo).getByRole("button", { name: "Revisar y confirmar" }));
    fireEvent.click(within(dialogo).getByRole("button", { name: /Crear pedido/ }));
    expect(await within(dialogo).findByText(/No hubo respuesta/)).toBeTruthy();
    fireEvent.click(within(dialogo).getByRole("button", { name: /Crear pedido/ }));
    await within(dialogo).findByText("Pedido P-0012 creado");
    expect(crear.mock.calls[0][1].idempotencyKey).toBe(crear.mock.calls[1][1].idempotencyKey);
  });
});
