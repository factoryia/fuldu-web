import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { DailySummarySettings, MessageTemplate } from "@/types";

// La accion es de servidor: aqui se prueba la pantalla, no el viaje al backend.
const guardar = vi.fn();
vi.mock("@/lib/actions/resumen-diario", () => ({
  saveDailySummaryTemplateAction: (...args: unknown[]) => guardar(...args),
}));

const { PlantillaDelResumenForm } = await import("./plantilla-del-resumen-form");

afterEach(() => {
  cleanup();
  guardar.mockReset();
});

const NEGOCIO = "b1";

function plantilla(parcial: Partial<MessageTemplate>): MessageTemplate {
  return {
    id: "t1",
    name: "resumen_diario",
    category: "UTILITY",
    status: "APPROVED",
    usable: true,
    language: "es_CO",
    body: "Hola Mauricio 👋\n¿Quieres que te comparta el resumen de tu día de hoy?",
    examples: [],
    preview: "Hola Mauricio 👋\n¿Quieres que te comparta el resumen de tu día de hoy?",
    parameters: 0,
    ...parcial,
  };
}

const RESUMEN_DIARIO = plantilla({});
const OTRA = plantilla({ id: "t2", name: "resumen_v2", language: "es", body: "¿Te mando el resumen?", preview: "¿Te mando el resumen?" });
const PAUSADA = plantilla({ id: "t3", name: "pausada", status: "PAUSED", usable: false });
const CON_PARAMETROS = plantilla({ id: "t4", name: "con_nombre", body: "Hola {{1}}", preview: "Hola Ana", parameters: 1 });

const AJUSTES: DailySummarySettings = {
  enabled: true,
  sendAt: "18:00",
  defaultSendAt: "18:00",
  timeZone: "America/Bogota",
  selectedAssistantChannelIds: ["c1"],
  templateAssistantChannelIds: ["c1"],
  eligibleChannels: [{ id: "c1", phone: "+573001111111", label: "Mauricio" }],
  suspendedRecipients: 0,
  outOfWindowTemplate: { name: "resumen_diario", language: "es_CO", wabaId: "1029384756", fromConnectedAccount: true },
  whatsappBusinessAccountId: "1029384756",
};

function pintar(
  settings: DailySummarySettings = AJUSTES,
  plantillas: MessageTemplate[] | null = [RESUMEN_DIARIO, OTRA, PAUSADA, CON_PARAMETROS],
  motivo: string | null = null,
) {
  return render(
    <PlantillaDelResumenForm businessId={NEGOCIO} settings={settings} plantillas={plantillas} motivo={motivo} />,
  );
}

function desplegable(): HTMLSelectElement {
  return screen.getByLabelText("Plantilla") as HTMLSelectElement;
}

async function loQueSeMando(): Promise<FormData> {
  await waitFor(() => expect(guardar).toHaveBeenCalledTimes(1));
  const [negocio, , datos] = guardar.mock.calls[0] as [string, unknown, FormData];
  expect(negocio).toBe(NEGOCIO);
  return datos;
}

describe("la plantilla del negocio", () => {
  it("AC03: ensena la elegida una vez, con su estado en Meta y lo que dice", () => {
    pintar();

    expect(screen.getByText("resumen_diario (es_CO)", { selector: "span" })).toBeTruthy();
    expect(screen.getByText("Aprobada")).toBeTruthy();
    expect(screen.getByText(/Hola Mauricio 👋/).textContent).toBe(RESUMEN_DIARIO.preview);
    expect(desplegable().value).toBe("resumen_diario|es_CO");
  });

  it("solo ofrece las de su cuenta aprobadas y sin parametros", () => {
    pintar();

    const opciones = Array.from(desplegable().options).map((o) => o.value);
    expect(opciones).toEqual(["", "resumen_diario|es_CO", "resumen_v2|es"]);
  });

  it("si Meta la paso a pausada, lo dice y no la deja elegida en el desplegable", () => {
    pintar(
      { ...AJUSTES, outOfWindowTemplate: { ...AJUSTES.outOfWindowTemplate!, name: "pausada" } },
    );

    expect(screen.getByText("Pausada")).toBeTruthy();
    expect(desplegable().value, "un valor sin opcion mandaria otra cosa").toBe("");
  });

  it("si ya no existe en la cuenta, lo dice", () => {
    pintar(
      { ...AJUSTES, outOfWindowTemplate: { ...AJUSTES.outOfWindowTemplate!, name: "borrada" } },
    );

    expect(screen.getByText(/Ya no existe en tu cuenta/)).toBeTruthy();
  });

  it("si es de otra cuenta, lo dice: hay que elegir una de la conectada", () => {
    pintar({
      ...AJUSTES,
      outOfWindowTemplate: { ...AJUSTES.outOfWindowTemplate!, wabaId: "999", fromConnectedAccount: false },
    });

    expect(screen.getByText(/Es de otra cuenta de WhatsApp Business/)).toBeTruthy();
    expect(desplegable().value).toBe("");
  });

  it("AC08: sin plantilla elegida lo dice: fuera de la ventana no se le pregunta a nadie", () => {
    pintar({ ...AJUSTES, outOfWindowTemplate: null });

    expect(screen.getByText(/Sin plantilla: fuera de la ventana no se le pregunta a nadie/)).toBeTruthy();
    expect(desplegable().value).toBe("");
  });

  it("sin cuenta de WhatsApp Business no hay que elegir: dice donde conectarla", () => {
    pintar({ ...AJUSTES, outOfWindowTemplate: null, whatsappBusinessAccountId: null }, null);

    expect(screen.getByRole("link", { name: "Plantillas" }).getAttribute("href")).toBe("/plantillas");
    expect(screen.queryByLabelText("Plantilla")).toBeNull();
  });

  it("si no se pudieron leer las plantillas, lo dice con el motivo", () => {
    pintar(AJUSTES, null, "502 No se pudo listar las plantillas en Meta");

    expect(screen.getByText(/No se pudieron leer las plantillas de tu cuenta: 502/)).toBeTruthy();
    expect(screen.getByText("resumen_diario (es_CO)", { selector: "span" }), "la elegida se sigue viendo").toBeTruthy();
  });

  it("guardar manda nombre e idioma juntos; la cuenta no viaja", async () => {
    guardar.mockResolvedValue({ savedAt: 1 });
    pintar();

    fireEvent.change(desplegable(), { target: { value: "resumen_v2|es" } });
    fireEvent.click(screen.getByRole("button", { name: /Guardar plantilla/ }));

    const datos = await loQueSeMando();
    expect(Array.from(datos.keys())).toEqual(["template"]);
    expect(datos.get("template")).toBe("resumen_v2|es");
  });

  it("elegir Sin plantilla la quita", async () => {
    guardar.mockResolvedValue({ savedAt: 1 });
    pintar();

    fireEvent.change(desplegable(), { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: /Guardar plantilla/ }));

    expect((await loQueSeMando()).get("template")).toBe("");
  });

  it("si el backend la rechaza, lo dice", async () => {
    guardar.mockResolvedValue({ error: "La plantilla resumen_v2 (es) no existe en la cuenta de WhatsApp Business de este negocio." });
    pintar();

    fireEvent.change(desplegable(), { target: { value: "resumen_v2|es" } });
    fireEvent.click(screen.getByRole("button", { name: /Guardar plantilla/ }));

    expect(await screen.findByText(/no existe en la cuenta de WhatsApp Business de este negocio/)).toBeTruthy();
    expect(desplegable().value).toBe("resumen_v2|es");
  });
});
