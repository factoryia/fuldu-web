"use client";

import { useState } from "react";
import { FileClock } from "lucide-react";

import { CelularesDeProfesiogramas } from "@/components/profesiogramas/celulares-de-profesiogramas";
import { ConsultarProfesiograma } from "@/components/profesiogramas/consultar-profesiograma";
import { DocumentosDeProfesiogramas } from "@/components/profesiogramas/documentos-de-profesiogramas";
import { PasosDeProfesiogramas } from "@/components/profesiogramas/pasos-de-profesiogramas";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Tabs } from "@/components/ui/tabs";
import type { CelularDeProfesiogramas, DocumentoDeProfesiograma, FuenteDeProfesiogramas } from "@/types";

type Vista = "consultar" | "documentos";

/**
 * Dos trabajos distintos, uno a la vez: la auxiliar consulta y Direccion Medica
 * prepara los documentos. Mientras no haya ninguno validado se abre en la
 * preparacion, que es lo unico que se puede hacer.
 */
export function PantallaDeProfesiogramas({
  businessId,
  documentos,
  fuente,
  celulares = null,
  consulta,
  administra,
}: {
  businessId: string;
  documentos: DocumentoDeProfesiograma[];
  fuente: FuenteDeProfesiogramas | null;
  /** Null: no se pudieron cargar, o quien mira no administra. */
  celulares?: CelularDeProfesiogramas[] | null;
  consulta: boolean;
  administra: boolean;
}) {
  const listos = documentos.filter((d) => d.activoEnFuente && d.estadoUltima === "VALIDATED_ACTIVE").length;
  const [vista, setVista] = useState<Vista>(consulta && (listos > 0 || !administra) ? "consultar" : "documentos");

  return (
    <div className="space-y-5">
      {consulta && administra && (
        <Tabs
          tabs={[
            { id: "consultar", label: "Consultar" },
            { id: "documentos", label: "Documentos" },
          ]}
          active={vista}
          onChange={(id) => setVista(id as Vista)}
        />
      )}

      {vista === "consultar" ? (
        listos > 0 ? (
          <ConsultarProfesiograma businessId={businessId} documentos={documentos} />
        ) : (
          <Card>
            <EmptyState
              icon={FileClock}
              title="Todavía no hay nada para consultar"
              description={
                administra
                  ? "Primero hay que traer los profesiogramas y validar al menos uno."
                  : "Dirección Médica aún no ha validado ningún profesiograma. Cuando lo haga, aquí podrás consultar."
              }
              action={administra && <Button onClick={() => setVista("documentos")}>Ver qué falta</Button>}
            />
          </Card>
        )
      ) : (
        <div className="space-y-8">
          <PasosDeProfesiogramas businessId={businessId} documentos={documentos} fuente={fuente} />
          {celulares && <CelularesDeProfesiogramas businessId={businessId} iniciales={celulares} />}
          <DocumentosDeProfesiogramas businessId={businessId} documentos={documentos} />
        </div>
      )}
    </div>
  );
}
