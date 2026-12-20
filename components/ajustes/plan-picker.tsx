"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Layers, Users, XCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { OpcionesDePago } from "@/components/ajustes/pago-del-plan";
import { elegirPlanAction } from "@/lib/actions/plan-negocio";
import { PRODUCT_MODULES } from "@/lib/modulos";
import { formatCop } from "@/lib/format";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import {
  PLAN_PERIOD_LABEL,
  type BusinessPlan,
  type PlanOffer,
  type PlanSubscriptionView,
  type ProductModule,
} from "@/types";

/**
 * Catalogo de planes del negocio.
 *
 * Si Wompi esta listo y el plan tiene precio, elegir abre el formulario de
 * tarjeta y activa la suscripcion (primer cobro + renovacion). Si no, solo
 * anota el plan sin cobrar.
 */
export function PlanPicker({
  businessId,
  plan,
  cuposIa = {},
  billing,
  defaultEmail,
}: {
  businessId: string;
  plan: BusinessPlan;
  cuposIa?: Record<string, number>;
  billing: PlanSubscriptionView;
  defaultEmail: string;
}) {
  const { current, assignedAt, available } = plan;
  const router = useRouter();
  const [confirmando, setConfirmando] = useState<PlanOffer | null>(null);
  const [guardando, guardar] = useTransition();

  const cobroActivo = billing.wompiReady || billing.mercadoPagoReady;
  const yaSuscrito =
    billing.subscription != null && billing.subscription.status !== "CANCELLED";

  const ofertas =
    current && !available.some((p) => p.id === current.id)
      ? [current, ...available]
      : available;

  const sub = billing.subscription;
  const planSiguiente = yaSuscrito ? (sub?.pendingPlanId ?? null) : null;
  const renovacion = yaSuscrito ? (sub?.nextChargeAt ?? null) : null;

  function programarCambio(elegido: PlanOffer) {
    guardar(async () => {
      const res = await fetch(`/api/businesses/${businessId}/subscription/plan`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId: elegido.id }),
      });
      const body = (await res.json().catch(() => ({}))) as { ok?: boolean; message?: string };
      setConfirmando(null);
      if (!res.ok || !body.ok) {
        toast.error(body.message ?? "No se pudo cambiar el plan.");
        return;
      }
      toast.success(
        elegido.id === current?.id
          ? "Listo: sigues con tu plan actual."
          : `Listo: pasas a "${elegido.title}" en tu proxima renovacion.`,
      );
      router.refresh();
    });
  }

  function elegirSinCobro(elegido: PlanOffer) {
    guardar(async () => {
      const r = await elegirPlanAction(businessId, elegido.id);
      setConfirmando(null);
      if (!r.ok) {
        toast.error(r.message ?? "No se pudo cambiar el plan.");
        return;
      }
      toast.success(`Tu negocio queda en el plan "${elegido.title}".`);
    });
  }

  const columnas =
    ofertas.length <= 1
      ? "max-w-md"
      : ofertas.length === 2
        ? "sm:grid-cols-2 max-w-3xl"
        : "sm:grid-cols-2 lg:grid-cols-3";

  return (
    <div className="space-y-8">
      {ofertas.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card">
          <EmptyState
            icon={Layers}
            title="No hay planes disponibles"
            description="Todavia no hay ningun plan que puedas elegir. Escribenos y lo revisamos contigo."
          />
        </div>
      ) : (
        <ul className={cn("grid gap-4", columnas)}>
          {ofertas.map((opcion) => (
            <PlanCard
              key={opcion.id}
              plan={opcion}
              actual={opcion.id === current?.id}
              desde={opcion.id === current?.id ? assignedAt : null}
              cupoIa={cuposIa[opcion.id] ?? null}
              siguiente={opcion.id === planSiguiente}
              deshacer={opcion.id === current?.id && planSiguiente !== null}
              disabled={guardando}
              onElegir={() =>
                opcion.id === current?.id && planSiguiente !== null
                  ? programarCambio(opcion)
                  : setConfirmando(opcion)
              }
            />
          ))}
        </ul>
      )}

      <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
        {cobroActivo
          ? "Los planes de pago piden tarjeta: se cobra el periodo al elegirlos y se renuevan solos hasta que canceles en «Pago y renovacion»."
          : "Elegir un plan no genera cobro mientras los pagos en linea no esten activos."}
      </p>

      {confirmando && (
        <Dialog
          title={
            cobroActivo && confirmando.priceCents > 0 && yaSuscrito
              ? `Pasar a ${confirmando.title}`
              : cobroActivo && confirmando.priceCents > 0
              ? `Suscribirte a ${confirmando.title}`
              : `Cambiar al plan ${confirmando.title}?`
          }
          description={
            cobroActivo && confirmando.priceCents > 0 && yaSuscrito
              ? "El cambio aplica desde tu proxima renovacion."
              : cobroActivo && confirmando.priceCents > 0
              ? `Se cobrara ${formatCop(confirmando.priceCents)} (${PLAN_PERIOD_LABEL[confirmando.period].toLowerCase()}) y luego se renovara automaticamente.`
              : current
                ? `Tu negocio deja de estar en "${current.title}".`
                : "Tu negocio pasa a tener este plan."
          }
          onClose={() => setConfirmando(null)}
        >
          <div className="space-y-4">
            {cobroActivo && confirmando.priceCents > 0 ? (
              yaSuscrito ? (
                <>
                  <p className="rounded-lg border border-border bg-muted/40 px-3 py-2.5 text-sm">
                    <strong className="font-medium">No se cobra nada ahora.</strong>{" "}
                    {renovacion
                      ? `Desde tu proxima renovacion (${fechaCorta(renovacion)}) se cobrara ${formatCop(confirmando.priceCents)} con tu tarjeta guardada y quedaras en este plan.`
                      : `En tu proxima renovacion se cobrara ${formatCop(confirmando.priceCents)} con tu tarjeta guardada y quedaras en este plan.`}
                  </p>
                  <Comparacion actual={current} nuevo={confirmando} />
                  <div className="flex flex-wrap justify-end gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setConfirmando(null)}
                      disabled={guardando}
                    >
                      Cancelar
                    </Button>
                    <Button
                      type="button"
                      loading={guardando}
                      onClick={() => programarCambio(confirmando)}
                    >
                      Cambiar en la renovacion
                    </Button>
                  </div>
                </>
              ) : (
                <>
                  <Comparacion actual={current} nuevo={confirmando} />
                  <OpcionesDePago
                    businessId={businessId}
                    plan={confirmando}
                    billing={billing}
                    defaultEmail={defaultEmail}
                    boton={`Pagar ${formatCop(confirmando.priceCents)} y activar`}
                    onListo={() => setConfirmando(null)}
                  />
                </>
              )
            ) : (
              <>
                <p className="rounded-lg border border-border bg-muted/40 px-3 py-2.5 text-sm">
                  <strong className="font-medium">No se te va a cobrar nada.</strong>{" "}
                  {cobroActivo
                    ? "Este plan no tiene precio."
                    : "Todavia no hay pagos en linea activos: solo queda anotado el plan."}
                </p>
                <Comparacion actual={current} nuevo={confirmando} />
                <div className="flex flex-wrap justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setConfirmando(null)}
                    disabled={guardando}
                  >
                    Cancelar
                  </Button>
                  <Button
                    type="button"
                    loading={guardando}
                    onClick={() => elegirSinCobro(confirmando)}
                  >
                    Si, elegir este plan
                  </Button>
                </div>
              </>
            )}
          </div>
        </Dialog>
      )}
    </div>
  );
}

