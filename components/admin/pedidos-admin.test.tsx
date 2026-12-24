import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Order, OrderPayment, PaymentProof } from "@/types";

// La accion es de servidor: se prueba lo que la pantalla le manda y como
// pinta lo que vuelve, no el viaje al backend.
const cambiarEstado = vi.fn();
const fijarEnvio = vi.fn();
const regularizar = vi.fn();
const vincular = vi.fn();
const buscarClientes = vi.fn();
const pagoDelPedido = vi.fn();
const confirmarPago = vi.fn();
const rechazarComprobante = vi.fn();
const enlaceDelComprobante = vi.fn();
const pedidoDelBackend = vi.fn();
const reintentarAviso = vi.fn();
vi.mock("@/lib/actions/pedidos", () => ({
  cambiarEstadoPedidoAction: (...args: unknown[]) => cambiarEstado(...args),
  fijarEnvioPedidoAction: (...args: unknown[]) => fijarEnvio(...args),
  regularizarFaltanteAction: (...args: unknown[]) => regularizar(...args),
  vincularClientePedidoAction: (...args: unknown[]) => vincular(...args),
  buscarClientesParaVincularAction: (...args: unknown[]) => buscarClientes(...args),
  pagoDelPedidoAction: (...args: unknown[]) => pagoDelPedido(...args),
  confirmarPagoAction: (...args: unknown[]) => confirmarPago(...args),
  rechazarComprobanteAction: (...args: unknown[]) => rechazarComprobante(...args),
  enlaceDelComprobanteAction: (...args: unknown[]) => enlaceDelComprobante(...args),
  pedidoAction: (...args: unknown[]) => pedidoDelBackend(...args),
  reintentarAvisoAction: (...args: unknown[]) => reintentarAviso(...args),
}));

const toastOk = vi.fn();
const toastError = vi.fn();
// Lucia no esta conectada en estas pruebas: la seccion no se muestra.
vi.mock("@/lib/actions/siigo", () => ({
  pedidoEnSiigoAction: vi.fn(async () => ({ ok: false, message: "sin Siigo" })),
  reenviarASiigoAction: vi.fn(),
  resolverEnSiigoAction: vi.fn(),
}));
vi.mock("@/lib/actions/lucia", () => ({
  pedidoEnLuciaAction: vi.fn(async () => ({ ok: true, valor: { connected: false, status: null } })),
  reenviarALuciaAction: vi.fn(),
}));

// El motor de despacho no opera en estas pruebas: la seccion de asignacion no se muestra (V318).
vi.mock("@/lib/actions/despacho-del-pedido", () => ({
  despachoDelPedidoAction: vi.fn(async () => ({
    ok: true,
    despacho: { operando: false, devolucionPendiente: false, estado: "PENDIENTE", acciones: [], productos: [] },
  })),
  resolverLuciaAction: vi.fn(),
}));

vi.mock("@/lib/toast", () => ({
  toast: { success: (...a: unknown[]) => toastOk(...a), error: (...a: unknown[]) => toastError(...a) },
}));

const { PedidosAdmin } = await import("./pedidos-admin");

const NEGOCIO = "b0000000-0000-0000-0000-000000000001";

function pedido(n: number, extra: Partial<Order> = {}): Order {
  return {
    id: `o${n}`,
    number: n,
    numeroLegible: `P-${String(n).padStart(4, "0")}`,
    publicToken: `tok${n}`,
    status: "PENDING",
    paymentMethod: "WHATSAPP",
    customer: { name: "Ana Perez", phone: "3001234567", email: null, address: null, notes: null },
    items: [
      { productId: "p1", title: "Casa Space Luxury", unitPriceCents: 5_000_000, quantity: 2, lineCents: 10_000_000 },
    ],
    subtotalCents: 10_000_000,
    totalCents: 10_000_000,
    currency: "COP",
    providerReference: null,
    providerTransactionId: null,
    paidAt: null,
    createdAt: `2026-10-0${n}T15:00:00Z`,
    updatedAt: `2026-10-0${n}T15:00:00Z`,
    ...extra,
  };
}

/** El pago de un pedido como lo devuelve el backend (bloque 01 de pagos). */
function pagoDe(p: Order, extra: Partial<OrderPayment> = {}): OrderPayment {
  return {
    orderId: p.id,
    orderStatus: p.status,
    status: p.status === "PENDING" ? "PENDIENTE_DE_PAGO" : p.status === "CANCELLED" ? "SIN_COBRO" : "CONFIRMADO",
    subtotalCents: p.subtotalCents,
    shippingCents: p.shippingCents ?? null,
    discountCents: 0,
    totalCents: p.totalCents,
    currency: "COP",
    shippingPending: Boolean(p.shippingDestination) && p.shippingCents == null,
    proofs: [],
    confirmation: null,
    pendingTotal: null,
    notices: [],
    ...extra,
  };
}

const COMPROBANTE: PaymentProof = {
  id: "pr1",
  status: "PENDIENTE",
  clarifyReason: null,
  classification: "COMPROBANTE",
  fileName: null,
  mime: "image/jpeg",
  declaredAmountCents: 10_000_000,
  reference: "M8823341",
  receivedAt: "2026-10-02T16:00:00Z",
  reviewedBy: null,
  reviewedByName: null,
  reviewedAt: null,
  rejectionReason: null,
  rejectionNote: null,
  referenceUsedBy: [],
};

const PEDIDOS: Order[] = [
  // Llegan del mas viejo al mas nuevo a proposito: la pantalla los voltea.
  pedido(1, { status: "PAID", paymentMethod: "WOMPI", providerReference: "ref-1", paidAt: "2026-10-01T15:05:00Z" }),
  pedido(2),
  pedido(3, { status: "CANCELLED", customer: { name: "Luis Gomez", phone: "3109876543", email: null, address: null, notes: null } }),
];

