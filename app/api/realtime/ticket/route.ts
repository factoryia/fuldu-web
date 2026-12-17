import { NextResponse } from "next/server";

import { BackendError, issueRealtimeTicket, realtimeUrl } from "@/lib/api";
import { getUser } from "@/lib/session";

/**
 * Entrega al navegador lo justo para abrir el canal de eventos.
 *
 * Este es el punto donde la arquitectura cede un poco a proposito: hasta ahora
 * el navegador nunca hablaba con el backend Java. Un WebSocket no admite
 * cabeceras, asi que la credencial tiene que viajar en la URL, y mandar ahi el
 * JWT de sesion seria regalar la sesion entera a cualquier XSS.
 *
 * Por eso lo que sale de aqui es un ticket de un minuto, de solo lectura y
 * atado a un negocio. La cookie httpOnly no se toca: la usa este handler, en
 * el servidor, para pedir el ticket.
 *
 * Sin cache: un ticket reutilizado es un ticket caducado.
 */
export async function POST() {
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ error: "Sesion no iniciada" }, { status: 401 });
  }

  try {
    const { ticket, expiresInSeconds } = await issueRealtimeTicket();
    return NextResponse.json(
      { ticket, expiresInSeconds, url: realtimeUrl() },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    // Que el canal no arranque no puede romper la bandeja: el cliente se queda
    // con el sondeo y sigue funcionando, solo que mas lento.
    const status = e instanceof BackendError ? e.status : 503;
    return NextResponse.json({ error: "No se pudo abrir el canal" }, { status });
  }
}
