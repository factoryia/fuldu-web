import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { createSession } = vi.hoisted(() => ({ createSession: vi.fn() }));
vi.mock("@/lib/session", () => ({ createSession }));

import { GET as abrir } from "@/app/api/auth/oauth/[provider]/route";
import { GET as volver } from "@/app/api/auth/oauth/[provider]/callback/route";
import { GET as asociacion } from "@/app/.well-known/apple-app-site-association/route";
import { estadoDeApp } from "./entrada-de-la-app";
import { esRutaAbierta } from "./rutas-abiertas";

const SITIO = "https://www.mezzi.app";
const ESTADO = "0d9f7f1e-2b61-4f0a-9c3e-5a4d2f9b7c10";
const google = { params: Promise.resolve({ provider: "google" }) };

function peticion(ruta: string, cookies = "") {
  return new Request(`${SITIO}${ruta}`, {
    headers: { host: "www.mezzi.app", "x-forwarded-proto": "https", cookie: cookies },
  });
}

describe("entrar desde la app del celular", () => {
  it("solo acepta un estado con forma de estado", () => {
    expect(estadoDeApp(ESTADO)).toBe(ESTADO);
    expect(estadoDeApp("corto")).toBeNull();
    expect(estadoDeApp("https://otro.sitio/x?y=1")).toBeNull();
    expect(estadoDeApp(null)).toBeNull();
  });

  it("al abrir desde la app queda la marca, y desde la web se borra", async () => {
    vi.stubEnv("LOGIN_GOOGLE_CLIENT_ID", "id-de-prueba");
    const conApp = await abrir(peticion(`/api/auth/oauth/google?app=${ESTADO}`), google);
    expect(conApp.cookies.get("oauth_app_google")?.value).toBe(ESTADO);

    const sinApp = await abrir(peticion("/api/auth/oauth/google"), google);
    expect(sinApp.cookies.get("oauth_app_google")?.value).toBe("");
  });

  it("devuelve el codigo a la app sin abrir sesion en el navegador", async () => {
    const res = await volver(
      peticion("/api/auth/oauth/google/callback?code=abc&state=s1",
        `oauth_state_google=s1; oauth_app_google=${ESTADO}`), google);

    const destino = new URL(res.headers.get("location")!);
    expect(res.status).toBe(303);
    expect(destino.origin + destino.pathname).toBe(`${SITIO}/app/entrar`);
    expect(destino.searchParams.get("code")).toBe("abc");
    expect(destino.searchParams.get("estado")).toBe(ESTADO);
    expect(destino.searchParams.get("redirectUri")).toBe(`${SITIO}/api/auth/oauth/google/callback`);
    expect(createSession).not.toHaveBeenCalled();
  });

  it("con el state cambiado no entrega el codigo", async () => {
    const res = await volver(
      peticion("/api/auth/oauth/google/callback?code=abc&state=otro",
        `oauth_state_google=s1; oauth_app_google=${ESTADO}`), google);

    const destino = new URL(res.headers.get("location")!);
    expect(destino.searchParams.get("error")).toBe("state");
    expect(destino.searchParams.get("code")).toBeNull();
  });

  it("Apple puede leer la asociacion sin sesion", async () => {
    expect(esRutaAbierta("/.well-known/apple-app-site-association")).toBe(true);
    expect(await asociacion().json()).toEqual({ webcredentials: { apps: ["53SH2AJW4L.ai.fuldu.app", "24M923A98F.ai.fuldu.movil"] } });
  });
});
