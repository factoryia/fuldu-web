import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import type { CustomerType, CustomerTypeSuggestion, CustomerTypeSuggestionDetail } from "@/types";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
const toast = vi.hoisted(() => vi.fn());
vi.mock("@/lib/toast", () => ({ toast }));

// Las acciones son de servidor: se sustituyen por dobles.
const acciones = vi.hoisted(() => ({
  listarSugerenciasAction: vi.fn(),
  detalleDeSugerenciaAction: vi.fn(),
  aprobarSugerenciaAction: vi.fn(),
  rechazarSugerenciaAction: vi.fn(),
}));
vi.mock("@/lib/actions/clientes", () => acciones);

const { DetalleDeSugerencia, SugerenciasDeTipoDialog } = await import("./sugerencias-de-tipo-dialog");

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
});

afterEach(() => {
  cleanup();
  Object.values(acciones).forEach((f) => f.mockReset());
  toast.mockReset();
  refresh.mockReset();
});

const NEGOCIO = "b-1";
const TODO = { decidir: true, registrar: true };
const TIPOS: CustomerType[] = [
  { id: "t-may", name: "Mayorista", customers: 2, createdAt: "2026-11-01T00:00:00Z", mode: "SUGGEST" },
  { id: "t-det", name: "Detal", customers: 9, createdAt: "2026-11-01T00:00:00Z", mode: "SUGGEST" },
];

function sugerencia(cambios: Partial<CustomerTypeSuggestion> = {}): CustomerTypeSuggestion {
  return {
    id: "s-1",
    status: "PROPOSED",
    customerId: "c-1",
    customerName: "Laura Gomez",
    contactName: "Laura",
    contactPhone: "573001112233",
    suggestedType: { id: "t-may", name: "Mayorista" },
    previousType: null,
    currentType: null,
    reason: "Dice que revende en su tienda de Neiva.",
    evidence: "tengo una tienda en Neiva y revendo sus productos",
    evidenceAt: "2026-11-18T15:00:00Z",
    conversationId: "conv-1",
    requiresVerification: false,
    registersCustomer: false,
    obsolete: null,
    createdAt: "2026-11-18T15:10:00Z",
    decidedAt: null,
    decidedByName: null,
    decisionNote: null,
    verificationConfirmed: null,
    ...cambios,
  };
}

function detalle(s: CustomerTypeSuggestion, beneficios: string[] = []) {
  const valor: CustomerTypeSuggestionDetail = { suggestion: s, benefits: beneficios };
  acciones.detalleDeSugerenciaAction.mockResolvedValue({ ok: true, valor });
}

function verDetalle(permisos = TODO) {
  return render(<DetalleDeSugerencia businessId={NEGOCIO} sugerenciaId="s-1" permisos={permisos} />);
}

