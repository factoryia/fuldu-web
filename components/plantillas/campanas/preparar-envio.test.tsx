import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import type { CampaignPreview, CampaignTemplateOption } from "@/types";
import type { FiltrosDeSegmento } from "@/lib/segmentacion";

// Las acciones son de servidor (importan lib/api, que es "server-only"). El
// asistente las recibe inyectadas; esto solo evita cargar el modulo real.
vi.mock("@/lib/actions/campanas-de-plantillas", () => ({
  plantillasDeCampanaAction: vi.fn(),
  prepararCampanaAction: vi.fn(),
  confirmarCampanaAction: vi.fn(),
}));

const { PrepararEnvio } = await import("./preparar-envio");

beforeAll(() => {
  // jsdom no implementa <dialog>.showModal.
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
});

afterEach(cleanup);

const NEGOCIO = "b0000000-0000-0000-0000-000000000001";
const AHORA = new Date("2026-10-22T15:00:00Z");

const FILTROS: FiltrosDeSegmento = {
  desde: "2026-10-01",
  hasta: "2026-10-21",
  etiquetas: ["t-lead"],
  coincidencia: "any",
  canal: null,
};

const PLANTILLAS: CampaignTemplateOption[] = [
  { name: "novedades", language: "es_CO", category: "MARKETING", body: "Hola {{1}}, tu plan {{2}} tiene novedades", variables: 2 },
  { name: "recordatorio", language: "es_CO", category: "UTILITY", body: "Tu cita es manana", variables: 0 },
];

const LEY = {
  days: [
    { day: "MONDAY" as const, from: "07:00", to: "19:00" },
    { day: "TUESDAY" as const, from: "07:00", to: "19:00" },
    { day: "WEDNESDAY" as const, from: "07:00", to: "19:00" },
    { day: "THURSDAY" as const, from: "07:00", to: "19:00" },
    { day: "FRIDAY" as const, from: "07:00", to: "19:00" },
    { day: "SATURDAY" as const, from: "08:00", to: "15:00" },
  ],
  skipHolidays: true,
  timeZone: "America/Bogota",
};

const SEGMENTO = ["Ultimo mensaje del cliente: 1 oct 2026 al 21 oct 2026", "Con la etiqueta: Lead"];

function preparacion(extra: Partial<CampaignPreview> = {}): CampaignPreview {
  return {
    ready: true,
    problems: [],
    warnings: ["Es una plantilla de marketing: Meta la cobra por cada mensaje entregado."],
    enabled: true,
    template: {
      name: "recordatorio",
      language: "es_CO",
      category: "UTILITY",
      header: null,
      body: "Tu cita es manana",
      footer: "Responde SALIR para no recibir mas",
      buttons: [{ type: "QUICK_REPLY", text: "Confirmo", url: null, phoneNumber: null }],
      variables: 0,
      compatible: true,
      blockers: [],
    },
    preview: "Tu cita es manana",
    channel: { id: "ch-1", number: "+573212341289" },
    selected: 3,
    outsideSegment: 0,
    added: 0,
    addedUnavailable: 0,
    eligible: 2,
    skippedByReason: { EXCLUSION_VIGENTE: 1 },
    recipients: [
      { conversationId: "c-1", name: "Ana", phone: "+57 *** *** 1001", reason: null, added: false },
      { conversationId: "c-2", name: "Beto", phone: "+57 *** *** 1002", reason: null, added: false },
      { conversationId: "c-3", name: "Caro", phone: "+57 *** *** 1003", reason: "EXCLUSION_VIGENTE", added: false },
    ],
    settings: { schedule: LEY, messagesPerMinute: 30, contactGapDays: 3 },
    startsAt: "2026-10-22T15:00:00Z",
    endsAt: "2026-10-22T15:00:04Z",
    ...extra,
  };
}

function acciones(prep: CampaignPreview = preparacion()) {
  return {
    plantillas: vi.fn(async () => ({ ok: true as const, valor: PLANTILLAS })),
    preparar: vi.fn(async () => ({ ok: true as const, valor: prep })),
    confirmar: vi.fn(async () => ({ ok: true as const, valor: { id: "camp-1", created: true } })),
  };
}

