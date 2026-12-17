"use client";

import { useState, useTransition } from "react";

import { gruposDeVariantesLuciaAction } from "@/lib/actions/catalogo-lucia";
import type { GrupoDeVariantes } from "@/lib/conciliacion-lucia";
import type { GrupoConEstado } from "@/lib/variantes-lucia";
import { GruposDeVariantes } from "@/components/productos/lucia/grupos-de-variantes";
import type { PermisosDeVariantes } from "@/components/productos/lucia/separar-en-variantes";
import { VariantesDeLucia } from "@/components/productos/lucia/variantes-de-lucia";

/**
 * La pestana Variantes (Fase 2B): los genericos que hay que separar en las
 * referencias de Lucia de cada tono o talla, y los grupos de variantes que ya
 * existen con su identificacion y sus unidades por ubicacion. Al separar uno,
 * los grupos se vuelven a leer.
 */
export function PanelDeVariantes({
  businessId,
  genericos,
  grupos,
  permisos,
}: {
  businessId: string;
  /** Null si no se pudieron calcular: el resto sigue. */
  genericos: GrupoDeVariantes[] | null;
  grupos: GrupoConEstado[] | null;
  permisos: PermisosDeVariantes;
}) {
  const [actuales, setActuales] = useState(grupos);
  const [version, setVersion] = useState(0);
  const [, startCarga] = useTransition();

  function recargar() {
    startCarga(async () => {
      const r = await gruposDeVariantesLuciaAction(businessId);
      if (r.ok) {
        setActuales(r.valor);
        setVersion((v) => v + 1);
      }
    });
  }

  const sinNada = (genericos === null || genericos.length === 0) && (actuales === null || actuales.length === 0);
  return (
    <div className="space-y-6">
      {genericos && (
        <VariantesDeLucia grupos={genericos} businessId={businessId} permisos={permisos} onSeparado={recargar} />
      )}
      {actuales && (
        <GruposDeVariantes
          key={version}
          businessId={businessId}
          inicial={actuales}
          puedeRepartir={permisos.repartir}
          puedeAgregar={permisos.separar}
          puedeCrear={permisos.crear}
        />
      )}
      {sinNada && (
        <p className="text-sm text-muted-foreground">
          {genericos === null && actuales === null
            ? "No se pudieron cargar las variantes."
            : "No hay genericos por separar ni grupos de variantes."}
        </p>
      )}
    </div>
  );
}
