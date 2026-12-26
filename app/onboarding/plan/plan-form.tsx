"use client";

import { useActionState, useState } from "react";
import { Check } from "lucide-react";

import { savePlanAction, type StepState } from "@/lib/actions/onboarding";
import { Alert } from "@/components/ui/alert";
import { AuthButton } from "@/components/auth/auth-button";
import { cn } from "@/lib/utils";
import type { SubscriptionPlan, Setup } from "@/types";

interface Plan {
  value: SubscriptionPlan;
  label: string;
  price: string;
  note: string;
  features: readonly string[];
  recommended?: boolean;
}

const initialState: StepState = {};

/**
 * Los planes.
 *
 * No se cobran: no hay pasarela conectada, y el asistente no la simula. Lo que
 * hace este paso es guardar cual eligio, para que el dia que haya cobro no
 * haya que preguntarselo otra vez a todo el mundo.
 *
 * No usa ChoiceCards porque una tarjeta de plan lleva precio y lista de
 * caracteristicas, que es una forma distinta a las demas elecciones.
 */
const PLANES: readonly Plan[] = [
  {
    value: "FREE",
    label: "Inicial",
    price: "Gratis",
    note: "Para empezar",
    features: ["2 numeros de WhatsApp", "2 usuarios", "Bandeja compartida"],
  },
  {
    value: "PRO",
    label: "Profesional",
    price: "$99.000",
    note: "al mes",
    features: ["1 numero de WhatsApp", "10 usuarios", "Respuestas con IA", "Informes"],
    recommended: true,
  },
  {
    value: "BUSINESS",
    label: "Empresa",
    price: "$249.000",
    note: "al mes",
    features: ["Varios numeros", "Usuarios ilimitados", "IA y automatizaciones", "Soporte prioritario"],
  },
] as const;

export function PlanForm({ setup }: { setup: Setup }) {
  const [state, formAction, pending] = useActionState(savePlanAction, initialState);
  const [plan, setPlan] = useState<SubscriptionPlan>(setup.plan);

  return (
    <form action={formAction} className="flex flex-col gap-5">
      {state.error && (
        <Alert variant="error" className="rounded-[var(--auth-r-block)]">
          {state.error}
        </Alert>
      )}

      <div className="grid gap-3 sm:grid-cols-3" role="radiogroup">
        {PLANES.map((option) => {
          const selected = plan === option.value;

          return (
            <label
              key={option.value}
              className={cn(
                "relative flex cursor-pointer flex-col gap-3 rounded-[var(--auth-r-block)] border p-4 transition-colors duration-150",
                "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--ring)]",
                selected
                  ? "border-auth-brand bg-auth-brand/[0.06]"
                  : "border-auth-line hover:border-auth-placeholder/60 hover:bg-auth-title/[0.03]",
              )}
            >
              <input
                type="radio"
                name="plan"
                value={option.value}
                checked={selected}
                disabled={pending}
                onChange={() => setPlan(option.value)}
                className="sr-only"
              />

              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-[length:var(--auth-label-size)] font-medium text-auth-title">
                    {option.label}
                  </span>
                  {option.recommended && (
                    <span className="rounded-md bg-auth-brand/12 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-auth-brand">
                      Recomendado
                    </span>
                  )}
                </div>

                <p className="text-lg font-semibold leading-none text-auth-title">{option.price}</p>
                <p className="text-xs text-auth-subtle">{option.note}</p>
              </div>

              <ul className="space-y-1.5">
                {option.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2 text-xs text-auth-subtle">
                    <Check
                      className={cn("mt-0.5 size-3 shrink-0", selected ? "text-auth-brand" : "text-auth-placeholder")}
                      strokeWidth={3}
                      aria-hidden
                    />
                    {feature}
                  </li>
                ))}
              </ul>
            </label>
          );
        })}
      </div>

      {/* Lo que no se dice se supone, y aqui suponer sale caro. */}
      <p className="text-center text-xs text-auth-subtle">
        No pedimos tarjeta. Podras cambiar de plan cuando quieras.
      </p>

      <AuthButton loading={pending} loadingLabel="Guardando...">
        Continuar
      </AuthButton>
    </form>
  );
}
