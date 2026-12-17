import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";

import { BackendError, changePlanSubscriptionCard } from "@/lib/api";
import { getUser } from "@/lib/session";

type Ctx = { params: Promise<{ businessId: string }> };

/**
 * Cambia la tarjeta de la suscripcion (Route Handler, como el alta: un id de
 * Server Action desfasado entre builds rompia el cobro).
 *
 * El token viene del navegador; el numero de la tarjeta nunca pasa por aqui.
 */
export async function PUT(req: Request, ctx: Ctx) {
  const user = await getUser();
  if (!user?.businessId) {
    return NextResponse.json(
      { ok: false, message: "Sesion no iniciada" },
      { status: 401 },
    );
  }

  const { businessId } = await ctx.params;
  if (user.businessId !== businessId && user.role !== "SUPER_ADMIN") {
    return NextResponse.json(
      { ok: false, message: "Sin acceso a este negocio" },
      { status: 403 },
    );
  }

  let body: { cardToken?: string; customerEmail?: string };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { ok: false, message: "Cuerpo invalido" },
      { status: 400 },
    );
  }
  if (!body.cardToken) {
    return NextResponse.json(
      { ok: false, message: "Falta el token de la tarjeta." },
      { status: 400 },
    );
  }
  if (body.customerEmail && !body.customerEmail.includes("@")) {
    return NextResponse.json(
      { ok: false, message: "Pon un correo valido para el recibo." },
      { status: 400 },
    );
  }

  try {
    const sub = await changePlanSubscriptionCard(businessId, {
      cardToken: body.cardToken,
      customerEmail: body.customerEmail || undefined,
    });
    revalidatePath("/ajustes/planes");
    return NextResponse.json({ ok: true, subscription: sub });
  } catch (e) {
    const message =
      e instanceof BackendError
        ? e.message
        : "No se pudo cambiar la tarjeta. Intenta de nuevo.";
    const status = e instanceof BackendError ? e.status : 502;
    return NextResponse.json({ ok: false, message }, { status });
  }
}
