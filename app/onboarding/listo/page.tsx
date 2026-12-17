import Link from "next/link";
import { AlertTriangle, Check } from "lucide-react";

import { getSetup } from "@/lib/api";
import { withValidSession } from "@/lib/session-guard";
import { Alert } from "@/components/ui/alert";
import { OnboardingScreen } from "@/components/onboarding/onboarding-screen";
import { CATEGORY_LABEL, CHANNEL_LABEL, PLAN_LABEL } from "@/types";
import { FinishButton } from "./finish-button";

export const metadata = { title: "Todo listo" };

/**
 * Ultimo paso: un resumen antes de soltar a la persona en el panel.
 *
 * Existe por dos razones. Cierra el asistente con algo que se siente como un
 * logro en vez de terminar de golpe, y es la unica oportunidad de revisar lo
 * que se configuro cuando aun es barato volver atras.
 */
export default async function DoneStep() {
  const setup = await withValidSession(getSetup);

  const resumen = [
    { label: "Negocio", value: setup.name, href: "/onboarding/negocio" },
    {
      label: setup.legalType === "COMPANY" ? "NIT" : "Cedula",
      value: setup.taxId ?? "Sin definir",
      href: "/onboarding/negocio",
    },
    {
      label: "Rubro",
      value: setup.category ? CATEGORY_LABEL[setup.category] : "Sin definir",
      href: "/onboarding/rubro",
    },
    { label: "Plan", value: PLAN_LABEL[setup.plan], href: "/onboarding/plan" },
    {
      label: "WhatsApp",
      value: setup.channel ? CHANNEL_LABEL[setup.channel] : "Sin conectar",
      href: "/onboarding/canal",
    },
  ];

  return (
    <OnboardingScreen
      step="listo"
      title="Todo listo"
      lead={
        setup.connected && !setup.channelPending
          ? "Tu bandeja esta conectada. Ya puedes empezar a atender."
          : "Tu cuenta esta configurada."
      }
    >
      <div className="flex flex-col gap-5">
        {/*
          La conexion pudo fallar sin que el asistente se bloquee: se dice aqui
          y se ofrece la salida, en vez de dejar a alguien esperando mensajes
          que no van a llegar.
        */}
        {!setup.connected && (
          <Alert variant="error" className="rounded-[var(--auth-r-field)]">
            <span className="inline-flex items-center gap-1.5">
              <AlertTriangle className="size-3.5" aria-hidden />
              Tu WhatsApp aun no esta conectado.
            </span>{" "}
            Puedes entrar igual y terminar desde{" "}
            <Link href="/ajustes/cuentas/whatsapp" className="font-medium underline underline-offset-2">
              Cuentas
            </Link>{" "}
            en la bandeja.
          </Alert>
        )}

        <dl className="divide-y divide-auth-line overflow-hidden rounded-[var(--auth-r-field)] border border-auth-line">
          {resumen.map((fila) => (
            <div key={fila.label} className="flex items-center gap-4 px-4 py-3">
              <dt className="w-24 shrink-0 text-xs uppercase tracking-wide text-auth-subtle">
                {fila.label}
              </dt>
              <dd className="min-w-0 flex-1 truncate text-[length:var(--auth-label-size)] text-auth-title">
                {fila.value}
              </dd>
              <Link
                href={fila.href}
                className="shrink-0 text-xs text-auth-subtle underline underline-offset-4 transition-colors hover:text-auth-title"
              >
                Cambiar
              </Link>
            </div>
          ))}
        </dl>

        {/*
          Conectado y recibiendo no son lo mismo. Con la bandeja gestionada la
          cuenta puede existir sin que entre un solo mensaje, porque el numero
          se enlaza en Meta y eso todavia no lo automatizamos. Decir aqui que
          todo funciona dejaria a alguien esperando conversaciones que no van a
          llegar, y sin ninguna pista de por que.
        */}
        {setup.connected && setup.channelPending && (
          <Alert variant="info" className="rounded-[var(--auth-r-field)]">
            Tu bandeja ya existe, pero para recibir mensajes falta enlazar tu numero
            verificado de Meta.             Lo haces desde{" "}
            <Link href="/ajustes/cuentas/whatsapp" className="font-medium underline underline-offset-2">
              Cuentas
            </Link>{" "}
            en la bandeja, con la guia paso a paso.
          </Alert>
        )}

        {setup.connected && !setup.channelPending && (
          <p className="inline-flex items-center justify-center gap-1.5 text-xs text-[var(--success)]">
            <Check className="size-3.5" strokeWidth={3} aria-hidden />
            Bandeja conectada y recibiendo mensajes
          </p>
        )}

        <FinishButton />
      </div>
    </OnboardingScreen>
  );
}
