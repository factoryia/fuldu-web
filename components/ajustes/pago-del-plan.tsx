"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CreditCard, ExternalLink, Lock } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { estadoDeSuscripcion, fechaLarga } from "@/lib/cobro-del-plan";
import { formatCop } from "@/lib/format";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { tokenizarTarjetaWompi } from "@/lib/wompi-token";
import type { PlanOffer, PlanSubscriptionView } from "@/types";
import { PLAN_PERIOD_LABEL } from "@/types";

/**
 * Pago y renovacion automatica del plan con Wompi.
 *
 * La tarjeta se tokeniza en el navegador (llave publica). Nosotros solo
 * guardamos el payment_source_id y cobramos cada periodo hasta que cancelen.
 *
 * El cobro va por Route Handler (/api/.../subscription), no por Server Action:
 * un id de Action desfasado entre builds dejaba "was not found on the server".
 */
export function PagoDelPlan({
  businessId,
  plan,
  billing,
  defaultEmail,
}: {
  businessId: string;
  plan: PlanOffer | null;
  billing: PlanSubscriptionView;
  defaultEmail: string;
}) {
  const sub = billing.subscription;
  const viva = sub && sub.status !== "CANCELLED";

  if (!billing.wompiReady && !billing.mercadoPagoReady) {
    return (
      <section className="rounded-2xl border border-border bg-card p-5">
        <h2 className="text-base font-semibold">Pago y renovacion</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          El pago con tarjeta todavia no esta activo para tu negocio. Por ahora
          tu plan no se cobra en linea.
        </p>
      </section>
    );
  }

  if (viva) {
    return (
      <SuscripcionActiva
        businessId={businessId}
        plan={plan}
        sub={sub}
        billing={billing}
        defaultEmail={defaultEmail}
      />
    );
  }

  if (!plan || plan.priceCents <= 0) {
    return (
      <section className="rounded-2xl border border-border bg-card p-5">
        <h2 className="text-base font-semibold">Pago y renovacion</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Tu plan actual no tiene precio. Cuando elijas uno de pago, aqui
          guardaras la tarjeta para la renovacion automatica.
        </p>
      </section>
    );
  }

  return (
    <section className="space-y-4 rounded-2xl border border-border bg-card p-5">
      <div>
        <h2 className="text-base font-semibold">Pago y renovacion</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Guarda tu tarjeta para que se cobre{" "}
          <strong className="font-medium text-foreground">
            {formatCop(plan.priceCents)}
          </strong>{" "}
          ({PLAN_PERIOD_LABEL[plan.period].toLowerCase()}) hasta que canceles.
          No guardamos el numero de tu tarjeta.
        </p>
      </div>
      <OpcionesDePago
        businessId={businessId}
        plan={plan}
        billing={billing}
        defaultEmail={defaultEmail}
        boton="Activar renovacion automatica"
      />
    </section>
  );
}

/**
 * Las formas de pagar un plan segun lo que este activo: tarjeta (Wompi) y/o
 * Mercado Pago. Con las dos, se ofrecen una debajo de la otra.
 */
export function OpcionesDePago({
  businessId,
  plan,
  billing,
  defaultEmail,
  boton,
  onListo,
}: {
  businessId: string;
  plan: PlanOffer | null;
  billing: PlanSubscriptionView;
  defaultEmail: string;
  boton: string;
  onListo?: () => void;
}) {
  return (
    <div className="space-y-5">
      {billing.wompiReady && (
        <FormularioTarjeta
          businessId={businessId}
          plan={plan}
          billing={billing}
          defaultEmail={defaultEmail}
          boton={boton}
          onListo={onListo}
        />
      )}
      {billing.wompiReady && billing.mercadoPagoReady && (
        <p className="text-center text-xs text-muted-foreground">o</p>
      )}
      {billing.mercadoPagoReady && (
        <PagarConMercadoPago
          businessId={businessId}
          plan={plan}
          defaultEmail={defaultEmail}
        />
      )}
    </div>
  );
}

/**
 * Paga en la pagina de Mercado Pago: aqui solo se pide el correo del recibo y
 * se manda al cliente a autorizar el cobro. La tarjeta nunca pasa por fuldu.
 */