function PlanCard({
  plan,
  actual,
  desde,
  cupoIa,
  siguiente = false,
  deshacer = false,
  disabled,
  onElegir,
}: {
  plan: PlanOffer;
  actual: boolean;
  desde: string | null;
  cupoIa: number | null;
  siguiente?: boolean;
  /** Es su plan y hay un cambio programado: el boton lo deshace. */
  deshacer?: boolean;
  disabled: boolean;
  onElegir: () => void;
}) {
  const extras = PRODUCT_MODULES.filter((m) => plan.modules.includes(m.id));

  return (
    <li
      className={cn(
        "flex flex-col rounded-2xl border bg-card p-6",
        actual ? "border-foreground/20" : "border-border",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-sm font-medium text-foreground">{plan.title}</h2>
        {actual && (
          <span className="shrink-0 text-xs text-muted-foreground">Tu plan</span>
        )}
        {siguiente && (
          <span className="shrink-0 text-xs text-muted-foreground">Desde la renovacion</span>
        )}
      </div>

      <p className="mt-5 text-[2rem] font-semibold leading-none tracking-tight">
        {formatCop(plan.priceCents)}
      </p>
      <p className="mt-2 text-sm text-muted-foreground">
        {PLAN_PERIOD_LABEL[plan.period]}
        {plan.periodMonths > 1 && ` · ${formatCop(plan.monthlyPriceCents)}/mes`}
      </p>

      {plan.description && (
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{plan.description}</p>
      )}

      {actual && desde && (
        <p className="mt-2 text-xs text-muted-foreground">Desde {fechaCorta(desde)}</p>
      )}

      <ul className="mt-6 flex-1 space-y-2.5">
        <Incluye>Chats, agentes y plantillas</Incluye>
        <Incluye>
          {plan.maxAgents === null
            ? "Usuarios del equipo ilimitados"
            : `Hasta ${plan.maxAgents} usuarios del equipo`}
        </Incluye>
        <Incluye>
          {cupoIa === null
            ? "IA sin tope mensual"
            : `US$ ${cupoIa.toLocaleString("es-CO", { maximumFractionDigits: 2 })} de IA al mes`}
        </Incluye>
        {extras.map((m) => (
          <Incluye key={m.id}>{m.label}</Incluye>
        ))}
      </ul>

      {!plan.active && (
        <p className="mt-5 text-xs leading-relaxed text-muted-foreground">
          Este plan ya no esta en el catalogo. Lo conservas tal cual, pero si
          eliges otro no podras volver a el.
        </p>
      )}

      <Button
        type="button"
        className="mt-8 w-full"
        variant={actual ? "outline" : "primary"}
        disabled={(actual && !deshacer) || siguiente || disabled || (!plan.active && !deshacer)}
        onClick={onElegir}
      >
        {deshacer
          ? "Quedarme en este plan"
          : actual
          ? "Es tu plan"
          : siguiente
            ? "Cambio programado"
            : plan.priceCents > 0
              ? "Elegir y pagar"
              : "Elegir este plan"}
      </Button>
    </li>
  );
}

function Incluye({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2.5 text-sm leading-snug text-foreground">
      <Check className="mt-0.5 size-4 shrink-0 text-muted-foreground" strokeWidth={1.75} aria-hidden />
      <span>{children}</span>
    </li>
  );
}

function Comparacion({ actual, nuevo }: { actual: PlanOffer | null; nuevo: PlanOffer }) {
  const pierde = (actual?.modules ?? []).filter((m) => !nuevo.modules.includes(m));
  const bajaElTope =
    nuevo.maxAgents !== null &&
    (actual === null || actual.maxAgents === null || nuevo.maxAgents < actual.maxAgents);

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Columna titulo="Ahora" plan={actual} />
        <Columna titulo="Quedaria" plan={nuevo} />
      </div>

      {(pierde.length > 0 || bajaElTope) && (
        <ul className="space-y-2">
          {pierde.length > 0 && (
            <li className="flex items-start gap-2.5 rounded-lg border border-[var(--warning)]/30 bg-[var(--warning)]/8 px-3 py-2 text-xs">
              <XCircle className="mt-0.5 size-3.5 shrink-0 text-[var(--warning)]" aria-hidden />
              <span>
                El plan nuevo no incluye{" "}
                <strong className="font-medium">{nombresDe(pierde)}</strong>.
              </span>
            </li>
          )}
          {bajaElTope && (
            <li className="flex items-start gap-2.5 rounded-lg border border-[var(--warning)]/30 bg-[var(--warning)]/8 px-3 py-2 text-xs">
              <Users className="mt-0.5 size-3.5 shrink-0 text-[var(--warning)]" aria-hidden />
              <span>
                El limite de usuarios del equipo baja a{" "}
                <strong className="font-medium">{nuevo.maxAgents}</strong>. Nadie de tu
                equipo pierde el acceso por esto.
              </span>
            </li>
          )}
        </ul>
      )}
    </div>
  );
}

function Columna({ titulo, plan }: { titulo: string; plan: PlanOffer | null }) {
  return (
    <div className="rounded-lg border border-border px-3 py-2.5">
      <p className="text-xs font-medium uppercase tracking-[0.06em] text-subtle">{titulo}</p>
      {plan ? (
        <>
          <p className="mt-1 truncate text-sm font-medium">{plan.title}</p>
          <p className="text-xs text-muted-foreground">
            {formatCop(plan.priceCents)} · {PLAN_PERIOD_LABEL[plan.period].toLowerCase()}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {plan.modules.length === 0 ? "Solo lo basico" : nombresDe(plan.modules)}
          </p>
        </>
      ) : (
        <p className="mt-1 text-sm text-muted-foreground">Sin plan</p>
      )}
    </div>
  );
}

function nombresDe(modules: ProductModule[]): string {
  return PRODUCT_MODULES.filter((m) => modules.includes(m.id))
    .map((m) => m.label)
    .join(", ");
}

function fechaCorta(iso: string): string {
  return new Intl.DateTimeFormat("es-CO", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(iso));
}
