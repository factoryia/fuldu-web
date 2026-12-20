import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { AgentFollowUps, AutoCloseSettings } from "@/types";
import { bytesMaximos, duracion, tieneOtrasLlaves } from "./textos-del-cierre";

// La accion es de servidor: aqui se prueba la pantalla, no el viaje al backend.
const guardar = vi.fn();
vi.mock("@/lib/actions/agent-follow-ups", () => ({
  saveAgentFollowUpsAction: (...args: unknown[]) => guardar(...args),
}));

const { AgentFollowUpsForm } = await import("./agent-follow-ups");

afterEach(() => {
  cleanup();
  guardar.mockReset();
});

const NEGOCIO = "b1";
const AGENTE = "a1";

const GENERAL: AutoCloseSettings = {
  botPauseMinutes: 30,
  enabled: true,
  archiveAutomatically: true,
  followUpMinutes: 60,
  closeMinutes: 1440,
  followUpMessage: null,
  farewellMessage: "Gracias por escribirnos.",
  defaultFollowUpMessage: "Hola, sigues ahi?",
  defaultFarewellMessage: "Cerramos esta conversacion.",
};

const HEREDA: AgentFollowUps = {
  agentId: AGENTE,
  followUp: "INHERIT",
  followUpMessage: null,
  farewell: "INHERIT",
  farewellMessage: null,
  updatedAt: null,
  maxBytes: null,
  nameBytes: 40,
  completeMessage: null,
};

function pintar({
  followUps = HEREDA as AgentFollowUps | null,
  general = GENERAL as AutoCloseSettings | null,
  vigente = true,
  canEdit = true,
} = {}) {
  return render(
    <AgentFollowUpsForm
      businessId={NEGOCIO}
      agentId={AGENTE}
      followUps={followUps}
      general={general}
      vigente={vigente}
      canEdit={canEdit}
    />,
  );
}

const textoDelSeguimiento = () =>
  screen.getByLabelText("Mensaje de seguimiento: texto") as HTMLTextAreaElement;
const textoDeLaDespedida = () =>
  screen.getByLabelText("Mensaje de despedida: texto") as HTMLTextAreaElement;
const modo = (grupo: string, nombre: string) =>
  screen.getByRole("radiogroup", { name: `${grupo}: activacion` }).querySelector(
    `input[value="${nombre}"]`,
  ) as HTMLInputElement;

async function loQueSeMando(): Promise<FormData> {
  await waitFor(() => expect(guardar).toHaveBeenCalledTimes(1));
  const [negocio, agente, , datos] = guardar.mock.calls[0] as [string, string, unknown, FormData];
  expect(negocio).toBe(NEGOCIO);
  expect(agente).toBe(AGENTE);
  return datos;
}

describe("las reglas del texto", () => {
  it("cuenta bytes como el servidor: tildes 2, emojis 4 y cada {nombre} a su maximo", () => {
    expect(bytesMaximos("Hola", 40)).toBe(4);
    expect(bytesMaximos("Que mas, cancion", 40)).toBe(16);
    expect(bytesMaximos("cancioń", 40)).toBe(9);
    expect(bytesMaximos("Hola \u{1F60A}", 40)).toBe(9);
    expect(bytesMaximos("Hola {nombre}, y {nombre}", 40)).toBe("Hola , y ".length + 80);
    expect(bytesMaximos("  Hola  ", 40)).toBe(4);
  });

  it("solo {nombre} vale como variable", () => {
    expect(tieneOtrasLlaves("Hola {nombre}")).toBe(false);
    expect(tieneOtrasLlaves("Hola {name}")).toBe(true);
    expect(tieneOtrasLlaves("Hola {Nombre}")).toBe(true);
    expect(tieneOtrasLlaves("Hola }")).toBe(true);
  });

  it("dice los tiempos en minutos u horas", () => {
    expect(duracion(30)).toBe("30 min");
    expect(duracion(120)).toBe("2 h");
    expect(duracion(90)).toBe("1 h 30 min");
  });
});