describe("Sugerencias de clasificacion: la lista", () => {
  it("lista las pendientes con contacto, tipo sugerido, motivo, estado y cuantas hay", async () => {
    acciones.listarSugerenciasAction.mockResolvedValue({
      ok: true,
      valor: { items: [sugerencia()], total: 1, page: 1, size: 25, pending: 1 },
    });

    render(<SugerenciasDeTipoDialog businessId={NEGOCIO} tipos={TIPOS} permisos={TODO} onClose={() => {}} />);

    expect(await screen.findByText("Laura Gomez")).toBeTruthy();
    expect(screen.getAllByText("Mayorista").some((e) => e.closest("li"))).toBe(true);
    expect(screen.getByText("Dice que revende en su tienda de Neiva.")).toBeTruthy();
    expect(screen.getByText("Pendiente")).toBeTruthy();
    expect(screen.getByText("1 pendiente")).toBeTruthy();
    expect(acciones.listarSugerenciasAction).toHaveBeenCalledWith(NEGOCIO, { estado: "PROPOSED", tipoId: "", pagina: 1 });
  });

  it("filtra por estado y por tipo sugerido", async () => {
    acciones.listarSugerenciasAction.mockResolvedValue({
      ok: true,
      valor: { items: [], total: 0, page: 1, size: 25, pending: 0 },
    });
    render(<SugerenciasDeTipoDialog businessId={NEGOCIO} tipos={TIPOS} permisos={TODO} onClose={() => {}} />);
    await screen.findByText(/No hay sugerencias pendientes/);

    fireEvent.change(screen.getByLabelText("Estado"), { target: { value: "REJECTED" } });
    await waitFor(() =>
      expect(acciones.listarSugerenciasAction).toHaveBeenLastCalledWith(NEGOCIO, {
        estado: "REJECTED",
        tipoId: "",
        pagina: 1,
      }),
    );
    fireEvent.change(screen.getByLabelText("Tipo sugerido"), { target: { value: "t-det" } });
    await waitFor(() =>
      expect(acciones.listarSugerenciasAction).toHaveBeenLastCalledWith(NEGOCIO, {
        estado: "REJECTED",
        tipoId: "t-det",
        pagina: 1,
      }),
    );
  });

  it("una pendiente que ya no vale se ve como Obsoleta; si la lista falla, se dice", async () => {
    acciones.listarSugerenciasAction.mockResolvedValueOnce({
      ok: true,
      valor: {
        items: [sugerencia({ obsolete: "El tipo del cliente cambio despues de la sugerencia." })],
        total: 1,
        page: 1,
        size: 25,
        pending: 1,
      },
    });
    render(<SugerenciasDeTipoDialog businessId={NEGOCIO} tipos={TIPOS} permisos={TODO} onClose={() => {}} />);
    expect(await screen.findByText("Obsoleta")).toBeTruthy();

    cleanup();
    acciones.listarSugerenciasAction.mockResolvedValue({ ok: false, mensaje: "No se pudieron cargar las sugerencias." });
    render(<SugerenciasDeTipoDialog businessId={NEGOCIO} tipos={TIPOS} permisos={TODO} onClose={() => {}} />);
    expect(await screen.findByText("No se pudieron cargar las sugerencias.")).toBeTruthy();
  });
});