export function PagarConMercadoPago({
  businessId,
  plan,
  defaultEmail,
}: {
  businessId: string;
  plan: PlanOffer | null;
  defaultEmail: string;
}) {
  const [email, setEmail] = useState(defaultEmail);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function pagar(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!plan) return;
    start(async () => {
      const res = await fetch(`/api/businesses/${businessId}/subscription/mercadopago`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId: plan.id, customerEmail: email.trim() }),
      });
      const body = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        message?: string;
        checkoutUrl?: string;
      };
      if (!res.ok || !body.ok || !body.checkoutUrl) {
        setError(body.message ?? "No se pudo iniciar el pago con Mercado Pago.");
        return;
      }
      window.location.assign(body.checkoutUrl);
    });
  }

  return (
    <form onSubmit={pagar} className="space-y-3">
      <p className="flex items-start gap-2 text-xs text-muted-foreground">
        <Lock className="mt-0.5 size-3.5 shrink-0" aria-hidden />
        {plan
          ? `Pagas ${formatCop(plan.priceCents)} (${PLAN_PERIOD_LABEL[plan.period].toLowerCase()}) en la pagina de Mercado Pago y se renueva solo hasta que canceles.`
          : "Pagas en la pagina de Mercado Pago y se renueva solo hasta que canceles."}
      </p>
      <Field label="Correo del recibo" htmlFor="mp-email">
        <Input
          id="mp-email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </Field>
      {error && (
        <p className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" className="w-full" loading={pending} disabled={!plan}>
        <ExternalLink className="size-4" aria-hidden />
        Pagar con Mercado Pago
      </Button>
    </form>
  );
}

function SuscripcionActiva({
  businessId,
  plan,
  sub,
  billing,
  defaultEmail,
}: {
  businessId: string;
  plan: PlanOffer | null;
  sub: NonNullable<PlanSubscriptionView["subscription"]>;
  billing: PlanSubscriptionView;
  defaultEmail: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [cambiando, setCambiando] = useState(false);

  function cancelar() {
    if (!confirm("¿Cancelar la renovacion automatica? No se haran mas cobros.")) return;
    start(async () => {
      const res = await fetch(`/api/businesses/${businessId}/subscription`, {
        method: "DELETE",
      });
      const body = (await res.json().catch(() => ({}))) as { ok?: boolean; message?: string };
      if (!res.ok || !body.ok) {
        toast.error(body.message ?? "No se pudo cancelar.");
        return;
      }
      toast.success("Suscripcion cancelada. Ya no se renovara sola.");
      router.refresh();
    });
  }

  const estado = estadoDeSuscripcion(sub);
  const debe = sub.status === "PAST_DUE";
  const conMercadoPago = sub.provider === "MERCADOPAGO";

  return (
    <section
      className={cn(
        "space-y-4 rounded-2xl border bg-card p-5",
        estado.tono === "error"
          ? "border-destructive/40"
          : estado.tono === "aviso"
            ? "border-[var(--warning)]/40"
            : "border-border",
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">Pago y renovacion</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            <span
              className={cn(
                "font-medium",
                estado.tono === "error" && "text-destructive",
                estado.tono === "aviso" && "text-[var(--warning)]",
                estado.tono === "ok" && "text-foreground",
              )}
            >
              {estado.etiqueta}
            </span>
            {plan ? ` · ${plan.title}` : ""}
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-xs">
          <CreditCard className="size-3.5" aria-hidden />
          {sub.provider === "MERCADOPAGO"
            ? `Mercado Pago${sub.cardBrand ? ` · ${sub.cardBrand.toUpperCase()}` : ""}`
            : `${(sub.cardBrand ?? "Tarjeta").toUpperCase()} ···· ${sub.cardLastFour ?? "****"}`}
        </span>
      </div>

      {estado.detalle.length > 0 && (
        <ul className="space-y-1 text-sm text-muted-foreground">
          {estado.detalle.map((linea) => (
            <li key={linea}>{linea}</li>
          ))}
        </ul>
      )}

      {sub.lastChargedAt && (
        <p className="text-xs text-muted-foreground">
          Ultimo pago: {fechaLarga(sub.lastChargedAt)} · Recibos a {sub.customerEmail}
        </p>
      )}

      {conMercadoPago && sub.status === "PENDING" && plan && (
        <PagarConMercadoPago
          businessId={businessId}
          plan={plan}
          defaultEmail={sub.customerEmail || defaultEmail}
        />
      )}

      {conMercadoPago && sub.status !== "PENDING" && (
        <p className="text-xs text-muted-foreground">
          {debe
            ? "Mercado Pago reintenta el cobro solo. Para pagar con otra tarjeta, actualizala en tu cuenta de Mercado Pago o cancela y suscribete de nuevo."
            : "La tarjeta se cambia desde tu cuenta de Mercado Pago."}
        </p>
      )}

      {cambiando && !conMercadoPago ? (
        <div className="rounded-xl border border-border p-4">
          <h3 className="mb-3 text-sm font-medium">Nueva tarjeta</h3>
          <FormularioTarjeta
            businessId={businessId}
            plan={plan}
            billing={billing}
            defaultEmail={sub.customerEmail || defaultEmail}
            modo="cambiar"
            boton={debe ? "Guardar tarjeta y pagar ahora" : "Guardar tarjeta"}
            onListo={() => setCambiando(false)}
          />
          <Button
            type="button"
            variant="ghost"
            className="mt-2 w-full"
            onClick={() => setCambiando(false)}
          >
            Cancelar
          </Button>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {!conMercadoPago && (
            <Button
              type="button"
              variant={debe ? "primary" : "outline"}
              onClick={() => setCambiando(true)}
            >
              {debe ? "Cambiar tarjeta y pagar" : "Cambiar tarjeta"}
            </Button>
          )}
          <Button type="button" variant="ghost" loading={pending} onClick={cancelar}>
            Cancelar renovacion automatica
          </Button>
        </div>
      )}
    </section>
  );
}

/** Formulario reutilizable: se usa en la seccion y al elegir un plan de pago. */
export function FormularioTarjeta({
  businessId,
  plan,
  billing,
  defaultEmail,
  boton,
  onListo,
  modo = "suscribir",
}: {
  businessId: string;
  plan: PlanOffer | null;
  billing: PlanSubscriptionView;
  defaultEmail: string;
  boton: string;
  onListo?: () => void;
  /** "cambiar": otra tarjeta para la suscripcion que ya existe (no cobra si esta al dia). */
  modo?: "suscribir" | "cambiar";
}) {
  const router = useRouter();
  const [email, setEmail] = useState(defaultEmail);
  const [holder, setHolder] = useState("");
  const [number, setNumber] = useState("");
  const [exp, setExp] = useState("");
  const [cvc, setCvc] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!billing.publicKey) {
      setError("Wompi no devolvio la llave publica. Revisa la configuracion del servidor.");
      return;
    }

    const [mm, yy] = exp.includes("/") ? exp.split("/") : [exp.slice(0, 2), exp.slice(2)];
    if (!mm || !yy || mm.length !== 2 || (yy.length !== 2 && yy.length !== 4)) {
      setError("La fecha debe ir MM/AA.");
      return;
    }

    start(async () => {
      try {
        const { token } = await tokenizarTarjetaWompi({
          publicKey: billing.publicKey!,
          number,
          cvc,
          expMonth: mm.trim(),
          expYear: yy.trim(),
          cardHolder: holder,
        });

        const res =
          modo === "cambiar"
            ? await fetch(`/api/businesses/${businessId}/subscription/card`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ cardToken: token, customerEmail: email.trim() }),
              })
            : await fetch(`/api/businesses/${businessId}/subscription`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  planId: plan?.id,
                  customerEmail: email.trim(),
                  cardToken: token,
                }),
              });
        const body = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          message?: string;
        };

        if (!res.ok || !body.ok) {
          setError(
            body.message ??
              (modo === "cambiar"
                ? "No se pudo cambiar la tarjeta."
                : "No se pudo activar la suscripcion."),
          );
          return;
        }

        toast.success(
          modo === "cambiar"
            ? "Tarjeta actualizada. Los proximos cobros van a esta tarjeta."
            : plan
              ? `Suscripcion activa: se cobro ${formatCop(plan.priceCents)} y se renovara sola.`
              : "Suscripcion activa.",
        );
        onListo?.();
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "No se pudo tokenizar la tarjeta.");
      }
    });
  }

  return (
    <form onSubmit={enviar} className="space-y-4">
      <p className="flex items-start gap-2 text-xs text-muted-foreground">
        <Lock className="mt-0.5 size-3.5 shrink-0" aria-hidden />
        {modo === "cambiar" || !plan ? (
          <>
            La tarjeta vieja se borra de Wompi. Si tienes un pago pendiente, se cobra ya
            con la nueva. Los datos de la tarjeta van directo a Wompi.
          </>
        ) : (
          <>
            Se cobrara {formatCop(plan.priceCents)} ahora (
            {PLAN_PERIOD_LABEL[plan.period].toLowerCase()}) y luego en cada renovacion
            hasta que canceles. Los datos de la tarjeta van directo a Wompi.
          </>
        )}
      </p>

      <Field label="Correo del recibo" htmlFor="pago-email">
        <Input
          id="pago-email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </Field>

      <Field label="Nombre en la tarjeta" htmlFor="pago-holder">
        <Input
          id="pago-holder"
          required
          autoComplete="cc-name"
          value={holder}
          onChange={(e) => setHolder(e.target.value)}
          placeholder="Como aparece en la tarjeta"
        />
      </Field>

      <Field label="Numero de tarjeta" htmlFor="pago-number">
        <Input
          id="pago-number"
          required
          inputMode="numeric"
          autoComplete="cc-number"
          value={number}
          onChange={(e) => setNumber(e.target.value.replace(/[^\d\s]/g, ""))}
          placeholder="4242 4242 4242 4242"
        />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Vence (MM/AA)" htmlFor="pago-exp">
          <Input
            id="pago-exp"
            required
            inputMode="numeric"
            autoComplete="cc-exp"
            value={exp}
            onChange={(e) => setExp(e.target.value.replace(/[^\d/]/g, "").slice(0, 5))}
            placeholder="12/28"
          />
        </Field>
        <Field label="CVC" htmlFor="pago-cvc">
          <Input
            id="pago-cvc"
            required
            inputMode="numeric"
            autoComplete="cc-csc"
            value={cvc}
            onChange={(e) => setCvc(e.target.value.replace(/\D/g, "").slice(0, 4))}
            placeholder="123"
          />
        </Field>
      </div>

      {error && (
        <p className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      <Button type="submit" className="w-full" loading={pending}>
        {boton}
      </Button>

      {billing.publicKey?.startsWith("pub_test") && (
        <p className="text-xs text-muted-foreground">
          Sandbox: <code className="text-foreground">4242 4242 4242 4242</code> se aprueba y{" "}
          <code className="text-foreground">4111 1111 1111 1111</code> se rechaza; cualquier
          fecha futura y CVC de 3 digitos.
        </p>
      )}
    </form>
  );
}