describe("lo que se ensena al cargar", () => {
  it("sin texto propio usa el general: lo dice y lo deja de ejemplo", () => {
    pintar();

    expect(screen.getAllByText("Usa el mensaje general")).toHaveLength(2);
    expect(textoDelSeguimiento().placeholder).toBe("Hola, sigues ahi?");
    expect(textoDeLaDespedida().placeholder).toBe("Gracias por escribirnos.");
    expect(modo("Mensaje de seguimiento", "INHERIT").checked).toBe(true);
  });

  it("con texto propio dice Personalizado", () => {
    pintar({ followUps: { ...HEREDA, followUp: "ON", followUpMessage: "Hola {nombre}" } });

    expect(screen.getByText("Personalizado")).toBeTruthy();
    expect(screen.getByText("Usa el mensaje general")).toBeTruthy();
    expect(textoDelSeguimiento().value).toBe("Hola {nombre}");
    expect(modo("Mensaje de seguimiento", "ON").checked).toBe(true);
  });

  it("los tiempos son los del negocio y se dice donde se cambian", () => {
    pintar();

    expect(screen.getByText(/tras 1 h sin respuesta del cliente y el cierre llega a los 24 h/)).toBeTruthy();
    expect(screen.getAllByRole("link", { name: /Ajustes de la bandeja > Automático/ })[0].getAttribute("href")).toBe(
      "/ajustes/conversaciones",
    );
  });

  it("si el cierre del negocio esta apagado, avisa que no sale nada", () => {
    pintar({ general: { ...GENERAL, enabled: false } });

    expect(screen.getByText(/El cierre automatico esta apagado en este negocio/)).toBeTruthy();
  });

  it("si el agente no esta vigente, avisa que se usan los generales", () => {
    pintar({ vigente: false });

    expect(screen.getByText(/lo unico que se respeta es lo que marques como Desactivado/)).toBeTruthy();
  });

  it("si no se pudo cargar, no ensena un formulario que pisaria lo guardado", () => {
    pintar({ followUps: null });

    expect(screen.getByText(/No se pudieron cargar los seguimientos/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Guardar seguimientos/ })).toBeNull();
  });
});

describe("la despedida y el archivo", () => {
  it("heredada con archivo: se despide y archiva", () => {
    pintar();
    expect(screen.getByText(/Como el negocio: se despide a los 24 h y archiva el chat/)).toBeTruthy();
  });

  it("heredada sin archivo: no hay despedida, y se explica como tenerla", () => {
    pintar({ general: { ...GENERAL, archiveAutomatically: false } });
    expect(screen.getByText(/no hay despedida, porque el negocio no archiva solo/)).toBeTruthy();
  });

  it("activada sin archivo: se despide y el chat queda abierto", () => {
    pintar({ general: { ...GENERAL, archiveAutomatically: false } });

    fireEvent.click(modo("Mensaje de despedida", "ON"));

    expect(screen.getByText(/Se despide a los 24 h, una sola vez. El chat queda abierto/)).toBeTruthy();
  });

  it("desactivada con archivo: se archiva sin mandar nada", () => {
    pintar({ followUps: { ...HEREDA, farewell: "OFF" } });
    expect(screen.getByText(/el chat se archiva sin mandar nada/)).toBeTruthy();
  });
});

describe("mientras se escribe", () => {
  it("cuenta los bytes contra el limite del canal y avisa si no cabe", () => {
    pintar({ followUps: { ...HEREDA, maxBytes: 20 } });

    fireEvent.change(textoDelSeguimiento(), { target: { value: "Hola" } });
    expect(screen.getByText(/^4 de 20 bytes/)).toBeTruthy();

    fireEvent.change(textoDelSeguimiento(), { target: { value: "Hola {nombre}" } });
    expect(screen.getByText(/45 de 20 bytes: no cabe en los canales de este agente/)).toBeTruthy();
  });

  it("sin limite del canal no cuenta bytes", () => {
    pintar();
    fireEvent.change(textoDelSeguimiento(), { target: { value: "Hola" } });
    expect(screen.queryByText(/de \d+ bytes/)).toBeNull();
  });

  it("avisa de otras llaves antes de guardar", () => {
    pintar();
    fireEvent.change(textoDelSeguimiento(), { target: { value: "Hola {name}" } });
    expect(screen.getByText(/La unica variable que se puede usar es \{nombre\}/)).toBeTruthy();
  });

  it("el boton pone {nombre} donde esta el cursor", () => {
    pintar();
    const area = textoDelSeguimiento();
    fireEvent.change(area, { target: { value: "Hola, como vas?" } });
    area.setSelectionRange(4, 4);

    fireEvent.click(screen.getAllByRole("button", { name: /Insertar \{nombre\}/ })[0]);

    expect(textoDelSeguimiento().value).toBe("Hola{nombre}, como vas?");
  });
});

