import { NextResponse } from "next/server";

import { cookieDeApp, estadoDeApp, vueltaALaApp } from "@/lib/entrada-de-la-app";
import { RETO_COOKIE, esProveedor, origenDe, redirectUri } from "@/lib/oauth";
import { createSession } from "@/lib/session";
import type { LoginResponse } from "@/types";

type Ctx = { params: Promise<{ provider: string }> };

/**
 * La vuelta del proveedor.
 *
 * <h3>El codigo se manda al backend sin tocarlo</h3>
 *
 * Aqui NO se canjea ni se lee. Lo unico que hace esta ruta es comprobar el
 * state y pasarle el codigo al servidor Java, que es quien tiene el
 * client-secret y quien puede afirmar de quien es esa identidad. Si esta capa
 * resolviera el correo y le pidiera al backend "dame sesion para este",
 * cualquiera que alcanzara ese endpoint entraria como quien quisiera.
 */
export async function GET(req: Request, ctx: Ctx) {
  const q = new URL(req.url).searchParams;
  return manejar(req, await ctx.params,
    q.get("code"), q.get("state"), q.get("error"));
}

/**
 * Apple vuelve por POST.
 *
 * Lo impone response_mode=form_post, que a su vez es obligatorio para que
 * Apple mande el correo. Sin este handler, entrar con Apple devuelve 405 y el
 * motivo no aparece por ningun lado.
 */
export async function POST(req: Request, ctx: Ctx) {
  const form = await req.formData();
  return manejar(req, await ctx.params,
    texto(form.get("code")), texto(form.get("state")), texto(form.get("error")));
}

function texto(v: FormDataEntryValue | null): string | null {
  return typeof v === "string" && v ? v : null;
}

async function manejar(
  req: Request,
  { provider }: { provider: string },
  code: string | null,
  state: string | null,
  error: string | null,
) {
  // El destino se arma con el origen PUBLICO, nunca con req.url.
  //
  // Dentro del contenedor, req.url es la direccion interna con la que Next
  // recibio la peticion -https://0.0.0.0:3000/...- y no la del sitio. Una
  // redireccion construida sobre ella manda el navegador a una direccion que
  // no existe fuera de Docker: la pantalla se queda en un error de red y no
  // hay ni rastro de por que.
  const app = esProveedor(provider) ? estadoDeApp(cookie(req, cookieDeApp(provider))) : null;

  // 303 para la app: Apple vuelve por POST y la siguiente debe ser un GET.
  const aLaApp = (datos: Record<string, string>) => {
    const res = NextResponse.redirect(vueltaALaApp(origenDe(req), { ...datos, estado: app! }), 303);
    res.cookies.delete(cookieDeApp(provider));
    res.cookies.delete(`oauth_state_${provider}`);
    return res;
  };

  const volver = (motivo: string) => app
    ? aLaApp({ error: motivo })
    : NextResponse.redirect(`${origenDe(req)}/login?error=${motivo}`);

  if (!esProveedor(provider)) return volver("proveedor");

  // Le dio a "Cancelar" en el dialogo. No es un fallo: se vuelve al login sin
  // ruido.
  if (error) return volver("cancelado");
  if (!code) return volver("sin_codigo");

  const esperado = cookie(req, `oauth_state_${provider}`);
  if (!esperado || !state || esperado !== state) return volver("state");

  // La app canjea el codigo ella misma: aqui no se abre sesion en el navegador.
  if (app) return aLaApp({ proveedor: provider, code, redirectUri: redirectUri(provider, origenDe(req)) });

  let respuesta: Response;
  try {
    respuesta = await fetch(`${backend()}/api/auth/oauth/${provider}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, redirectUri: redirectUri(provider, origenDe(req)) }),
      cache: "no-store",
    });
  } catch {
    return volver("servidor");
  }

  if (!respuesta.ok) {
    // El backend distingue "no tienes cuenta" de un fallo cualquiera, y la
    // pantalla lo dice distinto: mandar a alguien a revisar sus credenciales
    // cuando las credenciales estaban bien no ayuda a nadie.
    const cuerpo = await respuesta.json().catch(() => null);
    return volver(cuerpo?.error === "no_account" ? "sin_cuenta" : "rechazado");
  }

  const { token, tokenType: _tipo, challengeId, ...usuario } =
    (await respuesta.json()) as LoginResponse;

  // La identidad esta bien, pero la cuenta pide ademas el codigo del
  // telefono. Sin sesion todavia: se vuelve al login, en el segundo paso.
  if (!token || challengeId) {
    const res = NextResponse.redirect(`${origenDe(req)}/login`);
    res.cookies.delete(`oauth_state_${provider}`);
    if (challengeId) {
      res.cookies.set(RETO_COOKIE, `${challengeId}|${encodeURIComponent(usuario.name)}`, {
        httpOnly: true,
        sameSite: "lax",
        secure: origenDe(req).startsWith("https"),
        path: "/",
        maxAge: 5 * 60,
      });
    }
    return res;
  }

  await createSession(token, usuario);

  // A la raiz, que enruta segun el rol -igual que el login con contrasena-: un
  // super administrador va a Negocios y los demas a su bandeja.
  const res = NextResponse.redirect(`${origenDe(req)}/`);
  res.cookies.delete(RETO_COOKIE);
  // El state ya se gasto. Dejarlo vivo diez minutos mas no aporta nada.
  res.cookies.delete(`oauth_state_${provider}`);
  return res;
}

function cookie(req: Request, nombre: string): string | null {
  for (const trozo of (req.headers.get("cookie") ?? "").split(";")) {
    const [k, ...v] = trozo.trim().split("=");
    if (k === nombre) return decodeURIComponent(v.join("="));
  }
  return null;
}

function backend(): string {
  return process.env.BACKEND_URL ?? "http://localhost:8080";
}
