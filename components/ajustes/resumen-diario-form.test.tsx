import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { DailySummarySettings } from "@/types";

// Las acciones son de servidor: aqui se prueba la pantalla, no el viaje al
// backend. La del aprendizaje viene con horaLegible, que se comparte para que
// las dos pantallas digan la hora igual.
const guardar = vi.fn();
vi.mock("@/lib/actions/resumen-diario", () => ({
  saveDailySummaryAction: (...args: unknown[]) => guardar(...args),
}));
vi.mock("@/lib/actions/aprendizaje-automatico", () => ({ saveVoiceLearningAction: vi.fn() }));

const { ResumenDiarioForm } = await import("./resumen-diario-form");

afterEach(() => {
  cleanup();
  guardar.mockReset();
});

const NEGOCIO = "b1";

const AJUSTES: DailySummarySettings = {
  enabled: true,
  sendAt: "18:00",
  defaultSendAt: "18:00",
  timeZone: "America/Bogota",
  selectedAssistantChannelIds: ["c1"],
  templateAssistantChannelIds: [],
  eligibleChannels: [
    { id: "c1", phone: "+573001111111", label: "Mauricio" },
    { id: "c2", phone: "+573002222222", label: "Asistente" },
    { id: "c3", phone: "+573003333333", label: null },
  ],
  suspendedRecipients: 0,
  outOfWindowTemplate: {
    name: "resumen_diario",
    language: "es_CO",
    wabaId: "1029384756",
    fromConnectedAccount: true,
  },
  whatsappBusinessAccountId: "1029384756",
};

/** Mauricio elegido y marcado para preguntarle con la plantilla del negocio. */
const CON_PLANTILLA: DailySummarySettings = {
  ...AJUSTES,
  templateAssistantChannelIds: ["c1"],
};

function pintar(settings: DailySummarySettings = AJUSTES) {
  return render(<ResumenDiarioForm businessId={NEGOCIO} settings={settings} />);
}

function interruptor(): HTMLInputElement {
  return screen.getByRole("checkbox", { name: /Activar resumen diario/ }) as HTMLInputElement;
}

function hora(): HTMLInputElement {
  return screen.getByLabelText("Hora de envio") as HTMLInputElement;
}

function numero(nombre: RegExp): HTMLInputElement {
  return screen.getByRole("checkbox", { name: nombre }) as HTMLInputElement;
}

/** La casilla de la plantilla de ese numero; solo existe mientras esta elegido. */
function plantillaDe(nombre: RegExp): HTMLInputElement {
  const grupo = screen.getByRole("group", { name: nombre });
  return within(grupo).getByRole("checkbox", { name: "Solicitar confirmacion" }) as HTMLInputElement;
}

function grupoDePlantilla(nombre: RegExp): HTMLElement | null {
  return screen.queryByRole("group", { name: nombre });
}

function pulsarGuardar() {
  fireEvent.click(screen.getByRole("button", { name: /Guardar resumen diario/ }));
}

async function loQueSeMando(llamada = 0): Promise<FormData> {
  await waitFor(() => expect(guardar).toHaveBeenCalledTimes(llamada + 1));
  const [negocio, , datos] = guardar.mock.calls[llamada] as [string, unknown, FormData];
  expect(negocio).toBe(NEGOCIO);
  return datos;
}