beforeEach(() => {
  // jsdom no implementa el modal nativo.
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  vi.spyOn(window, "confirm").mockReturnValue(true);
  cambiarEstado.mockReset();
  fijarEnvio.mockReset();
  regularizar.mockReset();
  vincular.mockReset();
  buscarClientes.mockReset();
  pagoDelPedido.mockReset();
  confirmarPago.mockReset();
  rechazarComprobante.mockReset();
  enlaceDelComprobante.mockReset();
  pedidoDelBackend.mockReset();
  reintentarAviso.mockReset();
  // Por defecto el pago del pedido abierto, sin comprobantes.
  pagoDelPedido.mockImplementation(async (_negocio: string, id: string) => {
    const p = [...PEDIDOS].find((x) => x.id === id) ?? PEDIDOS[1];
    return { ok: true, pago: pagoDe(p) };
  });
  toastOk.mockReset();
  toastError.mockReset();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function filas() {
  return screen.getAllByRole("row").slice(1); // sin la cabecera
}

/**
 * La pantalla de Pedidos (PED-09).
 *
 * Lo que se vigila: el orden (lo ultimo arriba), que cada estado se lea, y que
 * los botones del detalle sean los de ese estado. Confirmar el pago (bloque 01)
 * pide su evidencia en la seccion Pago: descuenta stock en el backend.
 */
describe("la pantalla de pedidos", () => {
  it("lista del mas reciente al mas viejo, con su estado", () => {
    render(<PedidosAdmin businessId={NEGOCIO} pedidos={PEDIDOS} tiendaUrl="/t/mi-tienda" />);

    const numeros = filas().map((f) => within(f).getByRole("button").textContent);
    expect(numeros).toEqual(["P-0003", "P-0002", "P-0001"]);

    const [cancelado, pendiente, pagado] = filas();
    expect(within(cancelado).getByText("Cancelado")).toBeTruthy();
    expect(within(pendiente).getByText("Pendiente de pago")).toBeTruthy();
    expect(within(pagado).getByText("Pagado")).toBeTruthy();
    expect(within(pagado).getByText("Wompi")).toBeTruthy();
    expect(within(pagado).getByText("$ 100.000")).toBeTruthy();
  });

  it("filtra por estado y por texto", () => {
    render(<PedidosAdmin businessId={NEGOCIO} pedidos={PEDIDOS} tiendaUrl="/t/mi-tienda" />);

    fireEvent.change(screen.getByLabelText("Filtrar por estado"), { target: { value: "PAID" } });
    expect(filas().map((f) => within(f).getByRole("button").textContent)).toEqual(["P-0001"]);

    fireEvent.change(screen.getByLabelText("Filtrar por estado"), { target: { value: "" } });
    fireEvent.change(screen.getByLabelText("Buscar pedidos"), { target: { value: "luis" } });
    expect(filas().map((f) => within(f).getByRole("button").textContent)).toEqual(["P-0003"]);

    fireEvent.change(screen.getByLabelText("Buscar pedidos"), { target: { value: "zzz" } });
    expect(screen.getByText("Ningun pedido coincide con el filtro.")).toBeTruthy();
  });

  it("abre con el estado que trae el enlace: Ver pendientes llega solo a los pendientes", () => {
    render(<PedidosAdmin businessId={NEGOCIO} pedidos={PEDIDOS} tiendaUrl="/t/mi-tienda" estadoInicial="PENDING" />);

    expect((screen.getByLabelText("Filtrar por estado") as HTMLSelectElement).value).toBe("PENDING");
    expect(filas().map((f) => within(f).getByRole("button").textContent)).toEqual(["P-0002"]);
  });

  it("sin pedidos muestra el estado vacio", () => {
    render(<PedidosAdmin businessId={NEGOCIO} pedidos={[]} tiendaUrl="/t/mi-tienda" />);

    expect(screen.getByText("Aun no hay pedidos")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Ver tienda publica" }).getAttribute("href")).toBe("/t/mi-tienda");
  });

  it("el detalle de un pendiente trae los items, el cliente y solo sus botones", async () => {
    render(<PedidosAdmin businessId={NEGOCIO} pedidos={PEDIDOS} tiendaUrl="/t/mi-tienda" />);

    fireEvent.click(screen.getByRole("button", { name: "P-0002" }));

    const dialogo = screen.getByRole("dialog", { hidden: true });
    expect(within(dialogo).getByRole("heading", { name: "Pedido P-0002" })).toBeTruthy();
    expect(within(dialogo).getByText("Casa Space Luxury")).toBeTruthy();
    expect(within(dialogo).getByText("Ana Perez")).toBeTruthy();
    expect(within(dialogo).getByText("3001234567")).toBeTruthy();

    expect(await within(dialogo).findByRole("button", { name: "Confirmar pago" })).toBeTruthy();
    expect(within(dialogo).queryByRole("button", { name: "Marcar pagado" })).toBeNull();
    expect(within(dialogo).getByRole("button", { name: "Cancelar" })).toBeTruthy();
    expect(within(dialogo).queryByRole("button", { name: "Marcar entregado" })).toBeNull();
  });

  it("un pagado solo se puede marcar entregado y ensena la referencia de la pasarela", () => {
    render(<PedidosAdmin businessId={NEGOCIO} pedidos={PEDIDOS} tiendaUrl="/t/mi-tienda" />);

    fireEvent.click(screen.getByRole("button", { name: "P-0001" }));

    const dialogo = screen.getByRole("dialog", { hidden: true });
    expect(within(dialogo).getByText("ref-1")).toBeTruthy();
    expect(within(dialogo).getByRole("button", { name: "Marcar entregado" })).toBeTruthy();
    expect(within(dialogo).queryByRole("button", { name: "Marcar pagado" })).toBeNull();
    expect(within(dialogo).queryByRole("button", { name: "Cancelar" })).toBeNull();
  });

  it("un cancelado no tiene botones de estado", () => {
    render(<PedidosAdmin businessId={NEGOCIO} pedidos={PEDIDOS} tiendaUrl="/t/mi-tienda" />);

    fireEvent.click(screen.getByRole("button", { name: "P-0003" }));

    const dialogo = screen.getByRole("dialog", { hidden: true });
    expect(within(dialogo).queryByRole("button", { name: /Marcar|Cancelar/ })).toBeNull();
  });

  it("confirmar el pago pide la evidencia, la manda con el comprobante y actualiza el pedido", async () => {
    const pagado = pedido(2, { status: "PAID", paidAt: "2026-10-02T16:00:00Z" });
    pagoDelPedido.mockResolvedValue({ ok: true, pago: pagoDe(PEDIDOS[1], { status: "EN_VALIDACION", proofs: [COMPROBANTE] }) });
    confirmarPago.mockResolvedValue({
      ok: true,
      pago: pagoDe(pagado, { proofs: [{ ...COMPROBANTE, status: "APROBADO" }] }),
    });
    pedidoDelBackend.mockResolvedValue({ ok: true, pedido: pagado });

    render(<PedidosAdmin businessId={NEGOCIO} pedidos={PEDIDOS} tiendaUrl="/t/mi-tienda" />);
    fireEvent.click(screen.getByRole("button", { name: "P-0002" }));
    const dialogo = screen.getByRole("dialog", { hidden: true });

    expect(await within(dialogo).findByText("Comprobante por validar")).toBeTruthy();
    expect(within(dialogo).getByText(/ref\. M8823341/)).toBeTruthy();
    fireEvent.click(within(dialogo).getByRole("button", { name: "Confirmar pago" }));

    const formulario = within(dialogo).getByRole("form", { name: "Confirmar pago" });
    const enviar = within(formulario).getByRole("button", { name: "Confirmar pago" }) as HTMLButtonElement;
    expect(enviar.disabled).toBe(true);
    fireEvent.change(within(formulario).getByLabelText("Valor recibido"), { target: { value: "100.000" } });
    expect(enviar.disabled).toBe(true);
    fireEvent.click(within(formulario).getByLabelText("Verifique la recepcion del dinero"));
    expect(enviar.disabled).toBe(false);
    fireEvent.click(enviar);

    await waitFor(() =>
      expect(confirmarPago).toHaveBeenCalledWith(NEGOCIO, "o2", {
        method: "TRANSFERENCIA",
        amountReceivedCents: 10_000_000,
        reference: "M8823341",
        proofId: "pr1",
        alternativeEvidence: null,
        note: null,
        verified: true,
        referenceReuseReviewed: false,
      }),
    );
    await waitFor(() => expect(within(dialogo).getByRole("button", { name: "Marcar entregado" })).toBeTruthy());
    expect(toastOk).toHaveBeenCalled();
    expect(cambiarEstado).not.toHaveBeenCalled();

    // La lista tambien cambia, sin recargar.
    fireEvent.click(within(dialogo).getByRole("button", { name: "Cerrar" }));
    expect(within(filas()[1]).getByText("Pagado")).toBeTruthy();
  });

  it("CT15: una referencia ya usada en otro pedido se advierte y solo se confirma revisada y con nota", async () => {
    const repetido = { ...COMPROBANTE, referenceUsedBy: ["P-0001"] };
    pagoDelPedido.mockResolvedValue({ ok: true, pago: pagoDe(PEDIDOS[1], { status: "EN_VALIDACION", proofs: [repetido] }) });
    confirmarPago.mockResolvedValue({ ok: false, message: "ya se uso", referenciaRepetida: ["P-0001"] });

    render(<PedidosAdmin businessId={NEGOCIO} pedidos={PEDIDOS} tiendaUrl="/t/mi-tienda" />);
    fireEvent.click(screen.getByRole("button", { name: "P-0002" }));
    const dialogo = screen.getByRole("dialog", { hidden: true });
    expect(await within(dialogo).findByText(/Esta referencia ya se uso como pago de P-0001/)).toBeTruthy();
    fireEvent.click(within(dialogo).getByRole("button", { name: "Confirmar pago" }));
    const formulario = within(dialogo).getByRole("form", { name: "Confirmar pago" });
    const enviar = within(formulario).getByRole("button", { name: "Confirmar pago" }) as HTMLButtonElement;
    fireEvent.change(within(formulario).getByLabelText("Valor recibido"), { target: { value: "100.000" } });
    fireEvent.click(within(formulario).getByLabelText("Verifique la recepcion del dinero"));
    expect(enviar.disabled).toBe(true);
    fireEvent.click(within(formulario).getByLabelText("Revise que es otra transaccion"));
    expect(enviar.disabled).toBe(true);
    fireEvent.change(within(formulario).getByLabelText(/Observaciones/), {
      target: { value: "Dos transferencias distintas del mismo dia, vistas en el extracto" },
    });
    expect(enviar.disabled).toBe(false);
    fireEvent.click(enviar);
    await waitFor(() =>
      expect(confirmarPago).toHaveBeenCalledWith(
        NEGOCIO,
        "o2",
        expect.objectContaining({ referenceReuseReviewed: true, proofId: "pr1" }),
      ),
    );
    expect(toastError).toHaveBeenCalledWith("ya se uso");
  });

  it("un comprobante rechazado no se ofrece como evidencia para confirmar", async () => {
    const rechazado = { ...COMPROBANTE, id: "pr0", status: "RECHAZADO" as const, rejectionReason: "ILEGIBLE" as const };
    pagoDelPedido.mockResolvedValue({
      ok: true,
      pago: pagoDe(PEDIDOS[1], { status: "COMPROBANTE_RECHAZADO", proofs: [rechazado] }),
    });
    render(<PedidosAdmin businessId={NEGOCIO} pedidos={PEDIDOS} tiendaUrl="/t/mi-tienda" />);
    fireEvent.click(screen.getByRole("button", { name: "P-0002" }));
    const dialogo = screen.getByRole("dialog", { hidden: true });
    fireEvent.click(await within(dialogo).findByRole("button", { name: "Confirmar pago" }));
    const evidencia = within(dialogo).getByLabelText("Evidencia") as HTMLSelectElement;
    expect([...evidencia.options].map((o) => o.value)).toEqual([""]);
  });

  it("CT20: un aviso que no salio se reenvia desde el pedido con PUT_PEDIDOS, sin tocar el pago", async () => {
    const fallido = {
      event: "PAGO_CONFIRMADO" as const,
      status: "FALLIDO" as const,
      route: "TEXTO" as const,
      detail: "Meta rechazo el mensaje (131047)",
      createdAt: "2026-10-02T16:10:00Z",
      updatedAt: "2026-10-02T16:10:00Z",
      attempts: 1,
    };
    const pagado = pedido(2, { status: "PAID", paidAt: "2026-10-02T16:00:00Z" });
    pagoDelPedido.mockResolvedValue({ ok: true, pago: pagoDe(pagado, { notices: [fallido] }) });
    reintentarAviso.mockResolvedValue({
      ok: true,
      pago: pagoDe(pagado, {
        notices: [{ ...fallido, status: "ENVIADO", detail: null, attempts: 2, updatedAt: "2026-10-02T17:00:00Z" }],
      }),
    });
    const lista = [PEDIDOS[0], pagado, PEDIDOS[2]];

    const { unmount } = render(
      <PedidosAdmin
        businessId={NEGOCIO}
        pedidos={lista}
        tiendaUrl="/t/mi-tienda"
        puede={{ cambiarEstado: true, modificar: false, mandarALucia: false, validarPagos: true }}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "P-0002" }));
    let dialogo = screen.getByRole("dialog", { hidden: true });
    expect(await within(dialogo).findByText(/Meta rechazo el mensaje/)).toBeTruthy();
    expect(within(dialogo).queryByRole("button", { name: "Reenviar aviso" })).toBeNull();
    unmount();

    render(<PedidosAdmin businessId={NEGOCIO} pedidos={lista} tiendaUrl="/t/mi-tienda" />);
    fireEvent.click(screen.getByRole("button", { name: "P-0002" }));
    dialogo = screen.getByRole("dialog", { hidden: true });
    fireEvent.click(await within(dialogo).findByRole("button", { name: "Reenviar aviso" }));
    await waitFor(() => expect(reintentarAviso).toHaveBeenCalledWith(NEGOCIO, "o2", "PAGO_CONFIRMADO"));
    expect(await within(dialogo).findByText(/2 intentos/)).toBeTruthy();
    expect(confirmarPago).not.toHaveBeenCalled();
    expect(toastOk).toHaveBeenCalled();
  });

  it("con un valor distinto del total no deja confirmar y lo dice", async () => {
    render(<PedidosAdmin businessId={NEGOCIO} pedidos={PEDIDOS} tiendaUrl="/t/mi-tienda" />);
    fireEvent.click(screen.getByRole("button", { name: "P-0002" }));
    const dialogo = screen.getByRole("dialog", { hidden: true });
    fireEvent.click(await within(dialogo).findByRole("button", { name: "Confirmar pago" }));
    const formulario = within(dialogo).getByRole("form", { name: "Confirmar pago" });

    fireEvent.change(within(formulario).getByLabelText("Valor recibido"), { target: { value: "90.000" } });
    fireEvent.click(within(formulario).getByLabelText("Verifique la recepcion del dinero"));
    expect(within(formulario).getByText(/no coincide con el total/)).toBeTruthy();
    expect((within(formulario).getByRole("button", { name: "Confirmar pago" }) as HTMLButtonElement).disabled).toBe(true);
    expect(confirmarPago).not.toHaveBeenCalled();
  });

  it("sin comprobante exige referencia y como se verifico", async () => {
    render(<PedidosAdmin businessId={NEGOCIO} pedidos={PEDIDOS} tiendaUrl="/t/mi-tienda" />);
    fireEvent.click(screen.getByRole("button", { name: "P-0002" }));
    const dialogo = screen.getByRole("dialog", { hidden: true });
    fireEvent.click(await within(dialogo).findByRole("button", { name: "Confirmar pago" }));
    const formulario = within(dialogo).getByRole("form", { name: "Confirmar pago" });
    const enviar = within(formulario).getByRole("button", { name: "Confirmar pago" }) as HTMLButtonElement;

    fireEvent.change(within(formulario).getByLabelText("Valor recibido"), { target: { value: "100000" } });
    fireEvent.click(within(formulario).getByLabelText("Verifique la recepcion del dinero"));
    expect(enviar.disabled).toBe(true);
    fireEvent.change(within(formulario).getByLabelText(/Referencia de la transaccion/), { target: { value: "R1" } });
    fireEvent.change(within(formulario).getByLabelText(/Como verificaste el pago/), {
      target: { value: "Transferencia vista en Bancolombia a las 10:15" },
    });
    expect(enviar.disabled).toBe(false);
  });

  it("rechazar un comprobante pide el motivo y deja el pedido pendiente", async () => {
    pagoDelPedido.mockResolvedValue({ ok: true, pago: pagoDe(PEDIDOS[1], { status: "EN_VALIDACION", proofs: [COMPROBANTE] }) });
    rechazarComprobante.mockResolvedValue({
      ok: true,
      pago: pagoDe(PEDIDOS[1], {
        status: "COMPROBANTE_RECHAZADO",
        proofs: [{ ...COMPROBANTE, status: "RECHAZADO", rejectionReason: "ILEGIBLE", reviewedByName: "Marta" }],
      }),
    });

    render(<PedidosAdmin businessId={NEGOCIO} pedidos={PEDIDOS} tiendaUrl="/t/mi-tienda" />);
    fireEvent.click(screen.getByRole("button", { name: "P-0002" }));
    const dialogo = screen.getByRole("dialog", { hidden: true });
    fireEvent.click(await within(dialogo).findByRole("button", { name: "Rechazar" }));
    fireEvent.change(within(dialogo).getByLabelText(/Motivo/), { target: { value: "ILEGIBLE" } });
    fireEvent.change(within(dialogo).getByLabelText(/Nota interna/), { target: { value: "borroso" } });
    fireEvent.click(within(dialogo).getByRole("button", { name: "Rechazar comprobante" }));

    await waitFor(() => expect(rechazarComprobante).toHaveBeenCalledWith(NEGOCIO, "o2", "pr1", "ILEGIBLE", "borroso"));
    expect(await within(dialogo).findByText("Comprobante rechazado")).toBeTruthy();
    expect(within(dialogo).getByText(/Rechazado por Marta/)).toBeTruthy();
  });

  it("sin el permiso de validar pagos no se ofrece confirmar, rechazar ni abrir comprobantes", async () => {
    pagoDelPedido.mockResolvedValue({ ok: true, pago: pagoDe(PEDIDOS[1], { status: "EN_VALIDACION", proofs: [COMPROBANTE] }) });
    render(
      <PedidosAdmin
        businessId={NEGOCIO}
        pedidos={PEDIDOS}
        tiendaUrl="/t/mi-tienda"
        puede={{ cambiarEstado: true, modificar: true, mandarALucia: true, validarPagos: false }}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "P-0002" }));
    const dialogo = screen.getByRole("dialog", { hidden: true });
    expect(await within(dialogo).findByText("Comprobante por validar")).toBeTruthy();
    expect(within(dialogo).queryByRole("button", { name: "Confirmar pago" })).toBeNull();
    expect(within(dialogo).queryByRole("button", { name: "Rechazar" })).toBeNull();
    expect(within(dialogo).queryByRole("button", { name: /Ver/ })).toBeNull();
    expect(within(dialogo).getByRole("button", { name: "Cancelar" })).toBeTruthy();
  });

  it("si la persona no confirma, no se llama la accion", () => {
    vi.mocked(window.confirm).mockReturnValue(false);

    render(<PedidosAdmin businessId={NEGOCIO} pedidos={PEDIDOS} tiendaUrl="/t/mi-tienda" />);
    fireEvent.click(screen.getByRole("button", { name: "P-0002" }));
    fireEvent.click(within(screen.getByRole("dialog", { hidden: true })).getByRole("button", { name: "Cancelar" }));

    expect(cambiarEstado).not.toHaveBeenCalled();
  });

  it("si el backend dice que no, se avisa y el pedido no cambia", async () => {
    confirmarPago.mockResolvedValue({ ok: false, message: "Este pedido ya se pago o se cancelo" });

    render(<PedidosAdmin businessId={NEGOCIO} pedidos={PEDIDOS} tiendaUrl="/t/mi-tienda" />);
    fireEvent.click(screen.getByRole("button", { name: "P-0002" }));
    const dialogo = screen.getByRole("dialog", { hidden: true });
    fireEvent.click(await within(dialogo).findByRole("button", { name: "Confirmar pago" }));
    const formulario = within(dialogo).getByRole("form", { name: "Confirmar pago" });
    fireEvent.change(within(formulario).getByLabelText("Valor recibido"), { target: { value: "100.000" } });
    fireEvent.change(within(formulario).getByLabelText(/Referencia de la transaccion/), { target: { value: "R1" } });
    fireEvent.change(within(formulario).getByLabelText(/Como verificaste el pago/), {
      target: { value: "Transferencia vista en Bancolombia a las 10:15" },
    });
    fireEvent.click(within(formulario).getByLabelText("Verifique la recepcion del dinero"));
    fireEvent.click(within(formulario).getByRole("button", { name: "Confirmar pago" }));

    await waitFor(() => expect(toastError).toHaveBeenCalledWith("Este pedido ya se pago o se cancelo"));
    expect(within(dialogo).getByRole("form", { name: "Confirmar pago" })).toBeTruthy();
    expect(pedidoDelBackend).not.toHaveBeenCalled();
  });

  /**
   * El pedido que registro el agente en el chat (The Body Shop, 28 oct 2026):
   * tres lapices con "Lleva 2, Obten un 50%" y envio a Villavicencio.
   */
  const DEL_CHAT = pedido(4, {
    customer: {
      name: "Cristian Valderrama",
      phone: "3107770990",
      email: "cristian@hotmail.com",
      address: "Conjunto Bosques de San Antonio T2 Apto 101",
      notes: null,
      document: "1123434999",
    },
    items: [
      {
        productId: "lapiz",
        title: "Lápiz Delineador Profesional",
        unitPriceCents: 600_000,
        quantity: 3,
        lineCents: 1_800_000,
        listUnitPriceCents: 1_200_000,
        lineDiscountCents: 1_800_000,
        priceSource: "PROMOCION",
        promotionName: "Lleva 2, Obten un 50%",
      },
    ],
    subtotalCents: 1_800_000,
    totalCents: 2_680_000,
    conversationId: "c0000000-0000-0000-0000-000000000009",
    sourceChannel: "META",
    shippingDestination: "Villavicencio, Meta",
    shippingCents: 880_000,
  });

  it("un pedido del chat ensena descuento, envio, total, documento y el enlace a la conversacion", async () => {
    render(<PedidosAdmin businessId={NEGOCIO} pedidos={[DEL_CHAT]} />);
    expect(within(filas()[0]).getByText(/desde el chat/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "P-0004" }));
    const dialogo = screen.getByRole("dialog", { hidden: true });

    expect(within(dialogo).getByText("Promocion: Lleva 2, Obten un 50%")).toBeTruthy();
    // Las cuentas suman: $36.000 de lista - $18.000 + $8.800 de envio = $26.800.
    const productos = within(dialogo).getByText("Productos").closest("tr")!;
    expect(productos.textContent?.replace(/\s/g, "")).toContain("36.000");
    const descuentos = within(dialogo).getByText("Descuentos aplicados").closest("tr")!;
    expect(descuentos.textContent?.replace(/\s/g, "")).toContain("18.000");
    expect(within(dialogo).getByText("Envio a Villavicencio, Meta")).toBeTruthy();
    const total = within(dialogo).getAllByText("Total").find((el) => el.tagName === "TD")!.closest("tr")!;
    expect(total.textContent?.replace(/\s/g, "")).toContain("26.800");
    expect(within(dialogo).getByText("1123434999")).toBeTruthy();
    expect(within(dialogo).getByText(/Chat de WhatsApp con el agente/)).toBeTruthy();
    expect(within(dialogo).getByRole("link", { name: /Abrir la conversacion/ }).getAttribute("href")).toBe(
      "/inbox/c0000000-0000-0000-0000-000000000009",
    );
    // Sigue pendiente de pago: lo confirma con evidencia quien valida pagos, en la seccion Pago.
    expect(await within(dialogo).findByRole("button", { name: "Confirmar pago" })).toBeTruthy();
  });

  it("con el envio por confirmar, el total dice que no lo incluye y el asesor lo fija", async () => {
    const porConfirmar = { ...DEL_CHAT, shippingCents: null, totalCents: 1_800_000 };
    fijarEnvio.mockResolvedValue({ ok: true, pedido: { ...DEL_CHAT, shippingCents: 1_250_000, totalCents: 3_050_000 } });

    render(<PedidosAdmin businessId={NEGOCIO} pedidos={[porConfirmar]} />);
    expect(within(filas()[0]).getByText("+ envio por confirmar")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "P-0004" }));
    const dialogo = screen.getByRole("dialog", { hidden: true });
    expect(within(dialogo).getByText("Por confirmar")).toBeTruthy();
    expect(within(dialogo).getByText("Total sin envio")).toBeTruthy();

    fireEvent.change(within(dialogo).getByLabelText("Valor del envio"), { target: { value: "12.500" } });
    fireEvent.click(within(dialogo).getByRole("button", { name: "Fijar envio" }));

    await waitFor(() => expect(fijarEnvio).toHaveBeenCalledWith(NEGOCIO, "o4", 1_250_000));
    await waitFor(() =>
      expect(within(dialogo).getAllByText("Total").some((el) => el.tagName === "TD")).toBe(true),
    );
    expect(toastOk).toHaveBeenCalled();
  });

  it("al fijar un envio por confirmar se ve como lo calculo la tabla, con el adicional de la zona", () => {
    const detalle =
      "Envio por confirmar (tarifa por definir, mas $15.000 adicionales por la zona). El valor que fijes es el " +
      "envio completo: tiene que incluir el adicional de $15.000 de la zona.";
    const porConfirmar = {
      ...DEL_CHAT,
      shippingDestination: "Villavicencio, Meta (zona: Fuera del perimetro urbano)",
      shippingCents: null,
      totalCents: 1_800_000,
      shippingDetail: detalle,
    };
    render(<PedidosAdmin businessId={NEGOCIO} pedidos={[porConfirmar]} />);
    fireEvent.click(screen.getByRole("button", { name: "P-0004" }));
    const dialogo = screen.getByRole("dialog", { hidden: true });
    expect(within(dialogo).getByText("Envio a Villavicencio, Meta (zona: Fuera del perimetro urbano)")).toBeTruthy();
    expect(within(dialogo).getByText(`Como lo calculo la tabla de envios: ${detalle}`)).toBeTruthy();
  });

  it("un pedido de antes, sin detalle del envio, se ve igual que siempre", () => {
    render(<PedidosAdmin businessId={NEGOCIO} pedidos={[{ ...DEL_CHAT, shippingCents: null, totalCents: 1_800_000 }]} />);
    fireEvent.click(screen.getByRole("button", { name: "P-0004" }));
    const dialogo = screen.getByRole("dialog", { hidden: true });
    expect(within(dialogo).queryByText(/Como lo calculo la tabla de envios/)).toBeNull();
    expect(within(dialogo).getByRole("button", { name: "Fijar envio" })).toBeTruthy();
  });
});