describe("al guardar", () => {
  it("manda los dos modos y los dos textos", async () => {
    guardar.mockResolvedValue({ savedAt: 1 });
    pintar();

    fireEvent.click(modo("Mensaje de seguimiento", "OFF"));
    fireEvent.click(modo("Mensaje de despedida", "ON"));
    fireEvent.change(textoDeLaDespedida(), { target: { value: "Chao {nombre}" } });
    fireEvent.click(screen.getByRole("button", { name: /Guardar seguimientos/ }));

    const datos = await loQueSeMando();
    expect(datos.get("followUp")).toBe("OFF");
    expect(datos.get("followUpMessage")).toBe("");
    expect(datos.get("farewell")).toBe("ON");
    expect(datos.get("farewellMessage")).toBe("Chao {nombre}");
    expect(await screen.findByText("Guardado.")).toBeTruthy();
  });

  it("si el servidor lo rechaza, ensena su mensaje y no pierde lo escrito", async () => {
    guardar.mockResolvedValue({ error: "Mensaje de despedida: ocupa hasta 1200 bytes" });
    pintar();

    fireEvent.change(textoDeLaDespedida(), { target: { value: "Muy largo" } });
    fireEvent.click(screen.getByRole("button", { name: /Guardar seguimientos/ }));

    expect(await screen.findByText(/ocupa hasta 1200 bytes/)).toBeTruthy();
    expect(textoDeLaDespedida().value).toBe("Muy largo");
  });

  it("sin el permiso de Ajustes se ve pero no se cambia", () => {
    pintar({ canEdit: false, followUps: { ...HEREDA, followUpMessage: "Hola" } });

    expect(screen.queryByRole("button", { name: /Guardar seguimientos/ })).toBeNull();
    expect(textoDelSeguimiento().closest("fieldset")?.disabled).toBe(true);
    expect(screen.getByText(/Solo quien tiene el permiso de Ajustes/)).toBeTruthy();
  });
});

describe("el mensaje cuando ya tiene todos los datos", () => {
  const completos = () =>
    screen.getByLabelText("Mensaje cuando ya tiene todos los datos") as HTMLTextAreaElement;

  it("se carga, se marca si es propio y se manda con el formulario", async () => {
    guardar.mockResolvedValue({ savedAt: 1 });
    pintar({ followUps: { ...HEREDA, completeMessage: "Seguimos con tu plan?" } });

    expect(completos().value).toBe("Seguimos con tu plan?");
    fireEvent.change(completos(), { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: /Guardar seguimientos/ }));

    const datos = await loQueSeMando();
    expect(datos.has("completeMessage")).toBe(true);
    expect(datos.get("completeMessage")).toBe("");
  });

  it("explica cuando no se usa: sin datos obligatorios o con el seguimiento apagado", () => {
    render(
      <AgentFollowUpsForm
        businessId={NEGOCIO}
        agentId={AGENTE}
        followUps={HEREDA}
        general={GENERAL}
        vigente
        canEdit
        datosObligatorios={0}
      />,
    );
    expect(screen.getByText(/no tiene datos obligatorios activos: este mensaje no se usa/)).toBeTruthy();

    fireEvent.click(modo("Mensaje de seguimiento", "OFF"));
    expect(screen.getByText(/Con el seguimiento desactivado, este tampoco sale/)).toBeTruthy();
  });
});

describe("lo que el servidor rechazaria", () => {
  it("no deja guardar si el mensaje de datos completos no cabe o trae otra variable", () => {
    pintar({ followUps: { ...HEREDA, maxBytes: 20 } });
    const boton = () => screen.getByRole("button", { name: /Guardar seguimientos/ }) as HTMLButtonElement;

    fireEvent.change(screen.getByLabelText("Mensaje cuando ya tiene todos los datos"), {
      target: { value: "Un texto que no cabe en veinte bytes" },
    });
    expect(boton().disabled).toBe(true);

    fireEvent.change(screen.getByLabelText("Mensaje cuando ya tiene todos los datos"), {
      target: { value: "Tienes {monto}" },
    });
    expect(boton().disabled).toBe(true);

    fireEvent.change(screen.getByLabelText("Mensaje cuando ya tiene todos los datos"), {
      target: { value: "Seguimos?" },
    });
    expect(boton().disabled).toBe(false);
  });
});
