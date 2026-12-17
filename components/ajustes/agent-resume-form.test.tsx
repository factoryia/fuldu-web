import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { AgentResumeChannel, AgentResumeSettings } from "@/types";

// La accion es de servidor: aqui se prueba la pantalla, no el viaje al backend.
vi.mock("@/lib/actions/agent-resume", () => ({
  saveAgentResumeAction: vi.fn(),
}));

const { AgentResumeForm } = await import("./agent-resume-form");

afterEach(cleanup);

function canal(
  channel: string,
  label: string,
  datos: Partial<AgentResumeChannel> = {},
): AgentResumeChannel {
  return { channel, label, connected: true, enabled: false, hours: 24, ...datos };
}

/** Como lo manda el backend: los cuatro canales, conectados o no. */
const POR_DEFECTO: AgentResumeSettings = {
  enabled: false,
  hours: 24,
  minHours: 1,
  maxHours: 720,
  suggestedHours: 24,
  channels: [
    canal("WHATSAPP", "WhatsApp"),
    canal("INSTAGRAM", "Instagram"),
    canal("FACEBOOK", "Messenger", { connected: false }),
    canal("EMAIL", "Correo", { connected: false }),
  ],
};

function con(cambios: Record<string, Partial<AgentResumeChannel>>): AgentResumeSettings {
  return {
    ...POR_DEFECTO,
    channels: POR_DEFECTO.channels.map((c) => ({ ...c, ...(cambios[c.channel] ?? {}) })),
  };
}

function pintar(settings: AgentResumeSettings = POR_DEFECTO) {
  render(<AgentResumeForm businessId="b1" settings={settings} />);
}

function fila(nombre: string) {
  return within(screen.getByRole("listitem", { name: nombre }));
}

function casilla(nombre = "WhatsApp"): HTMLInputElement {
  return fila(nombre).getByRole("checkbox", { name: /Volver a encender el agente/ }) as HTMLInputElement;
}

function horas(nombre = "WhatsApp"): HTMLInputElement {
  return fila(nombre).getByLabelText("Encenderlo de nuevo tras") as HTMLInputElement;
}

const AYUDA_INSTAGRAM =
  /Los chats de Instagram en los que apaguen el agente seguiran apagados hasta que alguien lo encienda manualmente\. El agente continuara atendiendo normalmente los demas chats de Instagram\./;

describe("la retoma del agente en ajustes", () => {
  it("nace desmarcada aunque sugiera 24 horas", () => {
    pintar();

    expect(casilla().checked).toBe(false);
    expect(horas().value).toBe("24");
    expect(fila("WhatsApp").getByText(/Sugerido: 24 horas/)).toBeTruthy();
  });

  it("el campo nunca se deshabilita: si no, guardar desmarcada fallaria", () => {
    pintar();

    expect(horas().disabled).toBe(false);
    fireEvent.click(casilla());
    expect(casilla().checked).toBe(true);
    fireEvent.click(casilla());
    expect(horas().disabled).toBe(false);
    expect(horas("Instagram").disabled).toBe(false);
  });

  it("los limites vienen del backend", () => {
    pintar();

    expect(horas().min).toBe("1");
    expect(horas().max).toBe("720");
  });

  it("encendida muestra lo guardado", () => {
    pintar(con({ WHATSAPP: { enabled: true, hours: 8 } }));

    expect(casilla().checked).toBe(true);
    expect(horas().value).toBe("8");
  });

  it("dice que no le escribe a nadie y que la persona asignada sigue", () => {
    pintar();

    expect(screen.getByText(/No le escribe a nadie/)).toBeTruthy();
    expect(screen.getByText("sigue con esa persona")).toBeTruthy();
  });
});

describe("la retoma por canal", () => {
  it("una fila por canal conectado; los que no estan conectados no salen", () => {
    pintar();

    expect(screen.getAllByRole("listitem").map((li) => li.getAttribute("aria-label"))).toEqual([
      "WhatsApp",
      "Instagram",
    ]);
    expect(screen.queryByRole("listitem", { name: "Messenger" })).toBeNull();
    expect(screen.queryByRole("listitem", { name: "Correo" })).toBeNull();
  });

  it("los nombres de los canales son los del backend", () => {
    pintar(con({ FACEBOOK: { connected: true } }));

    expect(screen.getByRole("listitem", { name: "Messenger" })).toBeTruthy();
    expect(casilla("Messenger").name).toBe("agentResumeEnabled:FACEBOOK");
    expect(horas("Messenger").name).toBe("hours:FACEBOOK");
  });

  it("WhatsApp es una sola fila: el backend ya agrupa YCloud y Meta", () => {
    pintar();

    expect(screen.getAllByRole("listitem", { name: "WhatsApp" })).toHaveLength(1);
  });

  it("cada canal con lo suyo: WhatsApp a 24 horas encendida, Instagram apagada, Messenger a 12", () => {
    pintar(
      con({
        WHATSAPP: { enabled: true, hours: 24 },
        INSTAGRAM: { enabled: false, hours: 24 },
        FACEBOOK: { connected: true, enabled: true, hours: 12 },
      }),
    );

    expect(casilla("WhatsApp").checked).toBe(true);
    expect(horas("WhatsApp").value).toBe("24");
    expect(casilla("Instagram").checked).toBe(false);
    expect(casilla("Messenger").checked).toBe(true);
    expect(horas("Messenger").value).toBe("12");
  });

  it("marcar un canal no toca los otros", () => {
    pintar();

    fireEvent.click(casilla("Instagram"));

    expect(casilla("Instagram").checked).toBe(true);
    expect(casilla("WhatsApp").checked).toBe(false);
  });

  it("Instagram sin retoma explica que la atencion del canal sigue; al marcarla, el aviso se va", () => {
    pintar(con({ WHATSAPP: { enabled: true } }));

    expect(fila("Instagram").getByText(AYUDA_INSTAGRAM)).toBeTruthy();
    expect(fila("WhatsApp").queryByText(/seguiran apagados/)).toBeNull();

    fireEvent.click(casilla("Instagram"));

    expect(fila("Instagram").queryByText(AYUDA_INSTAGRAM)).toBeNull();
  });

  it("un solo boton guarda toda la tarjeta", () => {
    pintar(con({ FACEBOOK: { connected: true }, EMAIL: { connected: true } }));

    expect(screen.getAllByRole("button", { name: /Guardar cambios/ })).toHaveLength(1);
  });

  it("con un backend de antes, sin canales en la respuesta, no se rompe", () => {
    const deAntes = { ...POR_DEFECTO, channels: undefined } as unknown as AgentResumeSettings;

    pintar(deAntes);

    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
    expect(screen.queryByRole("button", { name: /Guardar cambios/ })).toBeNull();
  });

  it("sin canales conectados no hay filas ni nada que guardar", () => {
    pintar({ ...POR_DEFECTO, channels: POR_DEFECTO.channels.map((c) => ({ ...c, connected: false })) });

    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
    expect(screen.getByText(/Cuando conectes un canal/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Guardar cambios/ })).toBeNull();
  });
});
