import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { PedidoDeAbastecimiento, ResumenDelPedido } from "@/types";

const ver = vi.fn();
const decidir = vi.fn();
const despachar = vi.fn();
const consolidado = vi.fn();
const bodega = vi.fn();
const paso = vi.fn();
vi.mock("@/lib/acciones-de-abastecimiento", () => ({
  ACCIONES_DE_CONTROL: {
    verPedido: (...a: unknown[]) => ver(...a),
    decidirPedido: (...a: unknown[]) => decidir(...a),
    despacharPedido: (...a: unknown[]) => despachar(...a),
    pasoDelTraslado: (...a: unknown[]) => paso(...a),
    consolidado: (...a: unknown[]) => consolidado(...a),
    stockDeBodega: (...a: unknown[]) => bodega(...a),
  },
}));
vi.mock("@/lib/toast", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

type Linea = PedidoDeAbastecimiento["lines"][number];

const { ControlDePedidos } = await import("./control-de-pedidos");

/** La lista de siempre, pedido por pedido, esta en su pestana. */
const verTodos = () =>
  fireEvent.click(screen.getByRole("tab", { name: "Todos los pedidos" }));

const resumen = (over: Partial<ResumenDelPedido> = {}): ResumenDelPedido => ({
  id: "p1",
  sede: "31",
  sedeName: "AL CARBON ASADOS FLORIDA",
  orderDate: "2026-10-25",
  status: "ENVIADO",
  dataUntil: "2026-10-23",
  createdByName: "Camila",
  createdAt: "2026-10-23T15:00:00Z",
  decidedByName: null,
  decidedAt: null,
  decisionNote: null,
  lines: 2,
  exceedingLines: 1,
  ...over,
});

const detalle: PedidoDeAbastecimiento = {
  ...resumen(),
  note: null,
  dispatchedByName: null,
  dispatchedAt: null,
  dispatchNote: null,
  lines: [
    {
      productRef: "3",
      productName: "Chorizo",
      unit: "UNIDADES",
      onHand: 40,
      suggested: 90,
      requested: 90,
      maxAllowed: 60,
      exceedsMax: true,
      normalUntil: 117,
      exceedsSuggested: false,
      minimum: null,
      belowMinimum: false,
      justification: "Evento del sábado",
      usual: 30,
      usualAlert: "MUY_POR_ENCIMA",
      approved: null,
      approvalNote: null,
      dispatched: null,
    },
  ],
};

beforeEach(() => {
  // «Por despacho» lee esto al abrir; cada prueba pone lo que necesita.
  consolidado.mockResolvedValue({ ok: false, message: "sin consolidado" });
  bodega.mockResolvedValue({});
  ver.mockResolvedValue({ ok: true, datos: detalle });
  // jsdom no implementa el modal nativo.
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("ControlDePedidos", () => {
  it("lista los pedidos y dice cuantos esperan decision", () => {
    render(
      <ControlDePedidos businessId="b" pedidos={[resumen()]} puedeDecidir />,
    );
    verTodos();
    expect(screen.getByText(/^Pedido del/)).toBeTruthy();
    expect(
      within(screen.getByRole("list")).getByText("Por aprobar"),
    ).toBeTruthy();
    expect(screen.getByText(/1 pedido espera tu decisión/)).toBeTruthy();
  });

  it("sin pedidos explica de donde salen", () => {
    render(<ControlDePedidos businessId="b" pedidos={[]} puedeDecidir />);
    expect(
      screen.getByText(/Todavía no ha llegado ningún pedido/),
    ).toBeTruthy();
    expect(
      screen
        .getByRole("link", { name: /Ir a Abastecimiento/ })
        .getAttribute("href"),
    ).toBe("/abastecimiento");
    expect(
      screen.getByRole("link", { name: /demostración/ }).getAttribute("href"),
    ).toBe("/abastecimiento/demo");
  });

  it("muestra la justificacion y aprueba el pedido", async () => {
    ver.mockResolvedValue({ ok: true, datos: detalle });
    decidir.mockResolvedValue({
      ok: true,
      datos: { ...detalle, status: "APROBADO" },
    });
    render(
      <ControlDePedidos businessId="b" pedidos={[resumen()]} puedeDecidir />,
    );
    verTodos();
    fireEvent.click(screen.getByText(/^Pedido del/));
    await waitFor(() =>
      expect(screen.getByText("Evento del sábado")).toBeTruthy(),
    );
    expect(screen.getByText(/muy por encima · suele 30 und/)).toBeTruthy(); // ABA-15
    fireEvent.click(screen.getByRole("button", { name: "Aprobar pedido" }));
    await waitFor(() =>
      expect(decidir).toHaveBeenCalledWith("b", "p1", true, undefined, []),
    );
  });

  it("devolver exige el motivo", async () => {
    ver.mockResolvedValue({ ok: true, datos: detalle });
    render(
      <ControlDePedidos businessId="b" pedidos={[resumen()]} puedeDecidir />,
    );
    verTodos();
    fireEvent.click(screen.getByText(/^Pedido del/));
    await waitFor(() => screen.getByRole("button", { name: "Devolver" }));
    fireEvent.click(screen.getByRole("button", { name: "Devolver" }));
    const boton = screen.getByRole("button", {
      name: "Devolver pedido",
    }) as HTMLButtonElement;
    expect(boton.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("Motivo de la devolución"), {
      target: { value: "Falta el pollo" },
    });
    expect(boton.disabled).toBe(false);
  });

  it("quien no administra no ve los botones de decidir", async () => {
    ver.mockResolvedValue({ ok: true, datos: detalle });
    render(
      <ControlDePedidos
        businessId="b"
        pedidos={[resumen()]}
        puedeDecidir={false}
      />,
    );
    verTodos();
    fireEvent.click(screen.getByText(/^Pedido del/));
    await waitFor(() => screen.getByText("Evento del sábado"));
    expect(screen.queryByRole("button", { name: "Aprobar pedido" })).toBeNull();
  });

  it("ABA-11: compras cambia la cantidad de un insumo y aprueba con el ajuste y su nota", async () => {
    ver.mockResolvedValue({ ok: true, datos: detalle });
    decidir.mockResolvedValue({
      ok: true,
      datos: {
        ...detalle,
        status: "APROBADO",
        lines: [{ ...detalle.lines[0], approved: 70 }],
      },
    });
    render(
      <ControlDePedidos businessId="b" pedidos={[resumen()]} puedeDecidir />,
    );
    verTodos();
    fireEvent.click(screen.getByText(/^Pedido del/));
    const aprobar = await screen.findByLabelText("Aprobar de Chorizo");
    fireEvent.change(aprobar, { target: { value: "70" } });
    fireEvent.change(screen.getByLabelText("Por qué cambias Chorizo"), {
      target: { value: "No hay tanto" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Aprobar pedido" }));

    await waitFor(() =>
      expect(decidir).toHaveBeenCalledWith("b", "p1", true, undefined, [
        { productRef: "3", approved: 70, note: "No hay tanto" },
      ]),
    );
  });

  it("ABA-12: un pedido aprobado se despacha con lo que de verdad sale de la bodega", async () => {
    const aprobado = {
      ...detalle,
      status: "APROBADO" as const,
      lines: [{ ...detalle.lines[0], approved: 70 }],
    };
    ver.mockResolvedValue({ ok: true, datos: aprobado });
    despachar.mockResolvedValue({
      ok: true,
      datos: {
        ...aprobado,
        status: "DESPACHADO",
        lines: [{ ...aprobado.lines[0], dispatched: 50 }],
      },
    });
    render(
      <ControlDePedidos
        businessId="b"
        pedidos={[resumen({ status: "APROBADO" })]}
        puedeDecidir
      />,
    );
    verTodos();
    fireEvent.click(screen.getByText(/^Pedido del/));
    fireEvent.click(
      await screen.findByRole("button", { name: "Registrar despacho" }),
    );
    const campo = screen.getByLabelText(
      "Despachar de Chorizo",
    ) as HTMLInputElement;
    expect(campo.value).toBe("70"); // arranca en lo aprobado
    fireEvent.change(campo, { target: { value: "50" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar despacho" }));

    await waitFor(() =>
      expect(despachar).toHaveBeenCalledWith(
        "b",
        "p1",
        [{ productRef: "3", dispatched: 50 }],
        undefined,
      ),
    );
  });
  it("ABA-18: compras ve lo pedido antes de su fecha con la razon de la sede y decide no enviarlo aprobando 0", async () => {
    const conHipoclorito: PedidoDeAbastecimiento = {
      ...detalle,
      lines: [
        {
          ...detalle.lines[0]!,
          productRef: "m:hipo",
          productName: "Hipoclorito",
          unit: "Garrafa",
          onHand: 0,
          suggested: 0,
          requested: 1,
          maxAllowed: null,
          exceedsMax: false,
          normalUntil: null,
          justification: "Se regó una garrafa",
          usual: null,
          usualAlert: null,
          offSchedule: true,
          nextDelivery: "2026-11-30",
        },
      ],
    };
    ver.mockResolvedValue({ ok: true, datos: conHipoclorito });
    decidir.mockResolvedValue({ ok: true, datos: { ...conHipoclorito, status: "APROBADO" } });
    render(<ControlDePedidos businessId="b" pedidos={[resumen()]} puedeDecidir />);
    verTodos();
    fireEvent.click(screen.getByText(/^Pedido del/));
    await waitFor(() => expect(screen.getByText("Se regó una garrafa")).toBeTruthy());
    expect(screen.getByText(/Antes de su fecha: le toca el lunes, 30 de nov/)).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Aprobar de Hipoclorito"), { target: { value: "0" } });
    fireEvent.click(screen.getByRole("button", { name: "Aprobar pedido" }));
    await waitFor(() =>
      expect(decidir).toHaveBeenCalledWith("b", "p1", true, undefined, [
        { productRef: "m:hipo", approved: 0, note: null },
      ]),
    );
  });
});

describe("Compras · por despacho (mockup 3, 12 nov 2026)", () => {
  const florida = resumen({ id: "pf", sede: "31", sedeName: "Florida", lines: 1, orderDate: "2026-11-15" });
  const unicentro = resumen({ id: "pu", sede: "32", sedeName: "Unicentro", createdByName: "Jorge", lines: 1, orderDate: "2026-11-15" });
  const linea: Linea = { ...detalle.lines[0]!, productRef: "10", productName: "Solomito", unit: "Porción", maxAllowed: null, exceedsMax: false, justification: null, usual: null, usualAlert: null };
  const pedidoDe = (r: ResumenDelPedido, over: Partial<Linea>): PedidoDeAbastecimiento => ({
    ...detalle, ...r, lines: [{ ...linea, ...over }],
  });
  const detalles: Record<string, PedidoDeAbastecimiento> = {
    pf: pedidoDe(florida, { suggested: 30, requested: 30 }),
    pu: pedidoDe(unicentro, {
      suggested: 20, requested: 50, exceedsSuggested: true, usual: 22,
      justification: "evento en el centro comercial el sábado.",
    }),
  };
  const sumado = {
    ok: true,
    datos: {
      orderDate: "2026-11-15",
      sedes: [
        { sede: "31", sedeName: "Florida", pedidoId: "pf", status: "ENVIADO" },
        { sede: "32", sedeName: "Unicentro", pedidoId: "pu", status: "ENVIADO" },
      ],
      insumos: [
        {
          productRef: "10", productName: "Solomito", unit: "Porción", total: 80,
          porSede: [
            { sede: "31", sedeName: "Florida", requested: 30, pasaElMaximo: false },
            { sede: "32", sedeName: "Unicentro", requested: 50, pasaElMaximo: true },
          ],
          sedesConExceso: 1,
        },
        {
          productRef: "11", productName: "Punta de anca", unit: "Porción", total: 68,
          porSede: [{ sede: "31", sedeName: "Florida", requested: 68, pasaElMaximo: false }],
          sedesConExceso: 0,
        },
      ],
    },
  };

  beforeEach(() => {
    ver.mockImplementation(async (_n: string, id: string) => ({ ok: true, datos: detalles[id] }));
    consolidado.mockResolvedValue(sumado);
    bodega.mockResolvedValue({ "10": 64, "11": 300 });
    decidir.mockImplementation(async (_n: string, id: string) => ({
      ok: true, datos: { ...detalles[id]!, status: "APROBADO" },
    }));
  });

  const abrir = async (puedeDecidir = true) => {
    render(<ControlDePedidos businessId="b" pedidos={[florida, unicentro]} puedeDecidir={puedeDecidir} />);
    await screen.findByText("Unicentro · Solomito: pide 50, sugerido 20");
  };

  it("UXA-10/11: las sedes del despacho con sus alertas, y aprobar bloqueado hasta decidirlas", async () => {
    await abrir();
    expect(screen.getByRole("heading", { name: "Sedes de este despacho" })).toBeTruthy();
    expect(screen.getByText("1 insumos · confirmó Jorge")).toBeTruthy();
    expect(screen.getByText("1 alerta")).toBeTruthy();
    expect(screen.getByText("Sin alertas")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "1 alerta por decidir" })).toBeTruthy();
    expect(
      screen.getByText("Suele pedir 22. Razón de la sede: evento en el centro comercial el sábado."),
    ).toBeTruthy();
    expect(screen.getByText("Decide la alerta para poder aprobar.")).toBeTruthy();
    expect(
      (screen.getByRole("button", { name: "Aprobar y pasar a bodega" }) as HTMLButtonElement).disabled,
    ).toBe(true);
  });

  it("UXA-12: el consolidado muestra solo lo que falta en bodega, o todo", async () => {
    await abrir();
    const tabla = screen.getByRole("table");
    expect(within(tabla).getByText("Faltan 16")).toBeTruthy();
    expect(within(tabla).queryByText("Punta de anca")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Todo" }));
    expect(within(tabla).getByText("Punta de anca")).toBeTruthy();
    expect(within(tabla).getByText("Alcanza")).toBeTruthy();
    // Sin Unicentro en el despacho, la bodega alcanza y su alerta ya no cuenta.
    fireEvent.click(screen.getByRole("checkbox", { name: /Unicentro/ }));
    expect(within(tabla).queryByText("Faltan 16")).toBeNull();
    expect(screen.queryByRole("heading", { name: "1 alerta por decidir" })).toBeNull();
  });

  it("UXA-11/13: «Dejar en 20» y aprobar manda una decision por sede, con el ajuste", async () => {
    await abrir();
    fireEvent.click(screen.getByRole("button", { name: "Dejar en 20" }));
    expect(screen.getByText("Queda en 20")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Alertas decididas" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Aprobar y pasar a bodega" }));
    await waitFor(() => expect(decidir).toHaveBeenCalledTimes(2));
    expect(decidir).toHaveBeenCalledWith("b", "pf", true, undefined, []);
    expect(decidir).toHaveBeenCalledWith("b", "pu", true, undefined, [
      { productRef: "10", approved: 20, note: null },
    ]);
    await waitFor(() => expect(screen.getAllByText("Aprobado").length).toBe(2));
  });

  it("UXA-11: «Otra cantidad» solo recibe numeros", async () => {
    await abrir();
    fireEvent.click(screen.getByRole("button", { name: "Otra cantidad" }));
    const campo = screen.getByLabelText("Otra cantidad de Solomito para Unicentro") as HTMLInputElement;
    fireEvent.change(campo, { target: { value: "35 porciones" } });
    expect(campo.value).toBe("35");
    fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
    expect(screen.getByText("Queda en 35")).toBeTruthy();
  });

  it("UXA-12: «Aplicar reparto» ajusta las sedes a lo que hay en bodega", async () => {
    await abrir();
    expect(screen.getByText("Solomito: reparto sugerido, Florida 24 y Unicentro 40.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Aplicar reparto" }));
    expect(screen.getByText("Queda en 40")).toBeTruthy();
    // Ya no falta nada: se ve todo, y el solomito alcanza justo.
    expect(screen.queryByText("Faltan 16")).toBeNull();
    expect(screen.getAllByText("Alcanza").length).toBe(2);
    fireEvent.click(screen.getByRole("button", { name: "Aprobar y pasar a bodega" }));
    await waitFor(() => expect(decidir).toHaveBeenCalledTimes(2));
    const nota = "Reparto: la bodega no alcanza para todas las sedes";
    expect(decidir).toHaveBeenCalledWith("b", "pf", true, undefined, [
      { productRef: "10", approved: 24, note: nota },
    ]);
    expect(decidir).toHaveBeenCalledWith("b", "pu", true, undefined, [
      { productRef: "10", approved: 40, note: nota },
    ]);
  });

  it("UXA-13: si una sede falla, las demas se aprueban y esa dice por que", async () => {
    decidir.mockImplementation(async (_n: string, id: string) =>
      id === "pu"
        ? { ok: false, message: "El pedido cambió." }
        : { ok: true, datos: { ...detalles[id]!, status: "APROBADO" } },
    );
    await abrir();
    fireEvent.click(screen.getByRole("button", { name: "Aceptar 50" }));
    fireEvent.click(screen.getByRole("button", { name: "Aprobar y pasar a bodega" }));
    expect(await screen.findByText("No se aprobó: El pedido cambió.")).toBeTruthy();
    expect(screen.getByText("Se aprueba 1 sede.")).toBeTruthy();
  });

  it("ABA-18: un insumo pedido antes de su fecha se decide con «Enviar» o «No enviar»", async () => {
    detalles.pf = pedidoDe(florida, {
      productRef: "40", productName: "Hipoclorito", suggested: 0, requested: 1,
      offSchedule: true, nextDelivery: "2026-11-30", justification: "se regó una garrafa.",
    });
    await abrir();
    expect(screen.getByText("Florida · Hipoclorito fuera de su fecha")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Enviar 1" }));
    expect(screen.getByText("Se envía: 1")).toBeTruthy();
    fireEvent.click(
      screen.getByRole("button", { name: "Cambiar la decisión de Hipoclorito en Florida" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "No enviar" }));
    fireEvent.click(screen.getByRole("button", { name: "Aceptar 50" }));
    fireEvent.click(screen.getByRole("button", { name: "Aprobar y pasar a bodega" }));
    await waitFor(() =>
      expect(decidir).toHaveBeenCalledWith("b", "pf", true, undefined, [
        { productRef: "40", approved: 0, note: null },
      ]),
    );
  });

  it("quien no aprueba ve el despacho pero no decide", async () => {
    await abrir(false);
    expect((screen.getByRole("button", { name: "Aceptar 50" }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText("Solo quien administra el negocio aprueba los pedidos.")).toBeTruthy();
  });
});

describe("Tarea 7: estados del pedido para el traslado (13 nov 2026)", () => {
  const abrir = async (p: PedidoDeAbastecimiento) => {
    ver.mockResolvedValue({ ok: true, datos: p });
    render(
      <ControlDePedidos businessId="b" pedidos={[resumen({ status: p.status })]} puedeDecidir />,
    );
    verTodos();
    fireEvent.click(screen.getByText(/^Pedido del/));
    await screen.findByLabelText("Camino del traslado");
  };

  it("aprobado: guarda el traslado con el número del POS, sin letras", async () => {
    const aprobado = { ...detalle, status: "APROBADO" as const };
    paso.mockResolvedValue({
      ok: true,
      datos: { ...aprobado, status: "TRASLADO_GUARDADO", transferNumber: "24638" },
    });
    await abrir(aprobado);
    const campo = screen.getByLabelText("Número del traslado del POS") as HTMLInputElement;
    const guardar = screen.getByRole("button", { name: "Guardar traslado" });
    expect((guardar as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(campo, { target: { value: "BOD 24.638x" } });
    expect(campo.value).toBe("24.638");
    fireEvent.click(guardar);
    await waitFor(() =>
      expect(paso).toHaveBeenCalledWith("b", "p1", "TRASLADO_GUARDADO", "24.638", undefined),
    );
    expect(await screen.findByText("Traslado del POS N.º 24638")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Marcar alistado" })).toBeTruthy();
  });

  it("con el traslado guardado se alista, y despachado se marca recibido; la bitácora dice quién y cuándo", async () => {
    const guardado: PedidoDeAbastecimiento = {
      ...detalle,
      status: "TRASLADO_GUARDADO",
      transferNumber: "24638",
      log: [
        { status: "ENVIADO", transferNumber: null, note: null, byName: "Camila", at: "2026-11-12T15:00:00Z" },
        { status: "APROBADO", transferNumber: null, note: null, byName: "Compras", at: "2026-11-12T16:00:00Z" },
        { status: "TRASLADO_GUARDADO", transferNumber: "24638", note: null, byName: "Auxiliar", at: "2026-11-12T17:00:00Z" },
      ],
    };
    paso.mockResolvedValue({ ok: true, datos: { ...guardado, status: "ALISTADO" } });
    await abrir(guardado);
    const bitacora = screen.getByRole("heading", { name: "Bitácora" }).parentElement!;
    expect(within(bitacora).getByText("N.º 24638")).toBeTruthy();
    expect(within(bitacora).getByText(/Auxiliar/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Registrar despacho" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Marcar alistado" }));
    await waitFor(() => expect(paso).toHaveBeenCalledWith("b", "p1", "ALISTADO", undefined, undefined));
    cleanup();

    paso.mockResolvedValue({ ok: true, datos: { ...guardado, status: "RECIBIDO" } });
    await abrir({ ...guardado, status: "DESPACHADO" });
    expect(screen.queryByRole("button", { name: "Registrar despacho" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Marcar recibido" }));
    await waitFor(() => expect(paso).toHaveBeenCalledWith("b", "p1", "RECIBIDO", undefined, undefined));
  });
});

describe("Consolidado como el Excel (11 nov 2026)", () => {
  it("por sede, Compras | Bodega | Trasladable con la conversión del maestro, agrupado por sección", async () => {
    consolidado.mockResolvedValue({
      ok: true,
      datos: {
        orderDate: "2026-10-25",
        sedes: [
          { sede: "1", sedeName: "VIVA", pedidoId: "a", status: "ENVIADO" },
          { sede: "2", sedeName: "SANTAFE", pedidoId: "b", status: "APROBADO" },
        ],
        insumos: [
          {
            productRef: "11", productName: "Papas a la Francesa * 20 porciones", unit: "Porción", total: 60,
            porSede: [
              { sede: "1", sedeName: "VIVA", requested: 40, pasaElMaximo: false },
              { sede: "2", sedeName: "SANTAFE", requested: 20, pasaElMaximo: false },
            ],
            sedesConExceso: 0, modalidad: "KARDEX", origen: "PLANTA", unidadBodega: "Paquete", factor: 20,
            seccion: "Acompañantes", orden: 1003, unidadCompra: "Paquete", compraEnBodega: true,
          },
          {
            productRef: "10", productName: "Solomito 250gr * 5 Uni", unit: "Unidad", total: 7,
            porSede: [{ sede: "1", sedeName: "VIVA", requested: 7, pasaElMaximo: false }],
            sedesConExceso: 0, modalidad: "KARDEX", origen: "PLANTA", unidadBodega: "Paquete", factor: 5,
            seccion: "Carne res", orden: 1017, unidadCompra: "Unidad", compraEnBodega: false,
          },
        ],
      },
    });
    bodega.mockResolvedValue({});
    render(
      <ControlDePedidos businessId="b" pedidos={[resumen({ orderDate: "2026-10-25" })]} puedeDecidir />,
    );
    fireEvent.click(screen.getByRole("tab", { name: "Consolidado para la bodega" }));

    const papas = (await screen.findByText("Papas a la Francesa * 20 porciones")).closest("tr")!;
    // VIVA: 2 paquetes, 2 paquetes, 40 porciones · SANTAFE: 1, 1, 20 · Total: 3, 3, 60
    expect(within(papas).getAllByRole("cell").slice(1, 10).map((c) => c.textContent)).toEqual([
      "2Paquete", "2Paquete", "40Porción", "1Paquete", "1Paquete", "20Porción", "3Paquete", "3Paquete", "60Porción",
    ]);
    const solomito = screen.getByText("Solomito 250gr * 5 Uni").closest("tr")!;
    expect(within(solomito).getAllByRole("cell").slice(1, 4).map((c) => c.textContent)).toEqual([
      "7Unidad", "2Paquete", "7Unidad",
    ]);
    expect(screen.getByText("Acompañantes")).toBeTruthy();
    expect(screen.getByText("Carne res")).toBeTruthy();
    expect(screen.getByRole("button", { name: /Descargar \(Excel\)/ })).toBeTruthy();
  });
});
