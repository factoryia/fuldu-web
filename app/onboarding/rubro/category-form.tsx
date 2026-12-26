"use client";

import { useActionState, useState } from "react";
import {
  Briefcase,
  Bus,
  GraduationCap,
  HeartPulse,
  Home,
  MoreHorizontal,
  ShoppingBag,
  UtensilsCrossed,
} from "lucide-react";

import { saveCategoryAction, type StepState } from "@/lib/actions/onboarding";
import { Alert } from "@/components/ui/alert";
import { AuthButton } from "@/components/auth/auth-button";
import { ChoiceCards } from "@/components/onboarding/choice-cards";
import { ModulePicker } from "@/components/negocio/module-picker";
import { modulesForCategory, type ProductModule } from "@/lib/modulos";
import type { BusinessCategory, Setup } from "@/types";

const initialState: StepState = {};

/**
 * Los rubros disponibles.
 *
 * De esto dependeran los modulos que vea el negocio: un restaurante necesita
 * carta y pedidos donde una inmobiliaria necesita fichas de inmueble. Hoy solo
 * se guarda; la descripcion dice lo que habra, sin prometer fechas.
 */
const RUBROS = [
  { value: "RESTAURANT", label: "Restaurante", icon: UtensilsCrossed },
  { value: "RETAIL", label: "Tienda o comercio", icon: ShoppingBag },
  { value: "HEALTH", label: "Salud y bienestar", icon: HeartPulse },
  { value: "SERVICES", label: "Servicios", icon: Briefcase },
  { value: "EDUCATION", label: "Educacion", icon: GraduationCap },
  { value: "REAL_ESTATE", label: "Inmobiliaria", icon: Home },
  { value: "TRANSPORT", label: "Transporte", icon: Bus },
  { value: "OTHER", label: "Otro", icon: MoreHorizontal },
] as const;

export function CategoryForm({ setup }: { setup: Setup }) {
  const [state, formAction, pending] = useActionState(saveCategoryAction, initialState);
  const [category, setCategory] = useState<BusinessCategory | null>(setup.category);
  const [modules, setModules] = useState<ProductModule[]>(
    setup.modules?.length ? setup.modules : modulesForCategory(setup.category),
  );

  return (
    <form action={formAction} className="flex flex-col gap-5">
      {state.error && (
        <Alert variant="error" className="rounded-[var(--auth-r-block)]">
          {state.error}
        </Alert>
      )}

      <ChoiceCards
        name="category"
        options={RUBROS}
        value={category}
        onChange={(v) => {
          const next = v as BusinessCategory;
          setCategory(next);
          setModules(modulesForCategory(next));
        }}
        columns={3}
        disabled={pending}
      />

      {category && (
        <div className="space-y-2">
          <span className="block text-[length:var(--auth-label-size)] font-medium text-auth-title">
            Que modulos quieres?
          </span>
          <p className="text-xs text-auth-subtle">
            Sugeridos para este oficio. Puedes marcar o quitar: un restaurante
            suele llevar PQRS y vacantes; un desarrollador, no.
          </p>
          <ModulePicker selected={modules} onChange={setModules} disabled={pending} />
        </div>
      )}

      <AuthButton
        className="mt-1"
        loading={pending}
        loadingLabel="Guardando..."
        disabled={!category}
      >
        Continuar
      </AuthButton>
    </form>
  );
}