/**
 * Los faltantes de inventario (cierre de la Fase 2): un pedido pagado sin
 * stock suficiente debe unidades. Se ve en la lista y en el detalle, no pasa a
 * entregado mientras deba, y solo una decision explicita lo cierra.
 */
describe("los faltantes de inventario", () => {
  const ABIERTO = {
    productId: "p1",
    requested: 2,
    discounted: 1,
    missing: 1,
    status: "OPEN" as const,
    detectedAt: "2026-10-01T15:05:00Z",
    resolvedAt: null,
    resolvedByName: null,
    note: null,
  };
  const CON_FALTANTE = pedido(5, {
    status: "PAID",
    paymentMethod: "WOMPI",
    paidAt: "2026-10-05T15:05:00Z",
    shortfalls: [ABIERTO],
  });

  it("la lista avisa cuantos pedidos deben unidades, los marca y deja ver solo esos", () => {
    render(<PedidosAdmin businessId={NEGOCIO} pedidos={[...PEDIDOS, CON_FALTANTE]} />);

    expect(screen.getByText("1 pedido pagado debe unidades que no habia en stock")).toBeTruthy();
    expect(screen.getByText("Faltan 1 sin stock")).toBeTruthy();
    expect(filas()).toHaveLength(4);

    fireEvent.click(screen.getByRole("button", { name: "Ver solo esos pedidos" }));
    expect(filas()).toHaveLength(1);
    expect(within(filas()[0]).getByText("P-0005")).toBeTruthy();
  });

  it("llega filtrado a los pedidos con faltante desde un enlace", () => {
    render(<PedidosAdmin businessId={NEGOCIO} pedidos={[...PEDIDOS, CON_FALTANTE]} soloFaltantesInicial />);
    expect(filas()).toHaveLength(1);
  });

  it("el detalle dice lo pedido, lo descontado y lo que falta, y no deja marcarlo entregado", () => {
    render(<PedidosAdmin businessId={NEGOCIO} pedidos={[CON_FALTANTE]} />);
    fireEvent.click(screen.getByRole("button", { name: "P-0005" }));

    const dialogo = screen.getByRole("dialog", { hidden: true });
    const seccion = within(dialogo).getByRole("region", { name: "Faltante de inventario" });
    const fila = within(seccion).getAllByRole("row")[1];
    expect(within(fila).getAllByRole("cell").map((c) => c.textContent)).toEqual([
      "Casa Space Luxury",
      "2",
      "1",
      "1",
      "Pendiente",
    ]);
    const entregar = within(dialogo).getByRole("button", { name: "Marcar entregado" }) as HTMLButtonElement;
    expect(entregar.disabled).toBe(true);
    expect(within(dialogo).getByText(/primero regulariza el faltante de 1 unidad/)).toBeTruthy();
  });

  it("despachar ahora confirma, llama la accion y, cerrado, deja entregar", async () => {
    const despachado = {
      ...CON_FALTANTE,
      shortfalls: [
        { ...ABIERTO, status: "FILLED" as const, resolvedAt: "2026-10-06T10:00:00Z", resolvedByName: "Mauricio" },
      ],
    };
    regularizar.mockResolvedValue({ ok: true, pedido: despachado });

    render(<PedidosAdmin businessId={NEGOCIO} pedidos={[CON_FALTANTE]} />);
    fireEvent.click(screen.getByRole("button", { name: "P-0005" }));
    const dialogo = screen.getByRole("dialog", { hidden: true });
    fireEvent.click(within(dialogo).getByRole("button", { name: "Despachar ahora" }));

    expect(window.confirm).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(regularizar).toHaveBeenCalledWith(NEGOCIO, "o5", "p1", "FILL", null));
    await waitFor(() => {
      const entregar = within(dialogo).getByRole("button", { name: "Marcar entregado" }) as HTMLButtonElement;
      expect(entregar.disabled).toBe(false);
    });
    expect(within(dialogo).getByText(/Despachado el .* por Mauricio/)).toBeTruthy();
    expect(screen.queryByText("1 pedido pagado debe unidades que no habia en stock")).toBeNull();
  });

  it("cerrar sin despachar pide la nota antes de llamar la accion", async () => {
    regularizar.mockResolvedValue({ ok: false, message: "Ese faltante ya no esta abierto" });

    render(<PedidosAdmin businessId={NEGOCIO} pedidos={[CON_FALTANTE]} />);
    fireEvent.click(screen.getByRole("button", { name: "P-0005" }));
    const dialogo = screen.getByRole("dialog", { hidden: true });
    fireEvent.click(within(dialogo).getByRole("button", { name: "Cerrar sin despachar" }));

    const cerrar = within(dialogo).getByRole("button", { name: "Cerrar sin despachar" }) as HTMLButtonElement;
    expect(cerrar.disabled).toBe(true);
    fireEvent.change(within(dialogo).getByLabelText(/Por que se cierra sin despachar/), {
      target: { value: "El cliente acepto uno" },
    });
    fireEvent.click(cerrar);

    await waitFor(() =>
      expect(regularizar).toHaveBeenCalledWith(NEGOCIO, "o5", "p1", "WAIVE", "El cliente acepto uno"),
    );
    await waitFor(() => expect(toastError).toHaveBeenCalledWith("Ese faltante ya no esta abierto"));
  });
  it("sin PUT_PEDIDOS el faltante se ve pero no se regulariza", () => {
    render(
      <PedidosAdmin
        businessId={NEGOCIO}
        pedidos={[CON_FALTANTE]}
        puede={{ cambiarEstado: true, modificar: false, mandarALucia: true }}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "P-0005" }));
    const dialogo = screen.getByRole("dialog", { hidden: true });
    expect(within(dialogo).queryByRole("button", { name: "Despachar ahora" })).toBeNull();
    expect(within(dialogo).queryByRole("button", { name: "Cerrar sin despachar" })).toBeNull();
  });

});

