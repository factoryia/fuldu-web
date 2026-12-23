import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// api.ts es codigo de servidor: se le quitan las dos dependencias que no
// existen en la prueba —el marcador de "server-only" y la cookie de sesion—
// para poder ejercitar el cliente HTTP de verdad.
vi.mock("server-only", () => ({}));
vi.mock("@/lib/session", () => ({
  getSession: async () => ({ token: "un-token" }),
}));

const {
  BackendError,
  changeSuperAdmin,
  listAssistantChannels,
  listSuperAdminActivity,
  readAssistantPhoto,
  removeAssistantChannel,
} = await import("./api");

/** Lo que devolveria el backend, con el cuerpo tal cual viaja por el cable. */
function responde(status: number, cuerpo = "") {
  const fetchFalso = vi.fn(async () => new Response(cuerpo || null, { status }));
  vi.stubGlobal("fetch", fetchFalso);
  return fetchFalso;
}

beforeEach(() => {
  vi.unstubAllGlobals();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

/**
 * Una respuesta sin cuerpo no es un error.
 *
 * Es la causa del fallo que se reporto en /ajustes/asistente: el numero se
 * borraba y la pantalla decia que no se habia podido. El DELETE salia bien y
 * lo que reventaba era leer un cuerpo vacio como si fuera JSON, ya con la
 * operacion hecha en el servidor.
 */
describe("respuestas sin cuerpo", () => {
  it("200 con el cuerpo vacio: se resuelve, no se lanza", async () => {
    // Es lo que responde un handler de Spring que devuelve void, que es
    // justo lo que hace el endpoint de quitar un numero del asistente.
    responde(200, "");

    await expect(removeAssistantChannel("b1", "c1")).resolves.toBeUndefined();
  });

  it("204 tampoco: sigue funcionando como antes", async () => {
    responde(204);

    await expect(removeAssistantChannel("b1", "c1")).resolves.toBeUndefined();
  });

  it("un cuerpo de solo espacios tampoco es JSON roto", async () => {
    responde(200, "\n");

    await expect(removeAssistantChannel("b1", "c1")).resolves.toBeUndefined();
  });

  it("y se llama al endpoint que toca, con el metodo que toca", async () => {
    const fetchFalso = responde(200, "");

    await removeAssistantChannel("b1", "c1");

    const [url, init] = fetchFalso.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain("/api/businesses/b1/assistant/channels/c1");
    expect(init.method).toBe("DELETE");
  });
});

describe("respuestas con cuerpo", () => {
  it("el JSON de una lista se sigue leyendo igual", async () => {
    responde(
      200,
      JSON.stringify([
        { id: "c1", phone: "+573001234567", label: "Mauricio", enabled: true },
      ]),
    );

    const canales = await listAssistantChannels("b1");

    expect(canales).toHaveLength(1);
    expect(canales[0].phone).toBe("+573001234567");
  });

  it("un cuerpo ROTO sigue lanzando: eso no es una respuesta vacia", async () => {
    // La diferencia que justifica leer el texto en vez de envolver json() en
    // un try: tragarse esto dejaria la pantalla en blanco sin decir nada, y el
    // fallo del servidor no aparecia por ningun lado.
    responde(200, "{ esto no es json");

    await expect(listAssistantChannels("b1")).rejects.toThrow();
  });
});

describe("errores de verdad", () => {
  it("un 403 con cuerpo llega con el mensaje del backend", async () => {
    responde(
      403,
      JSON.stringify({ error: "forbidden", message: "No tienes permiso para esta accion" }),
    );

    await expect(removeAssistantChannel("b1", "c1")).rejects.toMatchObject({
      status: 403,
      message: "No tienes permiso para esta accion",
    });
  });

  it("un 401 sin cuerpo -el del filtro JWT- tambien es un BackendError", async () => {
    responde(401);

    const fallo = await removeAssistantChannel("b1", "c1").catch((e) => e);

    expect(fallo).toBeInstanceOf(BackendError);
    expect(fallo.status).toBe(401);
  });
});

describe("las cuentas de superadministrador", () => {
  it("cambiar una cuenta va por POST a su ruta, con la confirmacion en el cuerpo", async () => {
    const fetchFalso = responde(204);

    await changeSuperAdmin("deactivate", "22222222-2222-2222-2222-222222222222", {
      password: "mi-clave",
    });

    const [url, init] = fetchFalso.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain(
      "/api/platform/super-admins/22222222-2222-2222-2222-222222222222/deactivate",
    );
    expect(init.method).toBe("POST");
    expect(JSON.parse(String(init.body))).toEqual({ password: "mi-clave" });
  });

  it("el id va escapado: no puede salirse de su segmento de la ruta", async () => {
    const fetchFalso = responde(204);

    await changeSuperAdmin("reactivate", "../../plans", { password: "x" });

    const [url] = fetchFalso.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain("/api/platform/super-admins/..%2F..%2Fplans/reactivate");
  });

  it("el historial lleva la accion solo si se eligio una", async () => {
    const fetchFalso = responde(200, JSON.stringify({ items: [], total: 0, page: 0, size: 20 }));

    await listSuperAdminActivity(3, "SUPER_ADMIN_DEACTIVATED");
    await listSuperAdminActivity();

    const [conFiltro] = fetchFalso.mock.calls[0] as unknown as [string, RequestInit];
    const [sinFiltro] = fetchFalso.mock.calls[1] as unknown as [string, RequestInit];
    expect(conFiltro).toContain(
      "/api/platform/super-admins/activity?page=3&size=20&action=SUPER_ADMIN_DEACTIVATED",
    );
    expect(sinFiltro).toContain("/api/platform/super-admins/activity?page=0&size=20");
    expect(sinFiltro).not.toContain("action=");
  });
});

describe("la foto de la orden", () => {
  it("viaja como formulario, no como JSON: si no, el servidor no encuentra el archivo", async () => {
    const enviado = responde(200, JSON.stringify({ lectura: "Empresa: UNO" }));
    const r = await readAssistantPhoto("b1", new File(["x"], "orden.jpg", { type: "image/jpeg" }));
    expect(r.lectura).toBe("Empresa: UNO");
    const [url, init] = enviado.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain("/api/businesses/b1/assistant/photo");
    expect(init.body).toBeInstanceOf(FormData);
    expect(new Headers(init.headers).get("Content-Type")).toBeNull();
    expect(new Headers(init.headers).get("Authorization")).toBe("Bearer un-token");
  });
});