async function abrir(a: ReturnType<typeof acciones>, ids = ["c-1", "c-2", "c-3"]) {
  await act(async () => {
    render(
      <PrepararEnvio
        businessId={NEGOCIO}
        filtros={FILTROS}
        ids={ids}
        segmento={SEGMENTO}
        onCerrar={() => {}}
        acciones={a}
        ahora={AHORA}
      />,
    );
  });
}

const boton = (nombre: RegExp | string) => screen.getByRole("button", { name: nombre }) as HTMLButtonElement;

async function hastaRevisar(a: ReturnType<typeof acciones>) {
  await abrir(a);
  fireEvent.click(screen.getByRole("radio", { name: /recordatorio/ }));
  await act(async () => {
    fireEvent.click(boton("Revisar"));
  });
}

describe("Preparar envio: mensaje", () => {
  it("ofrece las plantillas aprobadas y no deja seguir sin elegir una", async () => {
    const a = acciones();
    await abrir(a);

    expect(a.plantillas).toHaveBeenCalledWith(NEGOCIO);
    expect(screen.getByRole("radio", { name: /novedades/ })).toBeTruthy();
    expect(screen.getByText("Marketing")).toBeTruthy();
    expect(screen.getByText("Utilidad")).toBeTruthy();
    expect(boton("Revisar").disabled).toBe(true);
  });

  it("las variables: {{1}} con el nombre y respaldo, las demas fijas; sin texto no sigue", async () => {
    await abrir(acciones());
    fireEvent.click(screen.getByRole("radio", { name: /novedades/ }));

    expect((screen.getByLabelText("De donde sale {{1}}") as HTMLSelectElement).value).toBe("CONTACT_NAME");
    expect((screen.getByLabelText("Respaldo de {{1}}") as HTMLInputElement).value).toBe("cliente");
    expect((screen.getByLabelText("De donde sale {{2}}") as HTMLSelectElement).value).toBe("FIXED");
    expect(boton("Revisar").disabled).toBe(true);
    expect(screen.getByText("Escribe el texto de {{2}}")).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Texto de {{2}}"), { target: { value: "Crea Patrimonio" } });
    expect(boton("Revisar").disabled).toBe(false);
    expect(screen.getByText("Hola Laura, tu plan Crea Patrimonio tiene novedades")).toBeTruthy();
  });

  it("si Meta no contesta, se dice y se puede reintentar", async () => {
    const a = acciones();
    a.plantillas.mockResolvedValueOnce({ ok: false as const, mensaje: "No se pudieron cargar las plantillas desde Meta." } as never);
    await abrir(a);

    expect(screen.getByText("No se pudieron cargar las plantillas desde Meta.")).toBeTruthy();
    await act(async () => {
      fireEvent.click(boton("Reintentar"));
    });
    expect(a.plantillas).toHaveBeenCalledTimes(2);
    expect(screen.getByRole("radio", { name: /recordatorio/ })).toBeTruthy();
  });
});

describe("Preparar envio: envio unico", () => {
  it("no hay paso para programar: ni dia ni hora, y se pide sin inicio", async () => {
    const a = acciones();
    await abrir(a);

    const pasos = screen.getByRole("list", { name: "Pasos" }).textContent ?? "";
    expect(pasos).toContain("Mensaje");
    expect(pasos).toContain("Revisar y enviar");
    expect(pasos).not.toContain("Cuando");
    fireEvent.click(screen.getByRole("radio", { name: /recordatorio/ }));
    expect(screen.queryByLabelText("Dia de inicio")).toBeNull();
    expect(screen.queryByLabelText("Hora de inicio")).toBeNull();
    expect(screen.queryByText(/No antes de/)).toBeNull();

    await act(async () => {
      fireEvent.click(boton("Revisar"));
    });
    expect(a.preparar).toHaveBeenCalledWith(NEGOCIO, expect.objectContaining({ startAt: null }));
    expect(screen.queryByLabelText("Dia de inicio")).toBeNull();
  });

  it("la revision dice que es un envio unico, que empieza al confirmar, el horario permitido y el segmento", async () => {
    await hastaRevisar(acciones());

    const aviso = screen.getByText("Es un envio unico").closest("[role=alert]");
    expect(aviso?.textContent).toContain("recibe un solo mensaje de esta campana, y la campana no se repite");
    expect(aviso?.textContent).toContain("empiezan a procesarse cuando confirmes");
    expect(aviso?.textContent).toContain("Lunes a viernes, 07:00 a 19:00");
    expect(aviso?.textContent).toContain("no garantiza que le llegue");
    expect(screen.getByText("Empieza en cuanto confirmes")).toBeTruthy();
    expect(screen.getByRole("list", { name: "Segmento" }).textContent).toContain("Con la etiqueta: Lead");
    expect(boton(/Confirmar y enviar a 2 chats/).disabled).toBe(false);
  });

  it("fuera del horario permitido dice cuando empezara, sin dejar elegir otra hora", async () => {
    await hastaRevisar(acciones(preparacion({ startsAt: "2026-10-26T12:00:00Z", endsAt: "2026-10-26T12:00:04Z" })));
    expect(screen.getByText(/^Fuera del horario permitido: empieza el lun/)).toBeTruthy();
    expect(screen.queryByLabelText("Dia de inicio")).toBeNull();
  });
});

