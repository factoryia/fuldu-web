import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import type { Customer, CustomerTypeAssignment } from "@/types";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/lib/toast", () => ({ toast: vi.fn() }));

const acciones = vi.hoisted(() => ({
  crearClienteAction: vi.fn(),
  editarClienteAction: vi.fn(),
  historialDeTipoAction: vi.fn(),
  pedidosDelClienteAction: vi.fn(),
  detalleDeSugerenciaAction: vi.fn(),
  aprobarSugerenciaAction: vi.fn(),
  rechazarSugerenciaAction: vi.fn(),
  listarSugerenciasAction: vi.fn(),
  datosComercialesAction: vi.fn(),
}));
vi.mock("@/lib/actions/clientes", () => acciones);

const { ClienteDialog } = await import("./cliente-dialog");

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
});

// La ficha de un cliente guardado consulta lo que compartio tras una compra mayorista (Fase 3 del programa
// mayorista abierto). Por defecto no hay nada, y la seccion no aparece.
beforeEach(() => {
  acciones.datosComercialesAction.mockResolvedValue({ ok: true, valor: [] });
});

afterEach(() => {
  cleanup();
  Object.values(acciones).forEach((f) => f.mockReset());
});

const ANA = {
  id: "c-1",
  name: "Ana",
  phone: "573001234567",
  email: null,
  document: null,
  address: null,
  city: null,
  type: { id: "t-1", name: "Mayorista" },
} as unknown as Customer;

const HISTORIAL: CustomerTypeAssignment[] = [
  {
    id: "a-2",
    from: { id: "t-2", name: "Detal" },
    to: { id: "t-1", name: "Mayorista" },
    origin: "MANUAL",
    status: "APPLIED",
    reason: null,
    decidedById: "u-1",
    decidedByName: "Laura Admin",
    createdAt: "2026-11-20T15:00:00Z",
    decidedAt: "2026-11-20T15:00:00Z",
  },
  {
    id: "a-1",
    from: null,
    to: { id: "t-2", name: "Detal" },
    origin: "IMPORT",
    status: "APPLIED",
    reason: null,
    decidedById: "u-1",
    decidedByName: null,
    createdAt: "2026-11-18T15:00:00Z",
    decidedAt: "2026-11-18T15:00:00Z",
  },
];

function abrir(cliente: Customer | null, verHistorial: boolean) {
  return render(
    <ClienteDialog
      businessId="b-1"
      cliente={cliente}
      tipos={[]}
      ciudades={[]}
      verHistorial={verHistorial}
      onClose={() => {}}
    />,
  );
}

