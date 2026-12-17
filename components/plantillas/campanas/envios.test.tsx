import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import type { Campaign, CampaignRecipient, CampaignSchedule, CampaignSettings } from "@/types";

// Las acciones son de servidor (importan lib/api, que es "server-only"). La
// pantalla las recibe inyectadas; esto solo evita cargar el modulo real.
vi.mock("@/lib/actions/respuestas-de-campanas", () => ({
  respuestasDeCampanaAction: vi.fn(async () => ({ ok: false, mensaje: "sin datos en la prueba" })),
  elegirEventoDeCampanaAction: vi.fn(),
}));
vi.mock("@/lib/actions/campanas-de-plantillas", () => ({
  campanaAction: vi.fn(),
  destinatariosDeCampanaAction: vi.fn(),
  cambiarCampanaAction: vi.fn(),
  guardarAjustesDeCampanasAction: vi.fn(),
}));

const { DetalleDeCampana, ListaDeCampanas, SONDEO_MS } = await import("./envios");
const { AjustesDeCampanas } = await import("./ajustes");

beforeAll(() => {
  // jsdom no implementa <dialog>.showModal.
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const NEGOCIO = "b0000000-0000-0000-0000-000000000001";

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

function campana(extra: Partial<Campaign> = {}): Campaign {
  return {
    id: "camp-1",
    status: "RUNNING",
    situation: "ENVIANDO",
    nextAt: null,
    number: "+573212341289",
    templateName: "novedades",
    language: "es_CO",
    category: "MARKETING",
    body: "Hola {{1}}",
    variables: [{ position: 1, source: "CONTACT_NAME", value: "cliente" }],
    segment: { from: "2026-10-01", to: "2026-10-21", tags: [{ id: "t1", name: "Lead" }], match: "any", number: "+573212341289" },
    settings: { schedule: LEY, messagesPerMinute: 30, contactGapDays: 3 },
    notBefore: "2026-10-22T15:00:00Z",
    recipientsTotal: 3,
    createdByName: "dueno@mvl.co",
    createdAt: "2026-10-22T15:00:00Z",
    startedAt: "2026-10-22T15:00:10Z",
    finishedAt: null,
    pauseReason: null,
    pauseDetail: null,
    pausedAt: null,
    throttledUntil: null,
    counts: { byStatus: { ACCEPTED: 1, PENDING: 1, SKIPPED: 1 }, skippedByReason: { MARKETING_META: 1 }, byProviderStatus: {} },
    ...extra,
  };
}

const FILAS: CampaignRecipient[] = [
  {
    id: "r1",
    conversationId: "c-1",
    name: "Ana",
    phone: "+57 *** *** 1001",
    position: 1,
    status: "ACCEPTED",
    reason: null,
    providerStatus: "DELIVERED",
    errorCode: null,
    error: null,
    sentAt: "2026-10-22T15:00:12Z",
    finishedAt: "2026-10-22T15:00:13Z",
    nextAttemptAt: null,
  },
  {
    id: "r2",
    conversationId: "c-2",
    name: "Beto",
    phone: null,
    position: 2,
    status: "SKIPPED",
    reason: "MARKETING_META",
    providerStatus: null,
    errorCode: null,
    error: null,
    sentAt: null,
    finishedAt: "2026-10-22T15:00:13Z",
    nextAttemptAt: null,
  },
];

function acciones(c: Campaign = campana()) {
  return {
    campana: vi.fn(async () => ({ ok: true as const, valor: c })),
    destinatarios: vi.fn(async () => ({ ok: true as const, valor: FILAS })),
    cambiar: vi.fn(async (_b: string, _id: string, accion: "pause" | "resume" | "cancel") => ({
      ok: true as const,
      valor: campana(
        accion === "pause"
          ? { status: "PAUSED", situation: "PAUSADA", pauseReason: "POR_UNA_PERSONA" }
          : accion === "cancel"
            ? { status: "CANCELLED", situation: "CANCELADA", finishedAt: "2026-10-22T15:10:00Z" }
            : {},
      ),
    })),
  };
}

describe("ListaDeCampanas", () => {
  it("sin campanas, explica por donde se empieza", () => {
    render(<ListaDeCampanas campanas={[]} />);
    expect(screen.getByText("Todavia no hay campanas")).toBeTruthy();
  });

  it("cada campana con su situacion y su avance, enlazada a su pagina", () => {
    render(<ListaDeCampanas campanas={[campana()]} />);
    expect(screen.getByText("Enviando")).toBeTruthy();
    expect(screen.getByText(/1 enviados de 3/)).toBeTruthy();
    expect(screen.getByRole("link").getAttribute("href")).toBe("/plantillas?vista=envios&campana=camp-1");
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("67");
  });

  it("un envio unico que aun no empezo dice Por empezar; una programada de antes sigue diciendo Programada", () => {
    const porEmpezar = campana({ id: "u", status: "SCHEDULED", situation: "PROGRAMADA", startedAt: null });
    const deAntes = campana({
      id: "p",
      status: "SCHEDULED",
      situation: "PROGRAMADA",
      startedAt: null,
      notBefore: "2026-10-24T13:00:00Z",
    });
    render(<ListaDeCampanas campanas={[porEmpezar, deAntes]} />);
    expect(screen.getByText("Por empezar")).toBeTruthy();
    expect(screen.getByText("Programada")).toBeTruthy();
  });
});

describe("DetalleDeCampana", () => {
  it("las cifras, los motivos y los destinatarios, sin prometer entregas que no hubo", () => {
    render(<DetalleDeCampana businessId={NEGOCIO} inicial={campana()} destinatariosIniciales={FILAS} acciones={acciones()} />);

    expect(screen.getByText("Enviando, 30 por minuto como mucho")).toBeTruthy();
    expect(screen.getByRole("list", { name: "No se enviaron, por motivo" }).textContent).toContain(
      "Bloqueo la publicidad de este negocio en WhatsApp",
    );
    const lista = screen.getByRole("list", { name: "Destinatarios de la campana" });
    expect(lista.textContent).toContain("Enviado a Meta");
    expect(lista.textContent).toContain("Entregado al cliente");
    expect(lista.textContent).toContain("No se envio");
  });

  it("mientras no termina, pregunta cada pocos segundos, y no con la pestana oculta", async () => {
    vi.useFakeTimers();
    const a = acciones();
    render(<DetalleDeCampana businessId={NEGOCIO} inicial={campana()} destinatariosIniciales={FILAS} acciones={a} />);

    await act(async () => {
      vi.advanceTimersByTime(SONDEO_MS);
    });
    expect(a.campana).toHaveBeenCalledTimes(1);

    const visibilidad = vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    await act(async () => {
      vi.advanceTimersByTime(SONDEO_MS * 3);
    });
    expect(a.campana).toHaveBeenCalledTimes(1);
    visibilidad.mockRestore();
  });

  it("terminada no pregunta ni ofrece acciones", async () => {
    vi.useFakeTimers();
    const a = acciones();
    render(
      <DetalleDeCampana
        businessId={NEGOCIO}
        inicial={campana({ status: "COMPLETED", situation: "TERMINADA", finishedAt: "2026-10-22T16:00:00Z" })}
        destinatariosIniciales={FILAS}
        acciones={a}
      />,
    );
    await act(async () => {
      vi.advanceTimersByTime(SONDEO_MS * 2);
    });
    expect(a.campana).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: /Pausar/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /Cancelar/ })).toBeNull();
  });

  it("pausar y reanudar cambian lo que se ve; cancelar pide confirmacion", async () => {
    const a = acciones();
    render(<DetalleDeCampana businessId={NEGOCIO} inicial={campana()} destinatariosIniciales={FILAS} acciones={a} />);

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Pausar/ }));
    });
    expect(a.cambiar).toHaveBeenCalledWith(NEGOCIO, "camp-1", "pause");
    expect(screen.getByText("La pauso una persona")).toBeTruthy();
    expect(screen.getByRole("button", { name: /Reanudar/ })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /^Cancelar$/ }));
    expect(screen.getByRole("dialog", { name: "Cancelar la campana" })).toBeTruthy();
    expect(a.cambiar).not.toHaveBeenCalledWith(NEGOCIO, "camp-1", "cancel");
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Cancelar la campana" }));
    });
    expect(a.cambiar).toHaveBeenCalledWith(NEGOCIO, "camp-1", "cancel");
    expect(screen.queryByRole("button", { name: /Reanudar/ })).toBeNull();
  });

  it("filtrar destinatarios pide esa lista desde el principio", async () => {
    const a = acciones();
    render(<DetalleDeCampana businessId={NEGOCIO} inicial={campana()} destinatariosIniciales={FILAS} acciones={a} />);
    await act(async () => {
      fireEvent.change(screen.getByLabelText("Filtrar destinatarios"), { target: { value: "SKIPPED" } });
    });
    expect(a.destinatarios).toHaveBeenCalledWith(NEGOCIO, "camp-1", { status: "SKIPPED", after: null, limit: 50 });
  });
});

