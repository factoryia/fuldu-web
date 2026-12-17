import { afterEach, describe, expect, it, vi } from "vitest";

// La API habla con el backend con la sesion: aqui se sustituye entera.
const guardar = vi.fn();
class BackendError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}
vi.mock("@/lib/api", () => ({
  saveAgentResume: (...args: unknown[]) => guardar(...args),
  BackendError,
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const { saveAgentResumeAction } = await import("./agent-resume");

afterEach(() => guardar.mockReset());

function formulario(campos: Record<string, string>): FormData {
  const f = new FormData();
  for (const [k, v] of Object.entries(campos)) f.set(k, v);
  return f;
}

const enviar = (campos: Record<string, string>, canales: string[] = ["WHATSAPP"]) =>
  saveAgentResumeAction("b1", 1, 720, canales, {}, formulario(campos));

describe("saveAgentResumeAction", () => {
  it("con la casilla desmarcada guarda apagada, con las horas del campo", async () => {
    guardar.mockResolvedValue({});

    const r = await enviar({ "hours:WHATSAPP": "24" });

    expect(r.savedAt).toBeTypeOf("number");
    expect(guardar).toHaveBeenCalledWith("b1", {
      channels: [{ channel: "WHATSAPP", enabled: false, hours: 24 }],
    });
  });

  it("marcada la guarda encendida", async () => {
    guardar.mockResolvedValue({});

    await enviar({ "agentResumeEnabled:WHATSAPP": "on", "hours:WHATSAPP": "8" });

    expect(guardar).toHaveBeenCalledWith("b1", {
      channels: [{ channel: "WHATSAPP", enabled: true, hours: 8 }],
    });
  });

  it.each([["0"], ["721"], [""], ["1.5"], ["-3"], ["abc"]])(
    "%s horas no se manda al backend: el error sale junto al campo",
    async (horas) => {
      const r = await enviar({ "agentResumeEnabled:WHATSAPP": "on", "hours:WHATSAPP": horas });

      expect(r.fieldErrors?.["hours:WHATSAPP"]).toBeTruthy();
      expect(guardar).not.toHaveBeenCalled();
    },
  );

  it("el mensaje del backend llega tal cual", async () => {
    guardar.mockRejectedValue(new BackendError(403, "forbidden", "Solo el dueno configura esto"));

    const r = await enviar({ "hours:WHATSAPP": "24" });

    expect(r.error).toBe("Solo el dueno configura esto");
  });

  it("guarda todos los canales de la tarjeta en un solo envio, cada uno con lo suyo", async () => {
    guardar.mockResolvedValue({});

    await enviar(
      {
        "agentResumeEnabled:WHATSAPP": "on",
        "hours:WHATSAPP": "24",
        "hours:INSTAGRAM": "24",
        "agentResumeEnabled:FACEBOOK": "on",
        "hours:FACEBOOK": "12",
      },
      ["WHATSAPP", "INSTAGRAM", "FACEBOOK"],
    );

    expect(guardar).toHaveBeenCalledTimes(1);
    expect(guardar).toHaveBeenCalledWith("b1", {
      channels: [
        { channel: "WHATSAPP", enabled: true, hours: 24 },
        { channel: "INSTAGRAM", enabled: false, hours: 24 },
        { channel: "FACEBOOK", enabled: true, hours: 12 },
      ],
    });
  });

  it("solo manda los canales que pinta la pantalla", async () => {
    guardar.mockResolvedValue({});

    await enviar({ "hours:INSTAGRAM": "24", "hours:EMAIL": "5" }, ["INSTAGRAM"]);

    expect(guardar).toHaveBeenCalledWith("b1", {
      channels: [{ channel: "INSTAGRAM", enabled: false, hours: 24 }],
    });
  });

  it("valida cada fila por su lado: un canal mal no se guarda y no arrastra a los otros", async () => {
    const r = await enviar(
      { "hours:WHATSAPP": "24", "agentResumeEnabled:INSTAGRAM": "on", "hours:INSTAGRAM": "900" },
      ["WHATSAPP", "INSTAGRAM"],
    );

    expect(r.fieldErrors).toEqual({ "hours:INSTAGRAM": "Como mucho 720 horas (30 dias)" });
    expect(guardar).not.toHaveBeenCalled();
  });

  it("sin canales conectados no manda nada", async () => {
    const r = await enviar({}, []);

    expect(r.error).toBeTruthy();
    expect(guardar).not.toHaveBeenCalled();
  });
});
