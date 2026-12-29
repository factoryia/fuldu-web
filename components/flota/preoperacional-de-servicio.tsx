"use client";

import { useRouter } from "next/navigation";

import { preoperacionalDeServicioAction } from "@/lib/actions/programacion";
import { PreoperacionalForm } from "@/components/flota/preoperacional-form";
import type { FormatoPreoperacional, Servicio } from "@/types";

/** El de un servicio: el vehiculo, el conductor y la fecha ya se saben. Al guardar vuelve al servicio. */
export function PreoperacionalDeServicio({
  businessId,
  servicio,
  formato,
  hoy,
}: {
  businessId: string;
  servicio: Servicio;
  formato: FormatoPreoperacional;
  hoy: string;
}) {
  const router = useRouter();
  return (
    <PreoperacionalForm
      formato={formato}
      hoy={hoy}
      quien={{ en: "servicio", vehiculo: servicio.vehiculo?.placa ?? "", conductor: servicio.conductor?.nombre ?? "" }}
      enviar={async (datos) => {
        const r = await preoperacionalDeServicioAction(businessId, servicio.id, datos);
        if (r.ok) router.push(`/flota/servicios/${servicio.id}`);
        return r;
      }}
    />
  );
}