describe("lo que el paquete deja hacer con un pedido (permisos v2)", () => {
  it("sin STATUS_PEDIDOS se ve el pedido pero no los botones de estado", () => {
    render(
      <PedidosAdmin
        businessId={NEGOCIO}
        pedidos={PEDIDOS}
        tiendaUrl="/t/mi-tienda"
        puede={{ cambiarEstado: false, modificar: true, mandarALucia: true }}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "P-0002" }));

    const dialogo = screen.getByRole("dialog", { hidden: true });
    expect(within(dialogo).getByRole("heading", { name: "Pedido P-0002" })).toBeTruthy();
    expect(within(dialogo).queryByRole("button", { name: "Marcar pagado" })).toBeNull();
    expect(within(dialogo).queryByRole("button", { name: "Cancelar" })).toBeNull();
    // Validar pagos es otro permiso (bloque 01): sin el, tampoco se confirma el pago.
    expect(within(dialogo).queryByRole("button", { name: "Confirmar pago" })).toBeNull();
    expect(within(dialogo).queryByText("Este pedido ya esta cerrado.")).toBeNull();
  });

  it("con STATUS_PEDIDOS se cancela como siempre; confirmar el pago pide CONFIRM_PAGO_PEDIDOS", async () => {
    render(
      <PedidosAdmin
        businessId={NEGOCIO}
        pedidos={PEDIDOS}
        tiendaUrl="/t/mi-tienda"
        puede={{ cambiarEstado: true, modificar: false, mandarALucia: false }}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "P-0002" }));
    const dialogo = screen.getByRole("dialog", { hidden: true });
    expect(within(dialogo).getByRole("button", { name: "Cancelar" })).toBeTruthy();
    expect(await within(dialogo).findByText("Pendiente de pago", { selector: "span" })).toBeTruthy();
    expect(within(dialogo).queryByRole("button", { name: "Confirmar pago" })).toBeNull();
  });
});

