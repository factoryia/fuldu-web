import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { CampaignSchedule, PlatformCampaignSettings } from "@/types";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh, push: vi.fn() }) }));
// Las acciones son de servidor: aqui se prueba lo que la pantalla les manda y
// como ensena lo que contestan.
vi.mock("@/lib/actions/campanas-de-la-plataforma", () => ({
  guardarCampanasDeLaPlataformaAction: vi.fn(),
  buscarNegociosParaCampanasAction: vi.fn(),
}));

const { CampanasDeLaPlataforma } = await import("./campanas-de-la-plataforma");

const LEY: CampaignSchedule = {
  days: [
    { day: "MONDAY", from: "07:00", to: "19:00" },
    { day: "TUESDAY", from: "07:00", to: "19:00" },
    { day: "WEDNESDAY", from: "07:00", to: "19:00" },
    { day: "THURSDAY", from: "07:00", to: "19:00" },
    { day: "FRIDAY", from: "07:00", to: "19:00" },
    { day: "SATURDAY", from: "08:00", to: "15:00" },
  ],
  skipHolidays: true,
  timeZone: "America/Bogota",
};

const MVL = "11111111-1111-1111-1111-111111111111";
const BODY = "22222222-2222-2222-2222-222222222222";

function settings(extra: Partial<PlatformCampaignSettings> = {}): PlatformCampaignSettings {
  return {
    version: 4,
    sendingEnabled: false,
    scope: "SELECTED",
    businesses: [{ id: MVL, name: "Crea Patrimonio", status: "ACTIVE", campaigns: { scheduled: 1, running: 1, paused: 0 } }],
    withCampaignsElsewhere: [],
    limit: LEY,
    ceiling: LEY,
    maxBusinesses: 500,
    updatedAt: "2026-10-22T15:00:00Z",
    updatedBy: { id: "u1", name: "Raiz", email: "raiz@mezzi.app" },
    history: [
      {
        occurredAt: "2026-10-22T15:00:00Z",
        action: "TEMPLATE_CAMPAIGNS_BUSINESSES_CHANGED",
        actorName: "Raiz",
        actorEmail: "raiz@mezzi.app",
        summary: "Negocios habilitados: antes ningun negocio; ahora 1 negocio elegido",
      },
    ],
    ...extra,
  };
}

const guardar = vi.fn();
const buscar = vi.fn();

beforeEach(() => {
  // jsdom no implementa el modal nativo.
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  guardar.mockReset();
  buscar.mockReset();
  refresh.mockReset();
});

afterEach(() => cleanup());

function pintar(s = settings()) {
  return render(<CampanasDeLaPlataforma inicial={s} guardar={guardar} buscar={buscar} />);
}

