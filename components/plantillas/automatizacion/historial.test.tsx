import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { AutomationSendRow, ContactExclusionRow } from "@/types";

// Las acciones son de servidor: se prueba lo que la pantalla les manda y como
// pinta lo que vuelve, no el viaje al backend.
const resolver = vi.fn();
const revisar = vi.fn();
vi.mock("@/lib/actions/automatizacion", () => ({
  resolverExclusionAction: (...a: unknown[]) => resolver(...a),
  revisarEnvioAction: (...a: unknown[]) => revisar(...a),
  registrarExclusionAction: vi.fn(),
  encenderAction: vi.fn(),
  apagarAction: vi.fn(),
  verificarPlantillaAction: vi.fn(),
  confirmarPlantillaAction: vi.fn(),
  guardarConfiguracionAction: vi.fn(async () => ({})),
  guardarTextosAction: vi.fn(async () => ({})),
}));

const { Historial } = await import("./historial");

const NEGOCIO = "b0000000-0000-0000-0000-000000000001";

function envio(extra: Partial<AutomationSendRow> = {}): AutomationSendRow {
  return {
    id: "s1", conversationId: "c1", contactRef: "573001112233", stage: 1, status: "REVIEW",
    windowDate: "2026-10-13", scheduledFor: "2026-10-14T00:30:00Z", templateName: "seguimiento_cp",
    preview: "Hola", sendingStartedAt: null, finishedAt: null, providerResult: null, providerHttp: null,
    providerStatus: null, providerStatusAt: null, providerErrorCode: null, providerError: null,
    messageSaved: null, reason: "CITA_HISTORICA_SIN_CERRAR", detail: null, exclusionId: null,
    appointmentCategory: "HISTORICA_SIN_CERRAR", appointmentStartsAt: null, appointmentStatus: null,
    repliedAt: null, reviewedAt: null, reviewNote: null, updatedAt: "2026-10-14T00:31:00Z",
    ...extra,
  };
}

const aceptado = envio({ id: "s2", contactRef: "573009998877", status: "ACCEPTED", reason: null });

const sospecha: ContactExclusionRow = {
  id: "x1", contactRef: "573001112233", scope: "AUTOMATED", status: "SUSPECTED", source: "CONTACT_TEXT",
  conversationId: "c1", evidence: "no me escriban, mejor llamenme", createdAt: "2026-10-13T20:00:00Z",
  resolvedAt: null, resolutionNote: null, revokedAt: null, revokeReason: null, ackStatus: "NOT_APPLICABLE",
  ackSentAt: null,
};

function pintar(props: Partial<Parameters<typeof Historial>[0]> = {}) {
  render(
    <Historial businessId={NEGOCIO} envios={[]} permisos={[]} exclusiones={[]} limite={100} {...props} />,
  );
}

function filasDeLaTabla() {
  return within(screen.getByRole("table")).getAllByRole("row").slice(1);
}