/**
 * El cliente registrado del pedido (V295): el vinculo verificado se lee tal cual, y sin vinculo la pantalla no
 * adivina por el telefono escrito; con PUT_PEDIDOS se vincula a mano, buscando y confirmando.
 */
describe("el cliente registrado del pedido", () => {
  const JUANA = {
    id: "c1",
    name: "Juana Rios",
    phone: "573001112233",
    email: null,
    document: "900123",
    address: null,
    city: null,
    type: { id: "t1", name: "Mayorista" },
    source: "MANUAL" as const,
    createdAt: "2026-11-01T10:00:00Z",
    updatedAt: "2026-11-01T10:00:00Z",
    orders: null,
  };

  it("sin vinculo lo dice, no lo toma del telefono escrito y, con permiso, se vincula buscando y confirmando", async () => {
    const vinculado = pedido(2, {
      commercialCustomer: {
        id: "c1",
        link: "MANUAL_LINK",
        typeIdAtPurchase: null,
        typeNameAtPurchase: null,
        name: "Juana Rios",
        phone: "573001112233",
        currentTypeId: "t1",
        currentTypeName: "Mayorista",
      },
    });
    buscarClientes.mockResolvedValue({ ok: true, clientes: [JUANA] });
    vincular.mockResolvedValue({ ok: true, pedido: vinculado });
    render(<PedidosAdmin businessId={NEGOCIO} pedidos={PEDIDOS} tiendaUrl="/t/mi-tienda" />);
    fireEvent.click(screen.getByRole("button", { name: "P-0002" }));
    const dialogo = screen.getByRole("dialog", { hidden: true });
    const seccion = within(dialogo).getByRole("region", { name: "Cliente registrado" });
    expect(within(seccion).getByText(/Sin vincular/)).toBeTruthy();

    fireEvent.click(within(seccion).getByRole("button", { name: "Vincular a un cliente" }));
    fireEvent.change(within(seccion).getByLabelText(/Buscar en Tienda/), { target: { value: "Juana" } });
    fireEvent.click(within(seccion).getByRole("button", { name: "Buscar" }));
    await waitFor(() => expect(within(seccion).getByText("Juana Rios")).toBeTruthy());
    expect(buscarClientes).toHaveBeenCalledWith(NEGOCIO, "Juana");

    fireEvent.click(within(seccion).getByRole("button", { name: "Elegir" }));
    fireEvent.change(within(seccion).getByLabelText(/Motivo/), { target: { value: "Lo confirmo por telefono" } });
    fireEvent.click(within(seccion).getByRole("button", { name: "Confirmar vinculo" }));
    await waitFor(() => expect(vincular).toHaveBeenCalledWith(NEGOCIO, "o2", "c1", "Lo confirmo por telefono"));
    await waitFor(() => expect(within(seccion).getByText("Vinculado a mano por el equipo")).toBeTruthy());
    expect(within(seccion).getByText("No se sabe (se vinculo despues)")).toBeTruthy();
  });

  it("si el backend dice que ya es de otro cliente, se avisa y el pedido sigue sin vincular", async () => {
    buscarClientes.mockResolvedValue({ ok: true, clientes: [JUANA] });
    vincular.mockResolvedValue({ ok: false, message: "El pedido P-0002 ya esta vinculado a otro cliente." });
    render(<PedidosAdmin businessId={NEGOCIO} pedidos={PEDIDOS} tiendaUrl="/t/mi-tienda" />);
    fireEvent.click(screen.getByRole("button", { name: "P-0002" }));
    const seccion = within(screen.getByRole("dialog", { hidden: true })).getByRole("region", {
      name: "Cliente registrado",
    });
    fireEvent.click(within(seccion).getByRole("button", { name: "Vincular a un cliente" }));
    fireEvent.change(within(seccion).getByLabelText(/Buscar en Tienda/), { target: { value: "Juana" } });
    fireEvent.click(within(seccion).getByRole("button", { name: "Buscar" }));
    await waitFor(() => within(seccion).getByRole("button", { name: "Elegir" }));
    fireEvent.click(within(seccion).getByRole("button", { name: "Elegir" }));
    fireEvent.click(within(seccion).getByRole("button", { name: "Confirmar vinculo" }));
    await waitFor(() => expect(within(seccion).getByRole("alert").textContent).toContain("ya esta vinculado"));
  });

  it("un vinculado dice como se verifico y el tipo con que compro, y no ofrece cambiarlo", () => {
    const delChat = pedido(4, {
      origin: "CHAT",
      conversationId: "conv-1",
      sourceChannel: "META",
      commercialCustomer: {
        id: "c1",
        link: "CHANNEL",
        typeIdAtPurchase: "t1",
        typeNameAtPurchase: "Mayorista",
        name: "Juana Rios",
        phone: "573001112233",
        currentTypeId: "t2",
        currentTypeName: "Detal",
      },
    });
    render(<PedidosAdmin businessId={NEGOCIO} pedidos={[delChat]} />);
    expect(within(filas()[0]).getByText("Registrado: Juana Rios")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "P-0004" }));
    const seccion = within(screen.getByRole("dialog", { hidden: true })).getByRole("region", {
      name: "Cliente registrado",
    });
    expect(within(seccion).getByText(/Verificado por WhatsApp/)).toBeTruthy();
    expect(within(seccion).getByText("Mayorista")).toBeTruthy();
    expect(within(seccion).getByText("Detal")).toBeTruthy();
    expect(within(seccion).queryByRole("button", { name: "Vincular a un cliente" })).toBeNull();
  });

  it("sin PUT_PEDIDOS se ve que esta sin vincular, pero no el boton", () => {
    render(
      <PedidosAdmin
        businessId={NEGOCIO}
        pedidos={PEDIDOS}
        puede={{ cambiarEstado: false, modificar: false, mandarALucia: false }}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "P-0002" }));
    const seccion = within(screen.getByRole("dialog", { hidden: true })).getByRole("region", {
      name: "Cliente registrado",
    });
    expect(within(seccion).getByText(/Sin vincular/)).toBeTruthy();
    expect(within(seccion).queryByRole("button", { name: "Vincular a un cliente" })).toBeNull();
  });

  it("el origen guardado se lee en la lista y en el detalle; sin origen, no se adivina", () => {
    render(
      <PedidosAdmin
        businessId={NEGOCIO}
        pedidos={[pedido(1, { origin: "SITE" }), pedido(2, { origin: null })]}
      />,
    );
    const [nuevo, viejo] = filas();
    expect(within(nuevo).getByText(/sin registrar/)).toBeTruthy();
    expect(within(viejo).getByText(/sitio web/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "P-0001" }));
    expect(within(screen.getByRole("dialog", { hidden: true })).getByText("Origen: Sitio web")).toBeTruthy();
  });
});

