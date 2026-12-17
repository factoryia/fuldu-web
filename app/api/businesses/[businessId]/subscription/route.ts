import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";

import {
  BackendError,
  cancelPlanSubscription,
  startPlanSubscription,
} from "@/lib/api";
import { getUser } from "@/lib/session";

type Ctx = { params: Promise<{ businessId: string }> };

/**
 * Suscripcion de plan vía Route Handler (no Server Action).
 *
 * Los Server Actions llevan un id por build: si el navegador tiene un bundle
 * viejo y el contenedor uno nuevo (o al reves), Next responde "was not found
 * on the server" y el cobro parece roto. Una ruta HTTP no tiene ese problema.
 */
export async function POST(req: Request, ctx: Ctx) {
  const user = await getUser();
  if (!user?.businessId) {
    return NextResponse.json({ ok: false, message: "Sesion no iniciada" }, { status: 401 });
  }

  const { businessId } = await ctx.params;
  if (user.businessId !== businessId && user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ ok: false, message: "Sin acceso a este negocio" }, { status: 403 });
  }

  let body: { planId?: string; customerEmail?: string; cardToken?: string };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, message: "Cuerpo invalido" }, { status: 400 });
  }

  if (!body.planId) {
    return NextResponse.json({ ok: false, message: "Elige un plan." }, { status: 400 });
  }
  if (!body.cardToken) {
    return NextResponse.json({ ok: false, message: "Falta el token de la tarjeta." }, { status: 400 });
  }
  if (!body.customerEmail?.includes("@")) {
    return NextResponse.json({ ok: false, message: "Pon un correo valido para el recibo." }, { status: 400 });
  }

  try {
    await startPlanSubscription(businessId, {
      planId: body.planId,
      customerEmail: body.customerEmail,
      cardToken: body.cardToken,
    });
  } catch (e) {
    const message =
      e instanceof BackendError
        ? e.message
        : "No se pudo activar la suscripcion. Intenta de nuevo.";
    const status = e instanceof BackendError ? e.status : 502;
    return NextResponse.json({ ok: false, message }, { status });
  }

  revalidatePath("/ajustes/planes");
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const user = await getUser();
  if (!user?.businessId) {
    return NextResponse.json({ ok: false, message: "Sesion no iniciada" }, { status: 401 });
  }

  const { businessId } = await ctx.params;
  if (user.businessId !== businessId && user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ ok: false, message: "Sin acceso a este negocio" }, { status: 403 });
  }

  try {
    await cancelPlanSubscription(businessId);
  } catch (e) {
    const message =
      e instanceof BackendError ? e.message : "No se pudo cancelar la suscripcion.";
    const status = e instanceof BackendError ? e.status : 502;
    return NextResponse.json({ ok: false, message }, { status });
  }

  revalidatePath("/ajustes/planes");
  return NextResponse.json({ ok: true });
}
