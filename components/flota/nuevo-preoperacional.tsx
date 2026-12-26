"use client";

import { useRouter } from "next/navigation";

import { hacerPreoperacionalAction } from "@/lib/actions/preoperacional";
import { PreoperacionalForm, type QuienInspecciona } from "@/components/flota/preoperacional-form";
import type { FormatoPreoperacional } from "@/types";

/** El del panel: al guardar abre el que quedo. */
export function NuevoPreoperacional({
  businessId,
  ...form
}: {
  businessId: string;
  formato: FormatoPreoperacional;
  quien: QuienInspecciona;
  hoy: string;
}) {
  const router = useRouter();
  return (
    <PreoperacionalForm
      {...form}
      enviar={async (datos) => {
        const r = await hacerPreoperacionalAction(businessId, datos);
        if (r.ok) router.push(`/flota/preoperacionales/${r.datos.id}`);
        return r;
      }}
    />
  );
}
