import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";

import { BackendError, changePlanSubscriptionPlan } from "@/lib/api";
import { getUser } from "@/lib/session";

type Ctx = { params: Promise<{ businessId: string }> };

/** Cambia el plan de la suscripcion desde la siguiente renovacion. */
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

  let body: { planId?: string };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { ok: false, message: "Cuerpo invalido" },
      { status: 400 },
    );
  }
  if (!body.planId) {
    return NextResponse.json(
      { ok: false, message: "Elige un plan." },
      { status: 400 },
    );
  }

  try {
    await changePlanSubscriptionPlan(businessId, body.planId);
    revalidatePath("/ajustes/planes");
    return NextResponse.json({ ok: true });
  } catch (e) {
    const message =
      e instanceof BackendError
        ? e.message
        : "No se pudo cambiar el plan. Intenta de nuevo.";
    const status = e instanceof BackendError ? e.status : 502;
    return NextResponse.json({ ok: false, message }, { status });
  }
}