describe("AjustesDeCampanas", () => {
  const AJUSTES: CampaignSettings = {
    schedule: LEY,
    messagesPerMinute: 30,
    contactGapDays: 3,
    saved: false,
    updatedAt: null,
    platformSchedule: LEY,
    limits: { minMessagesPerMinute: 1, maxMessagesPerMinute: 120, minContactGapDays: 1, maxContactGapDays: 90 },
    enabled: true,
  };

  it("no deja pasar el limite de la plataforma ni ritmos fuera de rango", () => {
    render(<AjustesDeCampanas businessId={NEGOCIO} inicial={AJUSTES} guardar={vi.fn()} />);

    fireEvent.change(screen.getByLabelText("Lunes, desde"), { target: { value: "06:00" } });
    expect(screen.getByText("La plataforma permite de 07:00 a 19:00")).toBeTruthy();
    fireEvent.click(screen.getByRole("checkbox", { name: "Domingo" }));
    expect(screen.getByText("La plataforma no permite enviar ese dia")).toBeTruthy();
    expect((screen.getByRole("button", { name: "Guardar" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("guarda solo los dias marcados, con la zona, el ritmo y la periodicidad", async () => {
    const guardar = vi.fn(async () => ({ ok: true as const, valor: { ...AJUSTES, saved: true } }));
    render(<AjustesDeCampanas businessId={NEGOCIO} inicial={AJUSTES} guardar={guardar} />);

    fireEvent.click(screen.getByRole("checkbox", { name: "Sabado" }));
    fireEvent.change(screen.getByLabelText("Mensajes por minuto"), { target: { value: "20" } });
    fireEvent.change(screen.getByLabelText("Dias entre campanas al mismo contacto"), { target: { value: "7" } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
    });

    expect(guardar).toHaveBeenCalledWith(NEGOCIO, {
      schedule: { days: LEY.days.filter((d) => d.day !== "SATURDAY"), skipHolidays: true, timeZone: "America/Bogota" },
      messagesPerMinute: 20,
      contactGapDays: 7,
    });
    expect(screen.getByText(/las ya confirmadas siguen con el suyo/)).toBeTruthy();
  });
});