describe("Sugerencias de clasificacion: apagada por la plataforma", () => {
  it("avisa que no llegan nuevas y deja revisar las que hay", async () => {
    acciones.listarSugerenciasAction.mockResolvedValue({
      ok: true,
      valor: { items: [sugerencia()], total: 1, page: 1, size: 25, pending: 1, enabled: false },
    });
    render(<SugerenciasDeTipoDialog businessId={NEGOCIO} tipos={TIPOS} permisos={TODO} onClose={() => {}} />);
    expect(await screen.findByText(/no llegaran sugerencias nuevas/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Revisar" })).toBeTruthy();
  });
});

describe("Sugerencias de clasificacion: revisar una", () => {
  it("muestra motivo y evidencia, y aprobar manda la decision y recarga", async () => {
    detalle(sugerencia());
    acciones.aprobarSugerenciaAction.mockResolvedValue({ ok: true, valor: { customerId: "c-1", customerCreated: false } });
    verDetalle();

    expect(await screen.findByText(/tengo una tienda en Neiva y revendo sus productos/)).toBeTruthy();
    expect(screen.getByText("Dice que revende en su tienda de Neiva.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Aprobar clasificacion/ }));

    await waitFor(() =>
      expect(acciones.aprobarSugerenciaAction).toHaveBeenCalledWith(NEGOCIO, "s-1", {
        verificacionConfirmada: false,
        nombreDelCliente: null,
      }),
    );
    await waitFor(() => expect(acciones.detalleDeSugerenciaAction).toHaveBeenCalledTimes(2));
    expect(refresh).toHaveBeenCalled();
  });

  it("si exige verificacion no se aprueba hasta confirmarla, y la confirmacion viaja", async () => {
    detalle(sugerencia({ requiresVerification: true }));
    acciones.aprobarSugerenciaAction.mockResolvedValue({ ok: true, valor: { customerId: "c-1", customerCreated: false } });
    verDetalle();

    const aprobar = (await screen.findByRole("button", { name: /Aprobar clasificacion/ })) as HTMLButtonElement;
    expect(screen.getByText("Requiere verificacion comercial")).toBeTruthy();
    expect(aprobar.disabled).toBe(true);

    fireEvent.click(screen.getByRole("checkbox", { name: /un responsable verifico la autorizacion/ }));
    expect(aprobar.disabled).toBe(false);
    fireEvent.click(aprobar);

    await waitFor(() =>
      expect(acciones.aprobarSugerenciaAction).toHaveBeenCalledWith(NEGOCIO, "s-1", {
        verificacionConfirmada: true,
        nombreDelCliente: null,
      }),
    );
  });

  it("avisa de los beneficios comerciales que daria el tipo", async () => {
    detalle(sugerencia(), ["Precio mayorista 20%", "Envio gratis mayoristas"]);
    verDetalle();
    expect(await screen.findByText(/Precio mayorista 20%, Envio gratis mayoristas/)).toBeTruthy();
  });

  it("un contacto sin registrar se registra al aprobar, con el nombre que se escriba", async () => {
    detalle(sugerencia({ customerId: null, customerName: null, registersCustomer: true }));
    acciones.aprobarSugerenciaAction.mockResolvedValue({ ok: true, valor: { customerId: "c-9", customerCreated: true } });
    verDetalle();

    const nombre = (await screen.findByLabelText("Nombre con que se registra")) as HTMLInputElement;
    expect(nombre.value).toBe("Laura");
    fireEvent.change(nombre, { target: { value: "Laura Gomez" } });
    fireEvent.click(screen.getByRole("button", { name: /Aprobar clasificacion/ }));

    await waitFor(() =>
      expect(acciones.aprobarSugerenciaAction).toHaveBeenCalledWith(NEGOCIO, "s-1", {
        verificacionConfirmada: false,
        nombreDelCliente: "Laura Gomez",
      }),
    );
    expect(toast).toHaveBeenCalledWith(expect.stringContaining("quedo registrado"), "success");
  });

  it("sin permiso de crear clientes no se puede aprobar la de un contacto sin registrar", async () => {
    detalle(sugerencia({ customerId: null, registersCustomer: true }));
    verDetalle({ decidir: true, registrar: false });
    const aprobar = (await screen.findByRole("button", { name: /Aprobar clasificacion/ })) as HTMLButtonElement;
    expect(aprobar.disabled).toBe(true);
    expect(screen.getByText(/hace falta poder crear clientes/)).toBeTruthy();
  });

  it("rechazar con nota", async () => {
    detalle(sugerencia());
    acciones.rechazarSugerenciaAction.mockResolvedValue({ ok: true, valor: null });
    verDetalle();

    fireEvent.click(await screen.findByRole("button", { name: "Rechazar sugerencia" }));
    fireEvent.change(screen.getByLabelText(/Por que la rechazas/), { target: { value: "Compra para su casa" } });
    fireEvent.click(screen.getByRole("button", { name: "Confirmar rechazo" }));

    await waitFor(() =>
      expect(acciones.rechazarSugerenciaAction).toHaveBeenCalledWith(NEGOCIO, "s-1", "Compra para su casa"),
    );
    expect(toast).toHaveBeenCalledWith("Sugerencia rechazada. El tipo no cambio.", "success");
  });

  it("una obsoleta no se puede aprobar, pero si rechazar", async () => {
    detalle(sugerencia({ obsolete: "El tipo del cliente cambio despues de la sugerencia." }));
    verDetalle();
    expect(await screen.findByText("Esta sugerencia ya no se puede aprobar")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Aprobar clasificacion/ })).toBeNull();
    expect(screen.getByRole("button", { name: "Rechazar sugerencia" })).toBeTruthy();
  });

  it("si el servidor no la aprueba, dice por que y recarga como quedo", async () => {
    detalle(sugerencia());
    acciones.aprobarSugerenciaAction.mockResolvedValue({
      ok: false,
      mensaje: "La sugerencia ya no vale y se retiro: El cliente ya tiene ese tipo.",
    });
    verDetalle();
    fireEvent.click(await screen.findByRole("button", { name: /Aprobar clasificacion/ }));
    expect(await screen.findByText(/ya no vale y se retiro/)).toBeTruthy();
    expect(acciones.detalleDeSugerenciaAction).toHaveBeenCalledTimes(2);
  });

  it("sin permiso de modificar clientes se ve, sin botones; una decidida dice quien y cuando", async () => {
    detalle(
      sugerencia({
        status: "APPLIED",
        decidedAt: "2026-11-18T16:00:00Z",
        decidedByName: "Ana Admin",
        verificationConfirmed: true,
      }),
    );
    verDetalle({ decidir: false, registrar: false });
    expect(await screen.findByText("Aprobada")).toBeTruthy();
    expect(screen.getByText(/por Ana Admin/)).toBeTruthy();
    expect(screen.getByText(/confirmo que un responsable verifico/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Aprobar/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /Rechazar/ })).toBeNull();
  });
});
