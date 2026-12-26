"use client";

import { useState } from "react";
import { CircleCheck } from "lucide-react";

import { enviarPorEnlaceAction } from "@/lib/actions/preoperacional";
import { PreoperacionalForm } from "@/components/flota/preoperacional-form";
import { EmptyState } from "@/components/ui/empty-state";
import type { PaginaDePreoperacional } from "@/types";

export function InspeccionPorEnlace({ token, pagina, hoy }: { token: string; pagina: PaginaDePreoperacional; hoy: string }) {
  const [listo, setListo] = useState(false);
  if (listo) {
    return (
      <EmptyState icon={CircleCheck} title="Inspección enviada" description={`${pagina.negocio} ya la recibió. Puedes cerrar esta página.`} />
    );
  }
  return (
    <PreoperacionalForm
      formato={pagina.formato}
      quien={{ en: "enlace", nombre: pagina.destinatario ?? "" }}
      hoy={hoy}
      enviar={async (datos) => {
        const r = await enviarPorEnlaceAction(token, datos);
        if (r.ok) setListo(true);
        return r;
      }}
    />
  );
}
