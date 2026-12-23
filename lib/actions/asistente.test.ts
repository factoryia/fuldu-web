import { afterEach, describe, expect, it, vi } from "vitest";

// La API habla con el backend con la sesion: aqui se sustituye entera.
const preguntar = vi.fn();
const renovarUrl = vi.fn();
const leerFoto = vi.fn();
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
  askAssistant: (...args: unknown[]) => preguntar(...args),
  renewAssistantImageUrl: (...args: unknown[]) => renovarUrl(...args),
  readAssistantPhoto: (...args: unknown[]) => leerFoto(...args),
  BackendError,
}));

const { leerFotoParaElAsistente, preguntarAlAsistente, renovarImagenDelAsistente } = await import("./asistente");

afterEach(() => {
  preguntar.mockReset();
  renovarUrl.mockReset();
  leerFoto.mockReset();
});

const IMAGEN = { clave: "b1/asistente/graficas/1.png", url: "https://s3/1", nombre: "g.png", pie: "La grafica" };

describe("leerFotoParaElAsistente", () => {
  const datos = () => {
    const f = new FormData();
    f.append("foto", new File(["x"], "orden.jpg", { type: "image/jpeg" }));
    return f;
  };

  it("devuelve lo que dice la orden", async () => {
    leerFoto.mockResolvedValue({ lectura: "Empresa: UNO" });
    expect(await leerFotoParaElAsistente("b1", datos())).toEqual({ lectura: "Empresa: UNO" });
  });

  it("dice por que no se pudo leer, y no llama sin foto", async () => {
    leerFoto.mockRejectedValue(new BackendError(400, "invalido", "Tómala de nuevo"));
    expect(await leerFotoParaElAsistente("b1", datos())).toEqual({ error: "Tómala de nuevo" });
    leerFoto.mockReset();
    expect((await leerFotoParaElAsistente("b1", new FormData())).error).toBeTruthy();
    expect(leerFoto).not.toHaveBeenCalled();
  });
});

describe("preguntarAlAsistente", () => {
  it("devuelve las imagenes de la respuesta", async () => {
    preguntar.mockResolvedValue({ respuesta: "Ahi va", imagenes: [IMAGEN] });

    const r = await preguntarAlAsistente("b1", "tienes graficas?", []);

    expect(r).toEqual({ respuesta: "Ahi va", imagenes: [IMAGEN] });
  });

  it("un backend que no manda imagenes sigue funcionando", async () => {
    preguntar.mockResolvedValue({ respuesta: "Hola" });

    const r = await preguntarAlAsistente("b1", "hola", []);

    expect(r).toEqual({ respuesta: "Hola", imagenes: [] });
  });

  it("las imagenes del historial no viajan al modelo", async () => {
    preguntar.mockResolvedValue({ respuesta: "ok" });

    await preguntarAlAsistente("b1", "y la tabla?", [
      { deLaPersona: true, texto: "simula" },
      { deLaPersona: false, texto: "listo", imagenes: [IMAGEN] },
      { tipo: "marker", texto: "Simulador consultado" },
    ]);

    expect(preguntar).toHaveBeenCalledWith("b1", "y la tabla?", [
      { deLaPersona: true, texto: "simula" },
      { deLaPersona: false, texto: "listo" },
    ]);
  });
});

describe("renovarImagenDelAsistente", () => {
  it("devuelve la URL nueva", async () => {
    renovarUrl.mockResolvedValue({ url: "https://s3/nueva" });

    expect(await renovarImagenDelAsistente("b1", IMAGEN.clave)).toEqual({ url: "https://s3/nueva" });
    expect(renovarUrl).toHaveBeenCalledWith("b1", IMAGEN.clave);
  });

  it("si el servidor no la firma, no hay URL", async () => {
    renovarUrl.mockRejectedValue(new BackendError(404, "not_found", "El archivo ya no existe en el almacen"));

    expect(await renovarImagenDelAsistente("b1", "b2/asistente/graficas/1.png")).toEqual({});
  });
});
