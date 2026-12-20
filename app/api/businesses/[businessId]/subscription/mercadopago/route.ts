import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";

import { BackendError, startMercadoPagoSubscription } from "@/lib/api";
import { getUser } from "@/lib/session";

type Ctx = { params: Promise<{ businessId: string }> };

/**
 * Empieza el pago con Mercado Pago: devuelve el enlace de Mercado Pago donde el
 * cliente autoriza el cobro. Ruta HTTP y no Server Action por lo mismo que la
 * suscripcion con Wompi (un id de Action desfasado entre builds rompe el pago).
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

  let body: { planId?: string; customerEmail?: string };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, message: "Cuerpo invalido" }, { status: 400 });
  }
  if (!body.planId) {
    return NextResponse.json({ ok: false, message: "Elige un plan." }, { status: 400 });
  }
  if (!body.customerEmail?.includes("@")) {
    return NextResponse.json({ ok: false, message: "Pon un correo valido para el recibo." }, { status: 400 });
  }

  try {
    const res = await startMercadoPagoSubscription(businessId, {
      planId: body.planId,
      customerEmail: body.customerEmail,
    });
    revalidatePath("/ajustes/planes");
    return NextResponse.json({ ok: true, checkoutUrl: res.checkoutUrl });
  } catch (e) {
    const message =
      e instanceof BackendError
        ? e.message
        : "No se pudo iniciar el pago con Mercado Pago. Intenta de nuevo.";
    const status = e instanceof BackendError ? e.status : 502;
    return NextResponse.json({ ok: false, message }, { status });
  }
}
