// @vitest-environment node
import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";

const logout = vi.fn();
const getSession = vi.fn();
vi.mock("server-only", () => ({}));
vi.mock("@/lib/api", () => ({ logout: (...a: unknown[]) => logout(...a) }));
vi.mock("@/lib/session", () => ({
  getSession: (...a: unknown[]) => getSession(...a),
  SESSION_COOKIE: "omnichannel_session",
}));

const { GET, POST } = await import("./route");

afterEach(() => vi.clearAllMocks());

const sesion = { token: "t", user: { id: "u", email: "a@b.co", name: "A", role: "BUSINESS_OWNER" } };

describe("/logout (26-oct-2026: cerrar sesion sin Server Action)", () => {
  it("POST (el boton): retira el token, borra la cookie y lleva al login con 303", async () => {
    getSession.mockResolvedValue(sesion);
    logout.mockResolvedValue(undefined);

    const r = await POST(new NextRequest("https://www.mezzi.app/logout", { method: "POST" }));

    expect(logout).toHaveBeenCalledOnce();
    expect(r.status).toBe(303); // el navegador sigue con GET, no reenvia el POST
    expect(r.headers.get("location")).toBe("https://www.mezzi.app/login?sesion=cerrada");
    expect(r.headers.get("set-cookie")).toMatch(/omnichannel_session=;/);
  });

  it("si el backend no contesta, la cookie se borra igual y se sale", async () => {
    getSession.mockResolvedValue(sesion);
    logout.mockRejectedValue(new Error("502"));

    const r = await POST(new NextRequest("https://www.mezzi.app/logout", { method: "POST" }));

    expect(r.status).toBe(303);
    expect(r.headers.get("set-cookie")).toMatch(/omnichannel_session=;/);
  });

  it("sin sesion no llama al backend, y tambien lleva al login", async () => {
    getSession.mockResolvedValue(null);

    const r = await POST(new NextRequest("https://www.mezzi.app/logout", { method: "POST" }));

    expect(logout).not.toHaveBeenCalled();
    expect(r.headers.get("location")).toBe("https://www.mezzi.app/login?sesion=cerrada");
  });

  it("GET (la salida de emergencia ante un 401) pasa el motivo al login", async () => {
    getSession.mockResolvedValue(sesion);

    const r = await GET(new NextRequest("https://www.mezzi.app/logout?motivo=vencida"));

    expect(r.status).toBe(307);
    expect(r.headers.get("location")).toBe("https://www.mezzi.app/login?sesion=vencida");
  });

  it("detras del proxy vuelve al dominio publico, no a 0.0.0.0:3000", async () => {
    getSession.mockResolvedValue(null);

    const r = await POST(new NextRequest("https://0.0.0.0:3000/logout", {
      method: "POST",
      headers: { host: "0.0.0.0:3000", "x-forwarded-host": "www.mezzi.app", "x-forwarded-proto": "https" },
    }));

    expect(r.headers.get("location")).toBe("https://www.mezzi.app/login?sesion=cerrada");
  });
});