describe("lo que se ensena al cargar", () => {
  it("el interruptor, la hora en hora de Colombia y el estado guardado", () => {
    pintar();

    expect(interruptor().checked).toBe(true);
    expect(hora().value).toBe("18:00");
    expect(screen.getByText(/Hora de Colombia \(America\/Bogota\)/)).toBeTruthy();
    expect(screen.getByText("Activado, a las 6:00 pm")).toBeTruthy();
  });

  it("apagado lo dice", () => {
    pintar({ ...AJUSTES, enabled: false });

    expect(interruptor().checked).toBe(false);
    expect(screen.getByText("Desactivado")).toBeTruthy();
  });

  it("los numeros que se pueden elegir, con su nombre y su telefono, y los elegidos marcados", () => {
    pintar();

    expect(numero(/Mauricio/).checked).toBe(true);
    expect(numero(/Asistente/).checked).toBe(false);
    expect(screen.getByText("+573001111111")).toBeTruthy();
    // Sin nombre, el telefono hace de nombre: no se inventa uno.
    expect(numero(/\+573003333333/).checked).toBe(false);
    expect(screen.getAllByRole("checkbox", { name: /\+57|Mauricio|Asistente/ })).toHaveLength(3);
  });

  it("no hay donde escribir un telefono a mano", () => {
    pintar();

    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("sin numeros autorizados y activos, lo dice y no hay nada que marcar", () => {
    pintar({ ...AJUSTES, selectedAssistantChannelIds: [], templateAssistantChannelIds: [], eligibleChannels: [] });

    expect(
      screen.getByText(
        "No hay numeros autorizados y activos disponibles para recibir el resumen diario.",
      ),
    ).toBeTruthy();
    expect(screen.getAllByRole("checkbox")).toHaveLength(1);
  });

  it("si hay elegidos suspendidos, cuenta que siguen elegidos", () => {
    pintar({ ...AJUSTES, suspendedRecipients: 2 });

    expect(screen.getByText(/2 numeros elegidos estan suspendidos/)).toBeTruthy();
  });

});

describe("guardar", () => {
  it("manda el interruptor apagado y la hora nueva", async () => {
    guardar.mockResolvedValue({ savedAt: 1, settings: { ...AJUSTES, enabled: false, sendAt: "19:30" } });
    pintar();

    fireEvent.click(interruptor());
    fireEvent.change(hora(), { target: { value: "19:30" } });
    pulsarGuardar();

    const datos = await loQueSeMando();
    expect(datos.get("enabled")).toBeNull();
    expect(datos.get("sendAt")).toBe("19:30");
    expect(await screen.findByText("Guardado.")).toBeTruthy();
    expect(screen.getByText("Desactivado"), "el estado es el que devolvio el servidor").toBeTruthy();
  });

  it("encender manda el interruptor puesto", async () => {
    guardar.mockResolvedValue({ savedAt: 1, settings: AJUSTES });
    pintar({ ...AJUSTES, enabled: false });

    fireEvent.click(interruptor());
    pulsarGuardar();

    expect((await loQueSeMando()).get("enabled")).toBe("on");
  });

  it("marcar y desmarcar uno a uno, y se mandan todos los marcados", async () => {
    guardar.mockResolvedValue({
      savedAt: 1,
      settings: { ...AJUSTES, selectedAssistantChannelIds: ["c2", "c3"] },
    });
    pintar();

    fireEvent.click(numero(/Mauricio/));
    fireEvent.click(numero(/Asistente/));
    fireEvent.click(numero(/\+573003333333/));
    expect(numero(/Mauricio/).checked).toBe(false);
    expect(numero(/Asistente/).checked).toBe(true);
    pulsarGuardar();

    expect((await loQueSeMando()).getAll("recipients")).toEqual(["c2", "c3"]);
  });

  it("sin nadie marcado, la lista va vacia", async () => {
    guardar.mockResolvedValue({ savedAt: 1, settings: { ...AJUSTES, selectedAssistantChannelIds: [] } });
    pintar();

    fireEvent.click(numero(/Mauricio/));
    pulsarGuardar();

    expect((await loQueSeMando()).getAll("recipients")).toEqual([]);
  });

  it("si el servidor no guardo, lo dice y lo elegido sigue en pantalla para reintentar", async () => {
    guardar.mockResolvedValueOnce({ error: "No tienes permiso para esta accion" });
    pintar();

    fireEvent.click(numero(/Asistente/));
    fireEvent.change(hora(), { target: { value: "07:00" } });
    pulsarGuardar();

    expect(await screen.findByText("No tienes permiso para esta accion")).toBeTruthy();
    expect(screen.queryByText("Guardado.")).toBeNull();
    expect(numero(/Asistente/).checked).toBe(true);
    expect(hora().value).toBe("07:00");
    expect(screen.getByText("Activado, a las 6:00 pm"), "el estado sigue siendo el guardado").toBeTruthy();

    guardar.mockResolvedValueOnce({ savedAt: 2, settings: AJUSTES });
    pulsarGuardar();
    const datos = await loQueSeMando(1);
    expect(datos.getAll("recipients")).toEqual(["c1", "c2"]);
    expect(datos.get("sendAt")).toBe("07:00");
  });

  it("un error de la hora sale junto al campo", async () => {
    guardar.mockResolvedValue({ fieldErrors: { sendAt: "Elige una hora, por ejemplo 18:00" } });
    pintar();

    pulsarGuardar();

    expect(await screen.findByText("Elige una hora, por ejemplo 18:00")).toBeTruthy();
    expect(hora().getAttribute("aria-invalid")).toBe("true");
  });
});

describe("la plantilla fuera de la ventana de 24 horas", () => {
  it("cada elegido tiene su casilla; los no elegidos no", () => {
    pintar();

    expect(plantillaDe(/Mauricio/).checked).toBe(false);
    expect(grupoDePlantilla(/Asistente/)).toBeNull();
    expect(grupoDePlantilla(/\+573003333333/)).toBeNull();
  });

  it("sale marcada si participa", () => {
    pintar(CON_PLANTILLA);

    expect(plantillaDe(/Mauricio/).checked).toBe(true);
  });

  it("AC03: el destinatario no elige plantilla: ni nombre ni texto por persona", () => {
    pintar(CON_PLANTILLA);

    const grupo = grupoDePlantilla(/Mauricio/)!;
    expect(within(grupo).queryByText(/resumen_diario/)).toBeNull();
    expect(within(grupo).queryByRole("combobox")).toBeNull();
    expect(screen.queryByText(/Hola Mauricio/)).toBeNull();
  });

  it("sin plantilla del negocio, avisa que marcarlos no basta", () => {
    pintar({ ...CON_PLANTILLA, outOfWindowTemplate: null });

    expect(screen.getByText(/no tiene plantilla elegida/)).toBeTruthy();
    expect(plantillaDe(/Mauricio/).checked, "la casilla se conserva").toBe(true);
  });

  it("marcarla manda a ese destinatario entre los que participan", async () => {
    guardar.mockResolvedValue({ savedAt: 1, settings: CON_PLANTILLA });
    pintar();

    fireEvent.click(plantillaDe(/Mauricio/));
    pulsarGuardar();

    const datos = await loQueSeMando();
    expect(datos.getAll("templateRecipients")).toEqual(["c1"]);
    expect(datos.getAll("recipients")).toEqual(["c1"]);
  });

  it("desmarcarla manda la lista vacia: deja de participar", async () => {
    guardar.mockResolvedValue({ savedAt: 1, settings: AJUSTES });
    pintar(CON_PLANTILLA);

    fireEvent.click(plantillaDe(/Mauricio/));
    pulsarGuardar();

    expect((await loQueSeMando()).getAll("templateRecipients")).toEqual([]);
  });

  it("AC05: a uno recien elegido se le puede marcar en el mismo guardado, sin tocar a los demas", async () => {
    guardar.mockResolvedValue({ savedAt: 1, settings: AJUSTES });
    pintar();

    fireEvent.click(numero(/Asistente/));
    expect(plantillaDe(/Asistente/).checked, "nace sin participar").toBe(false);
    fireEvent.click(plantillaDe(/Asistente/));
    pulsarGuardar();

    const datos = await loQueSeMando();
    expect(datos.getAll("recipients")).toEqual(["c1", "c2"]);
    expect(datos.getAll("templateRecipients")).toEqual(["c2"]);
  });

  it("quitar al destinatario se lleva su casilla: no se manda una casilla sin destinatario", async () => {
    guardar.mockResolvedValue({ savedAt: 1, settings: AJUSTES });
    pintar(CON_PLANTILLA);

    fireEvent.click(numero(/Mauricio/));
    pulsarGuardar();

    expect(grupoDePlantilla(/Mauricio/)).toBeNull();
    const datos = await loQueSeMando();
    expect(datos.getAll("recipients")).toEqual([]);
    expect(datos.getAll("templateRecipients")).toEqual([]);
  });

  it("con un backend anterior, que no manda quien participa, no se ensena la casilla y lo demas sirve", async () => {
    guardar.mockResolvedValue({ savedAt: 1, settings: AJUSTES });
    const deAntes: Partial<DailySummarySettings> = { ...AJUSTES };
    delete deAntes.templateAssistantChannelIds;
    delete deAntes.outOfWindowTemplate;
    delete deAntes.whatsappBusinessAccountId;
    pintar(deAntes as DailySummarySettings);

    expect(numero(/Mauricio/).checked).toBe(true);
    expect(grupoDePlantilla(/Mauricio/)).toBeNull();
    pulsarGuardar();

    expect((await loQueSeMando()).getAll("recipients")).toEqual(["c1"]);
  });

  it("si el servidor no guardo, la casilla sigue como la dejaron para reintentar", async () => {
    guardar.mockResolvedValueOnce({ error: "Para preguntarle con la plantilla, primero eligelo." });
    pintar();

    fireEvent.click(plantillaDe(/Mauricio/));
    pulsarGuardar();

    expect(await screen.findByText("Para preguntarle con la plantilla, primero eligelo.")).toBeTruthy();
    expect(plantillaDe(/Mauricio/).checked).toBe(true);
  });
});

describe("cuando cambian los numeros de arriba", () => {
  it("uno recien autorizado aparece sin marcar, y lo que se llevaba marcado se queda", () => {
    const { rerender } = pintar();
    fireEvent.click(numero(/Asistente/));

    rerender(
      <ResumenDiarioForm
        businessId={NEGOCIO}
        settings={{
          ...AJUSTES,
          eligibleChannels: [
            ...AJUSTES.eligibleChannels,
            { id: "c4", phone: "+573004444444", label: "Nuevo" },
          ],
        }}
      />,
    );

    expect(numero(/Nuevo/).checked).toBe(false);
    expect(numero(/Asistente/).checked).toBe(true);
    expect(numero(/Mauricio/).checked).toBe(true);
  });

  it("uno que se suspende desaparece y ya no se manda", async () => {
    guardar.mockResolvedValue({ savedAt: 1, settings: AJUSTES });
    const { rerender } = pintar();
    fireEvent.click(numero(/Asistente/));

    rerender(
      <ResumenDiarioForm
        businessId={NEGOCIO}
        settings={{
          ...AJUSTES,
          eligibleChannels: AJUSTES.eligibleChannels.filter((c) => c.id !== "c2"),
        }}
      />,
    );
    pulsarGuardar();

    expect(screen.queryByRole("checkbox", { name: /Asistente/ })).toBeNull();
    expect((await loQueSeMando()).getAll("recipients")).toEqual(["c1"]);
  });
});