describe("pedidos registrados desde el panel (Fase 3A)", () => {
  const TODO = { cambiarEstado: true, modificar: true, mandarALucia: true };

  it("Crear pedido solo aparece con POST_PEDIDOS", () => {
    const { unmount } = render(<PedidosAdmin businessId={NEGOCIO} pedidos={PEDIDOS} puede={TODO} />);
    expect(screen.queryByRole("button", { name: /Crear pedido/ })).toBeNull();
    unmount();
    render(<PedidosAdmin businessId={NEGOCIO} pedidos={[]} puede={{ ...TODO, crear: true }} />);
    expect(screen.getByRole("button", { name: /Crear pedido/ })).toBeTruthy();
  });

  it("el origen dice Panel administrativo, el pago lo confirma el equipo y el detalle trae la condicion", () => {
    const delPanel = pedido(4, {
      origin: "PANEL",
      subtotalCents: 180_000_000,
      totalCents: 175_500_000,
      items: [{ productId: "p1", title: "Kit", unitPriceCents: 5_000_000, quantity: 36, lineCents: 180_000_000 }],
      shippingDestination: "Bogota, Cundinamarca",
      shippingCents: null,
      commercialCustomer: { id: "c-1", link: "PANEL", name: "Distribuidora Andina" } as Order["commercialCustomer"],
      commercialCondition: {
        id: "cc-1",
        version: 1,
        name: "Mayoristas",
        priceMode: "GENERAL",
        promotionPolicy: "EXCLUIDAS",
        benefits: "ACTIVOS",
        eligibleSubtotalCents: 180_000_000,
        minimumCents: 85_000_000,
        tierName: "Plata",
        tierBasisPoints: 250,
        cartDiscountCents: 4_500_000,
      },
    });
    render(<PedidosAdmin businessId={NEGOCIO} pedidos={[delPanel]} puede={TODO} />);
    const fila = screen.getByRole("button", { name: "P-0004" }).closest("tr")!;
    expect(within(fila).getByText(/panel administrativo/)).toBeTruthy();
    expect(within(fila).getByText("Lo confirma el equipo")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "P-0004" }));
    const detalle = screen.getByRole("dialog", { hidden: true });
    expect(within(detalle).getByText("Origen: Panel administrativo")).toBeTruthy();
    expect(within(detalle).getByText(/Descuento Plata de "Mayoristas"/)).toBeTruthy();
    expect(within(detalle).getByLabelText("Condicion comercial").textContent).toMatch(/Mayoristas \(v1\), tramo Plata/);
    // Su envio quedo por confirmar: se fija aqui, como en los del chat.
    expect(within(detalle).getByRole("button", { name: /Fijar envio|Guardar envio/ })).toBeTruthy();
  });
});
