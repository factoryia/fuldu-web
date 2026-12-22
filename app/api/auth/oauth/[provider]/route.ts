import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";

import { cookieDeApp, estadoDeApp } from "@/lib/entrada-de-la-app";
import { esProveedor, origenDe, urlDelDialogo } from "@/lib/oauth";

/**
 * Abre el dialogo del proveedor.
 *
 * <h3>El state no es decoracion</h3>
 *
 * Se guarda en una cookie y se compara al volver. Sin eso, cualquiera puede
 * mandarle a alguien un enlace de callback con SU codigo y dejarlo dentro de
 * una cuenta ajena sin darse cuenta -y a partir de ahi todo lo que escriba
 * queda en la cuenta del atacante-. Es el clasico "login CSRF" y cuesta seis
 * lineas evitarlo.
 */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ provider: string }> },
) {
  const { provider } = await params;

  if (!esProveedor(provider)) {
    return NextResponse.redirect(`${origenDe(req)}/login?error=proveedor`);
  }

  let destino: string;
  const state = randomUUID();
  const nonce = randomUUID();
  try {
    destino = urlDelDialogo(provider, origenDe(req), state, nonce);
  } catch {
    // Sin credenciales configuradas. Se vuelve al login con un motivo en vez
    // de un 500: el usuario no puede hacer nada con una traza.
    return NextResponse.redirect(`${origenDe(req)}/login?error=sin_configurar`);
  }

  const res = NextResponse.redirect(destino);
  res.cookies.set(`oauth_state_${provider}`, state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    // "lax" no basta para Apple: vuelve por POST desde otro dominio y el
    // navegador no manda cookies lax en ese caso. Con "none" llega, y por eso
    // exige secure.
    sameSite: provider === "apple" ? "none" : "lax",
    path: "/",
    maxAge: 600,
  });
  // Si quien abre es la app del celular, la vuelta se le devuelve a ella. Si no,
  // se borra la marca: un intento cancelado desde la app no puede desviar la
  // siguiente entrada por la web en el mismo navegador.
  const app = estadoDeApp(new URL(req.url).searchParams.get("app"));
  if (app) {
    res.cookies.set(cookieDeApp(provider), app, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: provider === "apple" ? "none" : "lax",
      path: "/",
      maxAge: 600,
    });
  } else {
    res.cookies.delete(cookieDeApp(provider));
  }
  return res;
}
