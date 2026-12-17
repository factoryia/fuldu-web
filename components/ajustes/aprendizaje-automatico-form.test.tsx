import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { VoiceLearningSettings } from "@/types";

// La accion es de servidor: aqui se prueba la pantalla, no el viaje al backend.
const guardar = vi.fn();
vi.mock("@/lib/actions/aprendizaje-automatico", () => ({
  saveVoiceLearningAction: (...args: unknown[]) => guardar(...args),
}));

const { AprendizajeAutomaticoForm, horaLegible } = await import("./aprendizaje-automatico-form");

afterEach(() => {
  cleanup();
  guardar.mockReset();
});

const NEGOCIO = "b1";

const ENCENDIDO: VoiceLearningSettings = {
  enabled: true,
  runAt: "02:00",
  defaultRunAt: "02:00",
  timeZone: "America/Bogota",
  nextRunAt: "2026-09-23T07:00:00Z",
  runPending: false,
  lastRunStartedAt: null,
  lastRunFinishedAt: null,
  lastRunLearned: 0,
  lastRunFailed: 0,
  lastRunUnfinished: false,
};

function pintar(settings: VoiceLearningSettings = ENCENDIDO) {
  render(<AprendizajeAutomaticoForm businessId={NEGOCIO} settings={settings} />);
}

function interruptor(): HTMLInputElement {
  return screen.getByRole("checkbox", { name: /Activar aprendizaje automatico/ }) as HTMLInputElement;
}

function hora(): HTMLInputElement {
  return screen.getByLabelText("Hora del repaso diario") as HTMLInputElement;
}

describe("el estado del aprendizaje automatico", () => {
  it("encendido: lo dice, con la hora y cuando es el proximo repaso", () => {
    pintar();

    expect(screen.getByText("Activo, a las 2:00 am")).toBeTruthy();
    expect(screen.getByText(/^Proximo repaso: /)).toBeTruthy();
    expect(interruptor().checked).toBe(true);
    expect(hora().value).toBe("02:00");
    expect(screen.getByText(/Hora de Colombia \(America\/Bogota\)/)).toBeTruthy();
  });

  it("apagado: lo dice y no inventa un proximo repaso", () => {
    pintar({ ...ENCENDIDO, enabled: false, nextRunAt: null });

    expect(screen.getByText("Apagado")).toBeTruthy();
    expect(screen.getByText("No aprende solo mientras este apagado.")).toBeTruthy();
    expect(interruptor().checked).toBe(false);
    expect(screen.queryByText(/^Proximo repaso: /)).toBeNull();
  });

  it("recuerda que aprender a mano no depende de esto", () => {
    pintar({ ...ENCENDIDO, enabled: false, nextRunAt: null });

    expect(screen.getByText(/Aprender de este chat sigue\s+funcionando igual/)).toBeTruthy();
  });

  it("si el de hoy esta pendiente, dice que sale en minutos", () => {
    pintar({ ...ENCENDIDO, runPending: true });

    expect(screen.getByText(/corre en los proximos minutos/)).toBeTruthy();
  });

  it("sin ningun repaso todavia, lo dice", () => {
    pintar();

    expect(screen.getByText("Todavia no ha corrido ningun repaso.")).toBeTruthy();
  });

  it("el ultimo repaso con lo que aprendio y lo que fallo", () => {
    pintar({
      ...ENCENDIDO,
      lastRunStartedAt: "2026-09-22T07:00:00Z",
      lastRunFinishedAt: "2026-09-22T07:03:00Z",
      lastRunLearned: 3,
      lastRunFailed: 1,
    });

    const linea = screen.getByText(/^Ultimo repaso: /).textContent ?? "";
    expect(linea).toContain("3 chats aprendidos");
    expect(linea).toContain("1 con error");
  });

  it("un repaso que no termino no se cuenta como terminado", () => {
    pintar({
      ...ENCENDIDO,
      lastRunStartedAt: "2026-09-22T07:00:00Z",
      lastRunUnfinished: true,
    });

    expect(screen.getByText(/no ha terminado/)).toBeTruthy();
  });
});