describe("Preparar envio: revisar y confirmar", () => {
  it("lo que se manda a revisar: los filtros, los elegidos, la plantilla y sus variables", async () => {
    const a = acciones();
    await hastaRevisar(a);

    expect(a.preparar).toHaveBeenCalledWith(NEGOCIO, {
      segment: { from: "2026-10-01", to: "2026-10-21", tagIds: ["t-lead"], match: "any", channelId: null },
      conversationIds: ["c-1", "c-2", "c-3"],
      addedConversationIds: [],
      templateName: "recordatorio",
      language: "es_CO",
      variables: [],
      startAt: null,
    });
  });

  it("los agregados a mano van aparte de los elegidos de la busqueda, en el mismo envio", async () => {
    const a = acciones(
      preparacion({
        selected: 4,
        added: 1,
        recipients: [
          { conversationId: "c-1", name: "Ana", phone: "+57 *** *** 1001", reason: null, added: false },
          { conversationId: "c-9", name: "Nury", phone: "+57 *** *** 1009", reason: null, added: true },
        ],
      }),
    );
    await act(async () => {
      render(
        <PrepararEnvio
          businessId={NEGOCIO}
          filtros={FILTROS}
          ids={["c-1"]}
          agregados={["c-9"]}
          segmento={[...SEGMENTO, "Y 1 chat agregado a mano por nombre o numero"]}
          onCerrar={() => {}}
          acciones={a}
          ahora={AHORA}
        />,
      );
    });
    expect(screen.getByText(/para 2 chats elegidos/)).toBeTruthy();
    fireEvent.click(screen.getByRole("radio", { name: /recordatorio/ }));
    await act(async () => {
      fireEvent.click(boton("Revisar"));
    });

    expect(a.preparar).toHaveBeenCalledWith(
      NEGOCIO,
      expect.objectContaining({
        segment: expect.objectContaining({ tagIds: ["t-lead"] }),
        conversationIds: ["c-1"],
        addedConversationIds: ["c-9"],
      }),
    );
    expect(screen.getByTestId("agregados").textContent).toMatch(/1 chat entra por haberlo agregado a mano/);
    expect(screen.getByRole("list", { name: "Segmento" }).textContent).toContain("agregado a mano");
    const nury = screen.getByRole("list", { name: "Destinatarios" }).querySelectorAll("li")[1];
    expect(nury.textContent).toContain("Nury");
    expect(nury.textContent).toContain("Agregado a mano");

    // Confirmar manda lo mismo: no hay otro camino para los agregados.
    await act(async () => {
      fireEvent.click(boton(/Confirmar y enviar/));
    });
    expect(a.confirmar).toHaveBeenCalledWith(
      NEGOCIO,
      expect.objectContaining({ conversationIds: ["c-1"], addedConversationIds: ["c-9"] }),
    );
  });

  it("solo con agregados a mano no se mandan filtros: el servidor no vuelve a buscar", async () => {
    const a = acciones();
    await act(async () => {
      render(
        <PrepararEnvio
          businessId={NEGOCIO}
          filtros={null}
          ids={[]}
          agregados={["c-9"]}
          onCerrar={() => {}}
          acciones={a}
          ahora={AHORA}
        />,
      );
    });
    fireEvent.click(screen.getByRole("radio", { name: /recordatorio/ }));
    await act(async () => {
      fireEvent.click(boton("Revisar"));
    });

    expect(a.preparar).toHaveBeenCalledWith(
      NEGOCIO,
      expect.objectContaining({ segment: null, conversationIds: [], addedConversationIds: ["c-9"] }),
    );
  });

  it("dice quien recibira, quien no y por que, cuando empieza y como llega", async () => {
    await hastaRevisar(acciones());

    expect(screen.getByTestId("elegibles").textContent).toBe("2");
    expect(screen.getByRole("list", { name: "No recibiran, por motivo" }).textContent).toContain(
      "1: Pidio no recibir estos mensajes",
    );
    expect(screen.getByText(/Es una plantilla de marketing/)).toBeTruthy();
    expect(screen.getByRole("list", { name: "Botones de la plantilla" }).textContent).toContain("Confirmo");

    fireEvent.click(boton(/No recibiran \(1\)/));
    expect(screen.getByRole("list", { name: "Destinatarios" }).textContent).toContain("Caro");
  });

  it("con problemas no deja confirmar y los dice", async () => {
    await hastaRevisar(
      acciones(preparacion({ ready: false, problems: ["La plantilla no esta aprobada en Meta (estado: PAUSED)"] })),
    );

    expect(screen.getByText("La plantilla no esta aprobada en Meta (estado: PAUSED)")).toBeTruthy();
    expect(boton(/Confirmar y enviar/).disabled).toBe(true);
  });

  it("si la plataforma no las habilito para el negocio, no deja confirmar", async () => {
    await hastaRevisar(acciones(preparacion({ enabled: false })));
    expect(boton(/Confirmar y enviar/).disabled).toBe(true);
  });

  it("desde 50 destinatarios pide marcar que se entiende antes de confirmar", async () => {
    await hastaRevisar(acciones(preparacion({ eligible: 60 })));

    expect(boton(/Confirmar y enviar a 60 chats/).disabled).toBe(true);
    fireEvent.click(screen.getByRole("checkbox", { name: /Entiendo que se enviara a 60 chats/ }));
    expect(boton(/Confirmar y enviar a 60 chats/).disabled).toBe(false);
  });

  it("un fallo al confirmar se puede reintentar con la misma llave: no crea otra campana", async () => {
    const a = acciones();
    a.confirmar.mockResolvedValueOnce({ ok: false as const, mensaje: "No se pudo contactar el servidor" } as never);
    await hastaRevisar(a);

    await act(async () => {
      fireEvent.click(boton(/Confirmar y enviar a 2 chats/));
    });
    expect(screen.getByText("No se pudo contactar el servidor")).toBeTruthy();
    await act(async () => {
      fireEvent.click(boton(/Confirmar y enviar a 2 chats/));
    });

    expect(a.confirmar).toHaveBeenCalledTimes(2);
    const llaves = a.confirmar.mock.calls.map((c) => (c as unknown as [string, { idempotencyKey: string }])[1].idempotencyKey);
    expect(llaves[0]).toMatch(/^cmp-/);
    expect(llaves[1]).toBe(llaves[0]);
    expect(screen.getByText("Envio confirmado")).toBeTruthy();
    expect(screen.getByText(/empiezan a salir en unos segundos/)).toBeTruthy();
    expect(screen.getByRole("link", { name: "Ver el progreso" }).getAttribute("href")).toBe(
      "/plantillas?vista=envios&campana=camp-1",
    );
  });

  it("volver a revisar es otra confirmacion: otra llave", async () => {
    const a = acciones();
    a.confirmar.mockResolvedValue({ ok: false as const, mensaje: "fallo" } as never);
    await hastaRevisar(a);
    await act(async () => {
      fireEvent.click(boton(/Confirmar y enviar a 2 chats/));
    });
    fireEvent.click(boton("Atras"));
    await act(async () => {
      fireEvent.click(boton("Revisar"));
    });
    await act(async () => {
      fireEvent.click(boton(/Confirmar y enviar a 2 chats/));
    });

    const llaves = a.confirmar.mock.calls.map((c) => (c as unknown as [string, { idempotencyKey: string }])[1].idempotencyKey);
    expect(llaves[1]).not.toBe(llaves[0]);
  });
});
