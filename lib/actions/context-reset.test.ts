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
  saveContextReset: (...args: unknown[]) => guardar(...args),
  BackendError,
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const { saveContextResetAction } = await import("./context-reset");

afterEach(() => guardar.mockReset());

function formulario(campos: Record<string, string>): FormData {
  const f = new FormData();
  for (const [k, v] of Object.entries(campos)) f.set(k, v);
  return f;
}

const enviar = (campos: Record<string, string>, canales: string[] = ["WHATSAPP"]) =>
  saveContextResetAction("b1", 1, 2160, canales, {}, formulario(campos));

describe("saveContextResetAction", () => {
  it("apagado por defecto: sin la casilla se guarda apagado, con el plazo elegido", async () => {
    guardar.mockResolvedValue({});

    const r = await enviar({ "contextResetPreset:WHATSAPP": "48" });

    expect(r.savedAt).toBeTypeOf("number");
    expect(guardar).toHaveBeenCalledWith("b1", {
      channels: [{ channel: "WHATSAPP", enabled: false, hours: 48 }],
    });
  });

  it.each([["12"], ["24"], ["48"], ["72"]])("el plazo sugerido de %s horas se guarda tal cual", async (h) => {
    guardar.mockResolvedValue({});

    await enviar({ "contextResetEnabled:WHATSAPP": "on", "contextResetPreset:WHATSAPP": h });

    expect(guardar).toHaveBeenCalledWith("b1", {
      channels: [{ channel: "WHATSAPP", enabled: true, hours: Number(h) }],
    });
  });

  it("personalizado en dias se guarda en horas", async () => {
    guardar.mockResolvedValue({});

    await enviar({
      "contextResetEnabled:WHATSAPP": "on",
      "contextResetPreset:WHATSAPP": "custom",
      "contextResetAmount:WHATSAPP": "5",
      "contextResetUnit:WHATSAPP": "days",
    });

    expect(guardar).toHaveBeenCalledWith("b1", {
      channels: [{ channel: "WHATSAPP", enabled: true, hours: 120 }],
    });
  });

  it("personalizado en horas se guarda tal cual", async () => {
    guardar.mockResolvedValue({});

    await enviar({
      "contextResetPreset:WHATSAPP": "custom",
      "contextResetAmount:WHATSAPP": "36",
      "contextResetUnit:WHATSAPP": "hours",
    });

    expect(guardar).toHaveBeenCalledWith("b1", {
      channels: [{ channel: "WHATSAPP", enabled: false, hours: 36 }],
    });
  });

  it.each([
    ["0", "hours"],
    ["", "hours"],
    ["1.5", "hours"],
    ["-3", "days"],
    ["abc", "days"],
    ["2161", "hours"],
    ["91", "days"],
  ])("%s %s no se manda al backend: el error sale junto al plazo", async (cantidad, unidad) => {
    const r = await enviar({
      "contextResetEnabled:WHATSAPP": "on",
      "contextResetPreset:WHATSAPP": "custom",
      "contextResetAmount:WHATSAPP": cantidad,
      "contextResetUnit:WHATSAPP": unidad,
    });

    expect(r.fieldErrors?.["hours:WHATSAPP"]).toBeTruthy();
    expect(guardar).not.toHaveBeenCalled();
  });

  it("un plazo que no es de los sugeridos (manipulado) no se manda", async () => {
    const r = await enviar({ "contextResetEnabled:WHATSAPP": "on", "contextResetPreset:WHATSAPP": "13" });

    expect(r.fieldErrors?.["hours:WHATSAPP"]).toBeTruthy();
    expect(guardar).not.toHaveBeenCalled();
  });

  it("90 dias es el tope y vale", async () => {
    guardar.mockResolvedValue({});

    await enviar({
      "contextResetPreset:WHATSAPP": "custom",
      "contextResetAmount:WHATSAPP": "90",
      "contextResetUnit:WHATSAPP": "days",
    });

    expect(guardar).toHaveBeenCalledWith("b1", {
      channels: [{ channel: "WHATSAPP", enabled: false, hours: 2160 }],
    });
  });

  it("el mensaje del backend llega tal cual (permisos)", async () => {
    guardar.mockRejectedValue(new BackendError(403, "forbidden", "No tienes permiso para esto"));

    const r = await enviar({ "contextResetPreset:WHATSAPP": "48" });

    expect(r.error).toBe("No tienes permiso para esto");
  });

  it("guarda todos los canales de la tarjeta en un solo envio, cada uno con lo suyo", async () => {
    guardar.mockResolvedValue({});

    await enviar(
      {
        "contextResetEnabled:WHATSAPP": "on",
        "contextResetPreset:WHATSAPP": "48",
        "contextResetPreset:INSTAGRAM": "custom",
        "contextResetAmount:INSTAGRAM": "3",
        "contextResetUnit:INSTAGRAM": "days",
      },
      ["WHATSAPP", "INSTAGRAM"],
    );

    expect(guardar).toHaveBeenCalledWith("b1", {
      channels: [
        { channel: "WHATSAPP", enabled: true, hours: 48 },
        { channel: "INSTAGRAM", enabled: false, hours: 72 },
      ],
    });
  });

  it("un canal con error no deja guardar ninguno", async () => {
    const r = await enviar(
      {
        "contextResetPreset:WHATSAPP": "48",
        "contextResetPreset:INSTAGRAM": "custom",
        "contextResetAmount:INSTAGRAM": "",
      },
      ["WHATSAPP", "INSTAGRAM"],
    );

    expect(r.fieldErrors?.["hours:INSTAGRAM"]).toBeTruthy();
    expect(r.fieldErrors?.["hours:WHATSAPP"]).toBeUndefined();
    expect(guardar).not.toHaveBeenCalled();
  });

  it("sin canales conectados no llama al backend", async () => {
    const r = await enviar({}, []);

    expect(r.error).toBeTruthy();
    expect(guardar).not.toHaveBeenCalled();
  });
});