describe("el panel de campanas de la plataforma", () => {
  it("ensena el estado guardado: apagado, cuantos negocios, el limite, festivos y quien cambio", () => {
    pintar();
    expect(screen.getByText("Los envios de campanas estan apagados")).toBeTruthy();
    expect(screen.getByText("Apagados")).toBeTruthy();
    expect(screen.getByText("1")).toBeTruthy();
    expect(screen.getAllByText(/Festivos de Colombia/).length).toBeGreaterThan(0);
    expect(screen.getByText("Raiz")).toBeTruthy();
    expect(screen.getByText("Cambio los negocios habilitados")).toBeTruthy();
    // Sin ids a la vista: los negocios van por nombre.
    expect(screen.queryByText(MVL)).toBeNull();
    expect(screen.getByText("Crea Patrimonio")).toBeTruthy();
    expect(screen.getByText("2 campanas sin terminar")).toBeTruthy();
  });

  it("con los envios encendidos el aviso es visible", () => {
    pintar(settings({ sendingEnabled: true }));
    expect(screen.getByText("Los envios de campanas estan encendidos")).toBeTruthy();
  });

  it("sin cambios no deja guardar; el domingo no se puede encender", () => {
    pintar();
    expect((screen.getByRole("button", { name: "Revisar y guardar" }) as HTMLButtonElement).disabled).toBe(true);
    const domingo = screen.getByLabelText("Domingo") as HTMLInputElement;
    expect(domingo.disabled).toBe(true);
    expect(screen.getByText("No lo permite la Ley 2300")).toBeTruthy();
  });

  it("un limite fuera de la Ley 2300 se marca y no deja guardar", () => {
    pintar();
    fireEvent.change(screen.getByLabelText("Lunes, desde"), { target: { value: "06:00" } });
    expect(screen.getByText("La Ley 2300 permite de 07:00 a 19:00")).toBeTruthy();
    expect((screen.getByRole("button", { name: "Revisar y guardar" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("encender pide confirmar que se entiende, y manda la configuracion entera con la version leida", async () => {
    guardar.mockResolvedValue({ ok: true, valor: settings({ version: 5, sendingEnabled: true }) });
    pintar();
    fireEvent.click(screen.getByLabelText(/Encender los envios de campanas/));
    fireEvent.click(screen.getByRole("button", { name: "Revisar y guardar" }));

    const dialogo = screen.getByRole("dialog");
    expect(within(dialogo).getByText("Envios: apagados → encendidos")).toBeTruthy();
    expect(within(dialogo).getByText(/Crea Patrimonio empiezan a enviar/)).toBeTruthy();
    const si = within(dialogo).getByRole("button", { name: "Si, guardar" }) as HTMLButtonElement;
    expect(si.disabled).toBe(true);
    fireEvent.click(within(dialogo).getByLabelText(/Entiendo que con esto pueden salir mensajes/));
    expect(si.disabled).toBe(false);
    fireEvent.click(si);

    await waitFor(() => expect(guardar).toHaveBeenCalledTimes(1));
    expect(guardar.mock.calls[0][0]).toEqual({
      version: 4,
      sendingEnabled: true,
      scope: "SELECTED",
      businessIds: [MVL],
      limit: { days: LEY.days },
    });
    await waitFor(() => expect(screen.getByText("Los envios de campanas estan encendidos")).toBeTruthy());
  });

  it("habilitar todos advierte de las consecuencias y no manda lista", async () => {
    guardar.mockResolvedValue({ ok: true, valor: settings({ scope: "ALL", businesses: [] }) });
    pintar();
    fireEvent.click(screen.getByLabelText(/Todos los negocios, tambien los que se registren despues/));
    expect(screen.getByText(/cualquier negocio de la plataforma puede confirmar campanas/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Revisar y guardar" }));
    const dialogo = screen.getByRole("dialog");
    fireEvent.click(within(dialogo).getByLabelText(/Entiendo/));
    fireEvent.click(within(dialogo).getByRole("button", { name: "Si, guardar" }));
    await waitFor(() => expect(guardar).toHaveBeenCalled());
    expect(guardar.mock.calls[0][0]).toMatchObject({ scope: "ALL", businessIds: [] });
  });

  it("se anade un negocio buscandolo por nombre, nunca tecleando un id", async () => {
    buscar.mockResolvedValue({
      ok: true,
      valor: [{ id: BODY, name: "Body Shop", status: "ACTIVE", campaigns: { scheduled: 0, running: 0, paused: 0 } }],
    });
    pintar();
    fireEvent.change(screen.getByLabelText("Anadir un negocio"), { target: { value: "body" } });
    const boton = await screen.findByRole("button", { name: "Habilitar Body Shop" });
    expect(buscar).toHaveBeenCalledWith("body");
    fireEvent.click(boton);
    expect(within(screen.getByRole("list", { name: "Negocios habilitados" })).getByText("Body Shop")).toBeTruthy();
    expect(screen.getByText("Tienes cambios sin guardar.")).toBeTruthy();
  });

  it("quitar un negocio con campanas avisa que no se cancelan, y la confirmacion simple no pide casilla", async () => {
    guardar.mockResolvedValue({ ok: true, valor: settings({ businesses: [] }) });
    pintar();
    fireEvent.click(screen.getByRole("button", { name: "Quitar Crea Patrimonio" }));
    fireEvent.click(screen.getByRole("button", { name: "Revisar y guardar" }));
    const dialogo = screen.getByRole("dialog");
    expect(within(dialogo).getByText(/no podra reanudarlas ni confirmar nuevas/)).toBeTruthy();
    expect(within(dialogo).queryByLabelText(/Entiendo/)).toBeNull();
    fireEvent.click(within(dialogo).getByRole("button", { name: "Si, guardar" }));
    await waitFor(() => expect(guardar.mock.calls[0][0]).toMatchObject({ businessIds: [] }));
  });

  it("si otro superadministrador guardo antes: dice que no se guardo y ofrece recargar", async () => {
    guardar.mockResolvedValue({ ok: false, conflicto: true, mensaje: "Otro superadministrador cambio la configuracion" });
    pintar();
    fireEvent.click(screen.getByRole("button", { name: "Quitar Crea Patrimonio" }));
    fireEvent.click(screen.getByRole("button", { name: "Revisar y guardar" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Si, guardar" }));
    expect(await screen.findByText("Alguien guardo antes que tu")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Recargar" }));
    expect(refresh).toHaveBeenCalled();
    // Lo editado sigue en pantalla: no se pierde.
    expect(screen.getByText("Tienes cambios sin guardar.")).toBeTruthy();
  });

  it("un error del backend se ensena tal cual, sin dar por guardado nada", async () => {
    guardar.mockResolvedValue({ ok: false, mensaje: "El limite pasa del techo legal (Ley 2300)" });
    pintar();
    fireEvent.click(screen.getByRole("button", { name: "Quitar Crea Patrimonio" }));
    fireEvent.click(screen.getByRole("button", { name: "Revisar y guardar" }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Si, guardar" }));
    expect(await screen.findByText("No se guardo")).toBeTruthy();
    expect(screen.getByText("El limite pasa del techo legal (Ley 2300)")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Recargar" })).toBeNull();
  });

  it("descartar vuelve a lo guardado", () => {
    pintar();
    fireEvent.click(screen.getByRole("button", { name: "Quitar Crea Patrimonio" }));
    fireEvent.click(screen.getByRole("button", { name: "Descartar cambios" }));
    expect(screen.getByText("Sin cambios.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Quitar Crea Patrimonio" })).toBeTruthy();
  });
});