describe("guardar", () => {
  it("manda lo que se eligio y ensena lo que quedo guardado", async () => {
    guardar.mockResolvedValue({
      savedAt: 1,
      settings: { ...ENCENDIDO, enabled: false, runAt: "03:30", nextRunAt: null },
    });
    pintar();

    fireEvent.click(interruptor());
    fireEvent.change(hora(), { target: { value: "03:30" } });
    fireEvent.click(screen.getByRole("button", { name: /Guardar cambios/ }));

    await waitFor(() => expect(guardar).toHaveBeenCalledTimes(1));
    const [negocio, , datos] = guardar.mock.calls[0] as [string, unknown, FormData];
    expect(negocio).toBe(NEGOCIO);
    expect(datos.get("enabled")).toBeNull();
    expect(datos.get("runAt")).toBe("03:30");

    expect(await screen.findByText(/Guardado\. El cambio aplica desde la siguiente vuelta/)).toBeTruthy();
    expect(screen.getByText("Apagado")).toBeTruthy();
  });

  it("encender manda el interruptor puesto", async () => {
    guardar.mockResolvedValue({ savedAt: 1, settings: ENCENDIDO });
    pintar({ ...ENCENDIDO, enabled: false, nextRunAt: null });

    fireEvent.click(interruptor());
    fireEvent.click(screen.getByRole("button", { name: /Guardar cambios/ }));

    await waitFor(() => expect(guardar).toHaveBeenCalledTimes(1));
    const datos = guardar.mock.calls[0][2] as FormData;
    expect(datos.get("enabled")).toBe("on");
    expect(await screen.findByText("Activo, a las 2:00 am")).toBeTruthy();
  });

  it("si el servidor no guardo, lo dice y no finge que si", async () => {
    guardar.mockResolvedValue({ error: "No tienes permiso para esta accion" });
    pintar();

    fireEvent.click(screen.getByRole("button", { name: /Guardar cambios/ }));

    expect(await screen.findByText("No tienes permiso para esta accion")).toBeTruthy();
    expect(screen.queryByText(/Guardado\./)).toBeNull();
    expect(screen.getByText("Activo, a las 2:00 am"), "el estado sigue siendo el guardado").toBeTruthy();
  });

  it("si falla, lo que se eligio sigue en pantalla para reintentar, y se reintenta igual", async () => {
    guardar.mockResolvedValueOnce({ error: "No se pudo guardar. Intenta de nuevo." });
    pintar();

    fireEvent.click(interruptor());
    fireEvent.change(hora(), { target: { value: "03:30" } });
    fireEvent.click(screen.getByRole("button", { name: /Guardar cambios/ }));
    await screen.findByText("No se pudo guardar. Intenta de nuevo.");

    // Un formulario que vuelve solo a lo de antes haria que el reintento
    // mandara, sin decirlo, lo contrario de lo que se eligio.
    expect(interruptor().checked).toBe(false);
    expect(hora().value).toBe("03:30");

    guardar.mockResolvedValueOnce({ savedAt: 2, settings: { ...ENCENDIDO, enabled: false, runAt: "03:30" } });
    fireEvent.click(screen.getByRole("button", { name: /Guardar cambios/ }));

    await waitFor(() => expect(guardar).toHaveBeenCalledTimes(2));
    const datos = guardar.mock.calls[1][2] as FormData;
    expect(datos.get("enabled")).toBeNull();
    expect(datos.get("runAt")).toBe("03:30");
  });

  it("un error de la hora sale junto al campo", async () => {
    guardar.mockResolvedValue({ fieldErrors: { runAt: "Elige una hora, por ejemplo 02:00" } });
    pintar();

    fireEvent.click(screen.getByRole("button", { name: /Guardar cambios/ }));

    expect(await screen.findByText("Elige una hora, por ejemplo 02:00")).toBeTruthy();
    expect(hora().getAttribute("aria-invalid")).toBe("true");
  });
});

describe("la hora, como se dice aqui", () => {
  it("de 12 horas con am y pm", () => {
    expect(horaLegible("02:00")).toBe("2:00 am");
    expect(horaLegible("00:30")).toBe("12:30 am");
    expect(horaLegible("12:00")).toBe("12:00 pm");
    expect(horaLegible("23:15")).toBe("11:15 pm");
  });
});
