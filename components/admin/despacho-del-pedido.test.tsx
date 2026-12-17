import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi, beforeEach } from "vitest";

import type { DespachoDelPedido } from "@/lib/admin/despacho-del-pedido";
import type { Order } from "@/types";

const leer = vi.fn();
vi.mock("@/lib/actions/despacho-del-pedido", () => ({
  despachoDelPedidoAction: (...a: unknown[]) => leer(...a),
  aceptarDespachoAction: vi.fn(),
  confirmarDespachoAction: vi.fn(),
  decidirDespachoAction: vi.fn(),
  iniciarPreparacionAction: vi.fn(),
  modalidadDePagoAction: vi.fn(),
  recalcularDespachoAction: vi.fn(),
  registrarDevolucionAction: vi.fn(),
  registrarEntregaAction: vi.fn(),
  resolverLuciaAction: vi.fn(),
  reintentarLuciaDelDespachoAction: vi.fn(),
}));
vi.mock("@/lib/toast", () => ({ toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }) }));

const { DespachoDelPedidoSeccion } = await import("./despacho-del-pedido");

const pedido = { id: "o1", status: "PENDING", updatedAt: "2026-12-02T10:00:00Z" } as unknown as Order;

function vista(parcial: Partial<DespachoDelPedido>): DespachoDelPedido {
  return {
    orderId: "o1",
    operando: true,
    modalidad: "CONTRA_ENTREGA",
    estado: "CONFIRMADA",
    version: 2,
    destino: "Villavicencio, Meta",
    regla: "Villavicencio, Meta",
    politica: "CONSOLIDAR_PRIMERO",
    cobertura: "COMPLETA",
    explicacion: "Regla: Villavicencio, Meta",
    generadaEn: null,
    confirmadaEn: null,
    preparacionEn: null,
    despachadaEn: null,
    conFaltantes: false,
    incidencia: null,
    devolucionPendiente: false,
    variasUbicaciones: true,
    dividirUnidades: true,
    productos: [
      {
        producto: "p1",
        titulo: "Crema hidratante",
        sku: "CR",
        solicitado: 3,
        asignado: 3,
        pendiente: 0,
        motivo: null,
        kit: false,
        tomas: [{ ubicacion: "u1", nombre: "Principal", cantidad: 3 }],
        existencias: [{ ubicacion: "u1", nombre: "Principal", cantidad: 8, elegible: true }],
      },
    ],
    porUbicacion: [{ ubicacion: "u1", nombre: "Principal", unidades: 3 }],
    ubicaciones: [],
    lucia: {
      conectado: true,
      estado: "NO_APLICA_TODAVIA",
      momento: "se registra al confirmar la salida de la mercancia",
      sucursal: 41,
      bloqueo: null,
      consecutivo: null,
      error: null,
      anulacionPendiente: false,
      aviso: null,
      manual: false,
    },
    financiero: "PENDIENTE_DE_PAGO",
    unidadesAseguradas: false,
    sugerenciaDeModalidad: null,
    acciones: ["MODIFICAR", "CONFIRMAR", "INICIAR_PREPARACION"],
    ...parcial,
  };
}

describe("Asignacion de inventario y despacho", () => {
  beforeEach(() => leer.mockReset());
  afterEach(cleanup);

  it("un negocio sin el motor no ve la seccion (AC-19)", async () => {
    leer.mockResolvedValue({ ok: true, despacho: vista({ operando: false, estado: "PENDIENTE", acciones: [] }) });
    const { container } = render(
      <DespachoDelPedidoSeccion businessId="b1" pedido={pedido} puede={{ decidir: true, operar: true }} />,
    );
    await waitFor(() => expect(leer).toHaveBeenCalled());
    expect(container.textContent).toBe("");
  });

  it("muestra de donde sale cada producto, la modalidad, el estado financiero aparte y lo que sigue", async () => {
    leer.mockResolvedValue({ ok: true, despacho: vista({}) });
    render(<DespachoDelPedidoSeccion businessId="b1" pedido={pedido} puede={{ decidir: true, operar: true }} />);
    expect(await screen.findByText("Asignacion de inventario y despacho")).toBeTruthy();
    expect(screen.getByText("3 de Principal")).toBeTruthy();
    expect(screen.getByText("Contra entrega")).toBeTruthy();
    expect(screen.getByText("Pendiente de pago")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Iniciar preparacion" })).toBeTruthy();
    expect(screen.getByText(/se registra al confirmar la salida/)).toBeTruthy();
  });

  it("sin permiso de pedidos no ofrece cambiar ni preparar (el backend tambien lo frena)", async () => {
    leer.mockResolvedValue({ ok: true, despacho: vista({}) });
    render(<DespachoDelPedidoSeccion businessId="b1" pedido={pedido} puede={{ decidir: false, operar: false }} />);
    await screen.findByText("Asignacion de inventario y despacho");
    expect(screen.queryByRole("button", { name: "Modificar" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Iniciar preparacion" })).toBeNull();
  });

  it("dos sucursales de Lucia: se ve el motivo y no se presenta como registrado (AC-15)", async () => {
    leer.mockResolvedValue({
      ok: true,
      despacho: vista({
        estado: "DESPACHADA",
        acciones: ["REINTENTAR_LUCIA"],
        lucia: {
          conectado: true,
          estado: "BLOQUEADO",
          momento: "se registra al confirmar la salida de la mercancia",
          sucursal: null,
          bloqueo: "La mercancia sale de 2 sucursales de Lucia",
          consecutivo: null,
          error: null,
          anulacionPendiente: false,
          aviso: null,
          manual: false,
        },
      }),
    });
    render(<DespachoDelPedidoSeccion businessId="b1" pedido={pedido} puede={{ decidir: true, operar: true }} />);
    expect(await screen.findByText("Requiere definicion")).toBeTruthy();
    expect(screen.getByText(/2 sucursales de Lucia/)).toBeTruthy();
  });

  it("CT-03: incierto en Lucia: lo dice, no ofrece reintentar y deja resolverlo a mano", async () => {
    leer.mockResolvedValue({
      ok: true,
      despacho: vista({
        estado: "DESPACHADA",
        acciones: ["RESOLVER_LUCIA", "REGISTRAR_ENTREGA"],
        lucia: {
          conectado: true,
          estado: "INCIERTO",
          momento: "se registra al confirmar la salida de la mercancia",
          sucursal: 41,
          bloqueo: null,
          consecutivo: null,
          error: "timeout",
          anulacionPendiente: false,
          aviso: null,
          manual: false,
        },
      }),
    });
    render(<DespachoDelPedidoSeccion businessId="b1" pedido={pedido} puede={{ decidir: true, operar: true }} />);
    expect(await screen.findByText("Por conciliar")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Reintentar en Lucia" })).toBeNull();
    expect(screen.getByRole("button", { name: "Si esta en Lucia" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Registrar entrega" })).toBeTruthy();
  });
});
