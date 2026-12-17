import { notFound } from "next/navigation";

import { PageHeader } from "@/components/layout/page-header";
import { PageContainer } from "@/components/layout/page-container";
import { Alert } from "@/components/ui/alert";
import {
  PlantillasTabs,
  vistaDe,
  vistasDisponibles,
} from "@/components/plantillas/plantillas-tabs";
import { TemplateCard } from "@/components/plantillas/template-card";
import { Historial } from "@/components/plantillas/automatizacion/historial";
import { PanelDeAutomatizacion } from "@/components/plantillas/automatizacion/panel";
import {
  agentes,
  envios,
  estado,
  etiquetas,
  exclusiones,
  permisos,
  plantillas,
} from "./datos";
import { DemoDeSegmentacion } from "./segmentacion-demo";
import { DemoDeEnvios } from "./envios-demo";

export const metadata = { title: "Plantillas (demo)" };

/**
 * Demo de desarrollo de /plantillas con datos de prueba y sin backend.
 *
 *   ?vista=seguimiento | historial | segmentacion | envios
 *   &campana=demo-campana|demo-2|demo-3   envios: una campana (en marcha, programada, pausada)
 *   &sinconfig=1   seguimiento sin configurar
 *   &gestor=0      quien no gestiona plantillas
 *   &fallo=1       las listas no cargan (en segmentacion, la busqueda falla)
 *   &vacio=1       historial vacio
 *   &numeros=0|2   segmentacion sin numeros de Meta, o con dos
 *   &muchos=1      segmentacion por encima del maximo
 */
export default async function PlantillasDemoPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  if (process.env.NODE_ENV === "production") notFound();
  const sp = await searchParams;
  const canManage = sp.gestor !== "0";
  const fallo = sp.fallo === "1";
  const vacio = sp.vacio === "1";
  const vistas = vistasDisponibles(true, canManage);
  const vista = vistaDe(sp.vista, vistas);

  return (
    <PageContainer>
      <PageHeader
        title="Plantillas"
        description="Los mensajes con los que puedes escribir primero a un cliente o retomar una conversacion pasadas 24 horas."
      />
      <PlantillasTabs activa={vista} vistas={vistas} />

      {vista === "plantillas" && (
        <>
          <p className="text-xs text-muted-foreground">
            Cuenta de WhatsApp Business{" "}
            <span className="font-mono">1234567890</span>
          </p>
          {fallo && (
            <Alert variant="error" className="mt-6">
              No se pudieron cargar las plantillas desde Meta.
            </Alert>
          )}
          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {plantillas.map((t) => (
              <TemplateCard
                key={t.name}
                businessId="demo"
                template={t}
                canManage={canManage}
              />
            ))}
          </div>
        </>
      )}

      {vista === "seguimiento" && (
        <PanelDeAutomatizacion
          businessId="demo"
          estado={estado(sp.sinconfig !== "1")}
          canManage={canManage}
          plantillas={fallo ? null : plantillas}
          etiquetas={fallo ? null : etiquetas}
          agentes={agentes}
        />
      )}

      {vista === "historial" && (
        <Historial
          businessId="demo"
          envios={fallo ? null : vacio ? [] : envios}
          permisos={vacio ? [] : permisos}
          exclusiones={vacio ? [] : exclusiones}
          limite={100}
        />
      )}

      {vista === "segmentacion" && (
        <DemoDeSegmentacion
          etiquetas={etiquetas}
          numeros={sp.numeros === "0" ? 0 : sp.numeros === "2" ? 2 : 1}
          falla={fallo}
          muchos={sp.muchos === "1"}
        />
      )}

      {vista === "envios" && <DemoDeEnvios campanaId={sp.campana ?? null} />}
    </PageContainer>
  );
}
