"use client";

import { useTransition } from "react";

import { changeJobTitleAction } from "@/lib/actions/team";
import { CARGOS } from "@/lib/roles";

export function CargoSelect({
  businessId,
  userId,
  value,
}: {
  businessId: string;
  userId: string;
  value: string;
}) {
  const [pending, startTransition] = useTransition();
  const actual = value.trim() || "Asesor";
  const opciones = CARGOS.includes(actual as (typeof CARGOS)[number])
    ? CARGOS
    : ([actual, ...CARGOS] as readonly string[]);

  return (
    <select
      value={actual}
      disabled={pending}
      aria-label="Cargo"
      onChange={(e) =>
        startTransition(() => {
          void changeJobTitleAction(businessId, userId, e.target.value);
        })
      }
      className="h-8 max-w-[9.5rem] rounded-lg border border-border bg-background px-2 text-xs text-muted-foreground outline-none transition-colors focus-visible:border-primary disabled:opacity-50"
    >
      {opciones.map((c) => (
        <option key={c} value={c}>
          {c}
        </option>
      ))}
    </select>
  );
}