describe("Historial", () => {
  beforeEach(() => {
    resolver.mockReset();
    revisar.mockReset();
  });
  afterEach(cleanup);

  it("dice que cada lista trae los mas recientes, para que no se lea como el total", () => {
    pintar();
    expect(screen.getByText(/Cada lista muestra los 100 registros mas recientes/)).toBeTruthy();
  });

  it("un envio para revision se anota desde el historial", async () => {
    revisar.mockResolvedValue({ ok: true });
    pintar({ envios: [envio()] });
    expect(screen.getByText("No se envio: necesita revision")).toBeTruthy();
    expect(screen.getByText("Tiene una cita pasada sin cerrar: no se sabe si ocurrio")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Nota de la revision"), { target: { value: "Llamamos: no hubo reunion" } });
    fireEvent.click(screen.getByRole("button", { name: "Anotar" }));
    await waitFor(() => expect(revisar).toHaveBeenCalledWith(NEGOCIO, "s1", "Llamamos: no hubo reunion"));
  });

  it("un envio para revision dice con que cita, no solo la regla", () => {
    const detalle = "Una cita sin conversacion del 2026-10-05T23:00:00Z a nombre de 'ana@correo.co', "
      + "sin telefono ni correo que la ate a este contacto, podria ser suya.";
    pintar({ envios: [envio({ reason: "CITA_IDENTIDAD_DUDOSA", detail: detalle })] });
    expect(screen.getByText("Hay una cita que podria ser de este contacto")).toBeTruthy();
    expect(screen.getByText(detalle)).toBeTruthy();
  });

  it("un envio que salio con una baja en vuelo lo dice", () => {
    pintar({ envios: [envio({ status: "ACCEPTED", reason: null, exclusionId: "x9" })] });
    expect(screen.getByText("Pidio no recibir mensajes cuando este ya se estaba enviando")).toBeTruthy();
  });

  it("enviado a Meta no se presenta como entregado: la entrega la dice el estado de Meta", () => {
    pintar({ envios: [envio({ status: "ACCEPTED", reason: null }), envio({
      id: "s3", status: "ACCEPTED", reason: null, providerStatus: "DELIVERED",
    })] });
    expect(screen.getAllByText("Enviado a Meta")).toHaveLength(2);
    expect(screen.getAllByText("Entregado al cliente")).toHaveLength(1);
    expect(screen.queryByText(/DELIVERED/)).toBeNull();
  });

  it("un fallo de Meta se lee en palabras, con su codigo", () => {
    pintar({ envios: [envio({ status: "ACCEPTED", reason: null, providerStatus: "FAILED", providerErrorCode: "131026" })] });
    expect(screen.getByText(/Meta no pudo entregarlo, codigo de error 131026/)).toBeTruthy();
  });

  it("avisa de lo pendiente y el atajo deja la lista solo con eso", () => {
    pintar({ envios: [aceptado, envio(), envio({ id: "s3", reviewedAt: "2026-10-14T02:00:00Z", reviewNote: "ok" })] });
    expect(filasDeLaTabla()).toHaveLength(3);
    // El revisado ya no cuenta: solo uno espera.
    expect(screen.getByText(/1 envio no salio y espera que alguien lo revise/)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Ver el envio" }));
    expect(filasDeLaTabla()).toHaveLength(1);
    expect((screen.getByLabelText(/Solo los que esperan revision/) as HTMLInputElement).checked).toBe(true);

    fireEvent.click(screen.getByLabelText(/Solo los que esperan revision/));
    expect(filasDeLaTabla()).toHaveLength(3);
  });

  it("sin nada pendiente no hay aviso ni filtro", () => {
    pintar({ envios: [aceptado] });
    expect(screen.queryByText("Pendiente de revisar")).toBeNull();
    expect(screen.queryByLabelText(/Solo los que esperan revision/)).toBeNull();
  });

  it("una posible baja se descarta con motivo desde la pestana de bajas", async () => {
    resolver.mockResolvedValue({ ok: true });
    pintar({ exclusiones: [sospecha] });
    fireEvent.click(screen.getByRole("tab", { name: /Bajas/ }));
    expect(screen.getByText("Posible baja, por revisar")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Motivo de la resolucion"), { target: { value: "Pedia una llamada" } });
    fireEvent.click(screen.getByRole("button", { name: "Descartar" }));
    await waitFor(() =>
      expect(resolver).toHaveBeenCalledWith(NEGOCIO, "x1", "descartar", "Pedia una llamada", "AUTOMATED"),
    );
  });

  it("el atajo de las bajas abre esa pestana con el filtro puesto, y cambiar de pestana lo quita", () => {
    const confirmada: ContactExclusionRow = { ...sospecha, id: "x2", contactRef: "573004445566", status: "CONFIRMED" };
    pintar({ envios: [envio()], exclusiones: [sospecha, confirmada] });
    fireEvent.click(screen.getByRole("button", { name: "Ver la baja" }));
    expect(screen.getByRole("tab", { name: /Bajas/ }).getAttribute("aria-selected")).toBe("true");
    expect(filasDeLaTabla()).toHaveLength(1);

    fireEvent.click(screen.getByRole("tab", { name: /Envios/ }));
    fireEvent.click(screen.getByRole("tab", { name: /Bajas/ }));
    expect(filasDeLaTabla()).toHaveLength(2);
  });

  it("una lista que no cargo dice que fallo, no que esta vacia", () => {
    pintar({ envios: null });
    expect(screen.getByText(/No se pudieron cargar los envios/)).toBeTruthy();
    expect(screen.queryByText(/Todavia no hay envios/)).toBeNull();
    expect(screen.getByRole("tab", { name: "Envios" })).toBeTruthy();
  });

  it("una lista vacia lo dice con palabras", () => {
    pintar();
    expect(screen.getByText(/Todavia no hay envios/)).toBeTruthy();
    fireEvent.click(screen.getByRole("tab", { name: /Permisos/ }));
    expect(screen.getByText(/Todavia no se ha preguntado a nadie/)).toBeTruthy();
  });
});