describe("ClienteDialog: historial del tipo", () => {
  it("muestra las decisiones reales, de la mas reciente a la mas vieja, con via y persona", async () => {
    acciones.historialDeTipoAction.mockResolvedValue({ ok: true, valor: HISTORIAL });
    abrir(ANA, true);

    expect(await screen.findByText("Detal → Mayorista")).toBeTruthy();
    expect(screen.getByText("Sin tipo → Detal")).toBeTruthy();
    expect(screen.getByText("Asignacion manual")).toBeTruthy();
    expect(screen.getByText("Importacion de Excel")).toBeTruthy();
    expect(screen.getByText(/por Laura Admin/)).toBeTruthy();
    expect(screen.getByText("20/11/2026")).toBeTruthy();
    const items = screen.getAllByRole("listitem");
    expect(items[0].textContent).toContain("Detal → Mayorista");
    expect(acciones.historialDeTipoAction).toHaveBeenCalledWith("b-1", "c-1");
  });

  it("es de solo lectura: no hay botones para cambiar ni borrar lo registrado", async () => {
    acciones.historialDeTipoAction.mockResolvedValue({ ok: true, valor: HISTORIAL });
    abrir(ANA, true);

    const seccion = await screen.findByRole("region", { name: "Historial del tipo de cliente" });
    expect(seccion.querySelectorAll("button, input, select, textarea").length).toBe(0);
  });

  it("sin cambios registrados lo dice, sin inventar historia anterior", async () => {
    acciones.historialDeTipoAction.mockResolvedValue({ ok: true, valor: [] });
    abrir(ANA, true);

    expect(await screen.findByText(/Sin cambios de tipo registrados/)).toBeTruthy();
  });

  it("si no se pudo cargar, dice por que", async () => {
    acciones.historialDeTipoAction.mockResolvedValue({ ok: false, mensaje: "No se pudo cargar el historial." });
    abrir(ANA, true);

    expect(await screen.findByText("No se pudo cargar el historial.")).toBeTruthy();
  });

  it("sin permiso de ver clientes, o con un cliente nuevo, no se pide ni se muestra", () => {
    abrir(ANA, false);
    abrir(null, true);

    expect(screen.queryByText("Historial del tipo de cliente")).toBeNull();
    expect(acciones.historialDeTipoAction).not.toHaveBeenCalled();
  });

  it("una sugerencia de la IA pendiente muestra motivo y evidencia, y se revisa desde la ficha", async () => {
    const pendiente: CustomerTypeAssignment = {
      id: "s-1",
      from: { id: "t-1", name: "Mayorista" },
      to: { id: "t-2", name: "Detal" },
      origin: "AI",
      status: "PROPOSED",
      reason: "Compra para regalar a su familia.",
      decidedById: null,
      decidedByName: null,
      createdAt: "2026-11-21T10:00:00Z",
      decidedAt: null,
      evidence: "es un regalo para mi mama",
      decisionNote: null,
      requiresVerification: false,
      verificationConfirmed: null,
    };
    acciones.historialDeTipoAction.mockResolvedValue({ ok: true, valor: [pendiente, ...HISTORIAL] });
    acciones.detalleDeSugerenciaAction.mockResolvedValue({ ok: false, mensaje: "No se pudo cargar la sugerencia." });
    render(
      <ClienteDialog
        businessId="b-1"
        cliente={ANA}
        tipos={[]}
        ciudades={[]}
        verHistorial
        permisosDeSugerencias={{ decidir: true, registrar: true }}
        onClose={() => {}}
      />,
    );

    expect(await screen.findByText("Sugerencia de la IA (pendiente)")).toBeTruthy();
    expect(screen.getByText(/es un regalo para mi mama/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Revisar sugerencia" }));
    expect(await screen.findByText("No se pudo cargar la sugerencia.")).toBeTruthy();
    expect(acciones.detalleDeSugerenciaAction).toHaveBeenCalledWith("b-1", "s-1");
  });
});

/** Los pedidos vinculados al cliente (V295): solo con GET_PEDIDOS y solo los vinculados. */
describe("ClienteDialog: pedidos vinculados", () => {
  const PEDIDO = {
    id: "o-1",
    number: 12,
    numeroLegible: "P-0012",
    publicToken: "t",
    status: "PAID",
    paymentMethod: "WHATSAPP",
    customer: { name: "Ana", phone: "573001234567", email: null, address: null, notes: null },
    items: [],
    subtotalCents: 85_000_000,
    totalCents: 85_000_000,
    currency: "COP",
    providerReference: null,
    providerTransactionId: null,
    paidAt: "2026-11-20T15:00:00Z",
    createdAt: "2026-11-20T15:00:00Z",
    updatedAt: "2026-11-20T15:00:00Z",
    origin: "CHAT",
    conversationId: "conv",
    sourceChannel: "META",
  };

  function abrirConPedidos(verPedidos: boolean) {
    render(
      <ClienteDialog
        businessId="b-1"
        cliente={ANA}
        tipos={[]}
        ciudades={[]}
        verPedidos={verPedidos}
        onClose={() => {}}
      />,
    );
  }

  it("lista los vinculados con numero, origen, total y estado", async () => {
    acciones.pedidosDelClienteAction.mockResolvedValue({ ok: true, valor: [PEDIDO] });
    abrirConPedidos(true);
    expect(await screen.findByText("P-0012")).toBeTruthy();
    expect(screen.getByText(/Chat de WhatsApp con el agente/)).toBeTruthy();
    expect(screen.getByText(/Pagado/)).toBeTruthy();
    expect(acciones.pedidosDelClienteAction).toHaveBeenCalledWith("b-1", "c-1");
  });

  it("sin vinculados lo dice; sin permiso no se pide", async () => {
    acciones.pedidosDelClienteAction.mockResolvedValue({ ok: true, valor: [] });
    abrirConPedidos(true);
    expect(await screen.findByText(/Ningun pedido vinculado todavia/)).toBeTruthy();
    cleanup();
    acciones.pedidosDelClienteAction.mockReset();
    abrirConPedidos(false);
    expect(acciones.pedidosDelClienteAction).not.toHaveBeenCalled();
  });
});

describe("ClienteDialog: datos comerciales compartidos", () => {
  it("muestra lo que el cliente compartio tras una compra mayorista, solo para leer", async () => {
    acciones.historialDeTipoAction.mockResolvedValue({ ok: true, valor: [] });
    acciones.datosComercialesAction.mockResolvedValue({
      ok: true,
      valor: [
        {
          orderId: "p-1",
          email: "compras@ejemplo.test",
          document: "900123456-7",
          legalName: null,
          alternateContact: null,
          rutMentionedAt: null,
          updatedAt: "2026-12-01T15:00:00Z",
        },
      ],
    });
    abrir(ANA, true);

    const seccion = await screen.findByRole("region", { name: "Datos comerciales compartidos" });
    expect(seccion.textContent).toContain("compras@ejemplo.test");
    expect(seccion.textContent).toContain("900123456-7");
    expect(seccion.querySelectorAll("button, input, select, textarea").length).toBe(0);
    expect(acciones.datosComercialesAction).toHaveBeenCalledWith("b-1", "c-1");
  });

  it("sin nada compartido la seccion no existe, y sin permiso ni siquiera se consulta", async () => {
    acciones.historialDeTipoAction.mockResolvedValue({ ok: true, valor: [] });
    abrir(ANA, true);
    expect(await screen.findByText(/Sin cambios de tipo registrados/)).toBeTruthy();
    expect(screen.queryByRole("region", { name: "Datos comerciales compartidos" })).toBeNull();

    cleanup();
    acciones.datosComercialesAction.mockClear();
    abrir(ANA, false);
    expect(acciones.datosComercialesAction).not.toHaveBeenCalled();
  });
});
