import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { ContextResetChannel, ContextResetSettings } from "@/types";

// La accion es de servidor: aqui se prueba la pantalla, no el viaje al backend.
vi.mock("@/lib/actions/context-reset", () => ({
  saveContextResetAction: vi.fn(),
}));

const { ContextResetForm } = await import("./context-reset-form");

afterEach(cleanup);

function canal(
  channel: string,
  label: string,
  datos: Partial<ContextResetChannel> = {},
): ContextResetChannel {
  return { channel, label, connected: true, enabled: false, hours: 48, enabledSince: null, ...datos };
}

/** Como lo manda el backend: los cuatro canales, conectados o no, apagados. */
const POR_DEFECTO: ContextResetSettings = {
  minHours: 1,
  maxHours: 2160,
  suggestedHours: 48,
  channels: [
    canal("WHATSAPP", "WhatsApp"),
    canal("INSTAGRAM", "Instagram"),
    canal("FACEBOOK", "Messenger", { connected: false }),
    canal("EMAIL", "Correo", { connected: false }),
  ],
};

function con(cambios: Record<string, Partial<ContextResetChannel>>): ContextResetSettings {
  return {
    ...POR_DEFECTO,
    channels: POR_DEFECTO.channels.map((c) => ({ ...c, ...(cambios[c.channel] ?? {}) })),
  };
}

function pintar(settings: ContextResetSettings = POR_DEFECTO) {
  render(<ContextResetForm businessId="b1" settings={settings} />);
}

function fila(nombre: string) {
  return within(screen.getByRole("listitem", { name: nombre }));
}

function casilla(nombre = "WhatsApp"): HTMLInputElement {
  return fila(nombre).getByRole("checkbox", { name: /Empezar una atencion nueva/ }) as HTMLInputElement;
}

function plazo(nombre = "WhatsApp"): HTMLSelectElement {
  return fila(nombre).getByLabelText("Tiempo sin actividad") as HTMLSelectElement;
}

describe("el reinicio del contexto en ajustes", () => {
  it("tiene su titulo y explica que el historial y los pedidos se conservan", () => {
    pintar();

    expect(screen.getByText("Reinicio del contexto por inactividad")).toBeTruthy();
    expect(
      screen.getByText(
        /Permite iniciar una nueva atencion comercial cuando un cliente vuelve a escribir despues de un tiempo sin actividad\. El historial y los pedidos registrados se conservan\./,
      ),
    ).toBeTruthy();
  });

  it("nace apagado, con el plazo sugerido de 48 horas", () => {
    pintar();

    expect(casilla().checked).toBe(false);
    expect(plazo().value).toBe("48");
    expect(fila("WhatsApp").getByText(/Sugerido: 48 horas/)).toBeTruthy();
  });

  it("ofrece 12, 24, 48 y 72 horas o un plazo personalizado", () => {
    pintar();

    expect(Array.from(plazo().options).map((o) => o.value)).toEqual(["12", "24", "48", "72", "custom"]);
  });

  it("personalizado pide la cantidad y la unidad (horas o dias)", () => {
    pintar();

    expect(fila("WhatsApp").queryByLabelText("Cuanto tiempo")).toBeNull();
    fireEvent.change(plazo(), { target: { value: "custom" } });

    expect(fila("WhatsApp").getByLabelText("Cuanto tiempo")).toBeTruthy();
    const unidad = fila("WhatsApp").getByLabelText("Unidad") as HTMLSelectElement;
    expect(Array.from(unidad.options).map((o) => o.value)).toEqual(["hours", "days"]);
  });

  it("lo guardado en dias exactos que no es un sugerido se muestra en dias", () => {
    pintar(con({ WHATSAPP: { enabled: true, hours: 120 } }));

    expect(casilla().checked).toBe(true);
    expect(plazo().value).toBe("custom");
    expect((fila("WhatsApp").getByLabelText("Cuanto tiempo") as HTMLInputElement).value).toBe("5");
    expect((fila("WhatsApp").getByLabelText("Unidad") as HTMLSelectElement).value).toBe("days");
  });

  it("lo guardado en horas sueltas se muestra en horas", () => {
    pintar(con({ WHATSAPP: { hours: 36 } }));

    expect(plazo().value).toBe("custom");
    expect((fila("WhatsApp").getByLabelText("Cuanto tiempo") as HTMLInputElement).value).toBe("36");
    expect((fila("WhatsApp").getByLabelText("Unidad") as HTMLSelectElement).value).toBe("hours");
  });

  it("deja claro que no es el cierre automatico ni archiva", () => {
    pintar();

    expect(screen.getByText(/No cierra ni archiva la conversacion/)).toBeTruthy();
    expect(screen.getByText(/Es distinto del cierre automatico/)).toBeTruthy();
    expect(screen.getByText("se conservan")).toBeTruthy();
  });

  it("apagado dice que el contexto se conserva", () => {
    pintar();

    expect(fila("WhatsApp").getByText(/Apagado: las conversaciones de WhatsApp conservan su contexto/)).toBeTruthy();
    fireEvent.click(casilla());
    expect(fila("WhatsApp").queryByText(/Apagado:/)).toBeNull();
  });
});

describe("el reinicio por canal", () => {
  it("una fila por canal conectado; los que no estan conectados no salen", () => {
    pintar();

    expect(screen.getAllByRole("listitem").map((li) => li.getAttribute("aria-label"))).toEqual([
      "WhatsApp",
      "Instagram",
    ]);
  });

  it("cada canal tiene lo suyo", () => {
    pintar(con({ INSTAGRAM: { enabled: true, hours: 24 } }));

    expect(casilla("WhatsApp").checked).toBe(false);
    expect(casilla("Instagram").checked).toBe(true);
    expect(plazo("Instagram").value).toBe("24");
    fireEvent.click(casilla("WhatsApp"));
    expect(casilla("Instagram").checked).toBe(true);
  });

  it("sin canales conectados no hay filas ni boton", () => {
    pintar(con({ WHATSAPP: { connected: false }, INSTAGRAM: { connected: false } }));

    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
    expect(screen.queryByRole("button", { name: /Guardar cambios/ })).toBeNull();
  });

  it("un backend sin channels no rompe la pantalla", () => {
    pintar({ ...POR_DEFECTO, channels: undefined as unknown as ContextResetChannel[] });

    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
  });
});
