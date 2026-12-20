import Link from "next/link";
import { Sparkles } from "lucide-react";

import {
  BackendError,
  getAssistantStyle,
  getBusiness,
  getDailySummary,
  getDailySummaryLastExecution,
  getDailySummarySourceOrder,
  getDailySummarySources,
  listAssistantChannels,
  listAssistantTools,
  listTemplates,
} from "@/lib/api";
import { getAccess, requirePage } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { Alert } from "@/components/ui/alert";
import { EmptyState } from "@/components/ui/empty-state";
import { EstiloDelAsistente } from "@/components/ajustes/estilo-del-asistente";
import { HerramientasDelAsistente } from "@/components/ajustes/herramientas-del-asistente";
import { NumerosDelAsistente } from "@/components/ajustes/numeros-del-asistente";
import { FuentesDelResumenForm } from "@/components/ajustes/fuentes-del-resumen-form";
import { OrdenDelResumenForm } from "@/components/ajustes/orden-del-resumen-form";
import { PlantillaDelResumenForm } from "@/components/ajustes/plantilla-del-resumen-form";
import { ResumenDiarioForm } from "@/components/ajustes/resumen-diario-form";
import { UltimoResumenDiario } from "@/components/ajustes/ultimo-resumen-diario";
import type {
  AssistantChannel,
  AssistantTool,
  DailySummaryLastExecution,
  DailySummarySettings,
  DailySummarySourceOrder,
  DailySummarySources,
  MessageTemplate,
} from "@/types";

export const metadata = { title: "Asistente por WhatsApp" };

/**
 * Que numeros pueden hablar con el asistente interno.
 *
 * En la pantalla del asistente quien pregunta se sabe por la sesion. Por
 * WhatsApp no hay sesion: llega un numero, y ese numero es lo unico que
 * distingue al dueno de un cliente. Autorizar uno aqui es darle acceso al
 * correo del negocio desde un celular, y por eso vive en Ajustes y no en un
 * menu cualquiera.
 */
export default async function AjustesAsistentePage() {
  const user = await getUser();

  if (!user?.businessId) {
    return (
      <PageContainer>
        <EmptyState
          icon={Sparkles}
          title="Sin negocio asignado"
          description="El asistente trabaja sobre un negocio, y tu usuario no pertenece a ninguno."
        />
      </PageContainer>
    );
  }

  // Celulares y herramientas (ASISTENTE_CANALES) o resumen diario y tono
  // (ASISTENTE_AJUSTES): con ninguno de los dos, nada que ver aqui (permisos v2).
  await requirePage("GET_ASISTENTE_CANALES", "GET_ASISTENTE_AJUSTES");

  // El motivo viaja hasta la pantalla. Antes se tragaba con un catch que
  // devolvia null, y el dueno leia "no se pudieron cargar" sin saber si era un
  // permiso, un fallo del servidor o su sesion: para averiguarlo habia que
  // entrar a la maquina. Es el mismo error que se corrigio en las conexiones
  // de Meta, cometido otra vez.
  let canales: AssistantChannel[] | null = null;
  let motivo: string | null = null;
  try {
    canales = await withValidSession(() => listAssistantChannels(user.businessId!));
  } catch (e) {
    motivo = e instanceof BackendError ? `${e.status} ${e.message}` : String(e);
  }

  // El resumen diario va aparte, como el resto, y solo para quien configura el
  // negocio: la respuesta lleva los telefonos del equipo y el backend contesta
  // 403 sin GET_ASISTENTE_AJUSTES. A quien no puede no se le pide nada.
  const configuraElNegocio = can(await getAccess(), "GET_ASISTENTE_AJUSTES");
  const personales = configuraElNegocio && await getBusiness(user.businessId)
    .then((business) => business.modules?.includes("PERSONAL_ASSISTANTS")).catch(() => false);
  let resumen: DailySummarySettings | null = null;
  let motivoDelResumen: string | null = null;
  // Las fuentes tambien aparte: si no se pueden leer, la hora y los
  // destinatarios se siguen pudiendo configurar.
  let fuentes: DailySummarySources | null = null;
  let motivoDeFuentes: string | null = null;
  // Y el orden, por lo mismo: si no se puede leer, lo demas sigue.
  let orden: DailySummarySourceOrder | null = null;
  let motivoDelOrden: string | null = null;
  // Y como le fue al ultimo envio, tambien aparte: es informacion, no
  // configuracion, y sin ella todo lo demas se sigue pudiendo cambiar.
  let ultimo: DailySummaryLastExecution | null = null;
  let motivoDelUltimo: string | null = null;
  if (configuraElNegocio) {
    try {
      resumen = await withValidSession(() => getDailySummary(user.businessId!));
    } catch (e) {
      motivoDelResumen = e instanceof BackendError ? `${e.status} ${e.message}` : String(e);
    }
    try {
      fuentes = await withValidSession(() => getDailySummarySources(user.businessId!));
    } catch (e) {
      motivoDeFuentes = e instanceof BackendError ? `${e.status} ${e.message}` : String(e);
    }
    try {
      orden = await withValidSession(() => getDailySummarySourceOrder(user.businessId!));
    } catch (e) {
      motivoDelOrden = e instanceof BackendError ? `${e.status} ${e.message}` : String(e);
    }
    try {
      ultimo = await withValidSession(() => getDailySummaryLastExecution(user.businessId!));
    } catch (e) {
      motivoDelUltimo = e instanceof BackendError ? `${e.status} ${e.message}` : String(e);
    }
  }

  // Las plantillas de la cuenta de WhatsApp Business del negocio, para elegir
  // la del resumen. Salen de Meta en cada carga, y solo si el negocio tiene la
  // cuenta conectada: sin ella no hay de donde elegir, y se dice en la seccion.
  let plantillas: MessageTemplate[] | null = null;
  let motivoDePlantillas: string | null = null;
  if (resumen?.whatsappBusinessAccountId) {
    try {
      plantillas = await withValidSession(() => listTemplates(user.businessId!));
    } catch (e) {
      motivoDePlantillas = e instanceof BackendError ? `${e.status} ${e.message}` : String(e);
    }
  }

  // Las herramientas tambien van aparte, y por lo mismo que el estilo: si no
  // se pueden leer se dice ahi y ya, sin tumbar la pantalla que decide quien
  // tiene acceso.
  //
  // La lista viene ya recortada por el backend: solo las que mezzi le habilito
  // a este negocio. Lo que no le habilitaron no llega hasta aqui, asi que esta
  // pantalla no tiene que esconder nada -ni podria: la reja esta en el
  // servidor, y pulsar un interruptor de algo no habilitado responde 400-.
  let herramientas: AssistantTool[] | null = null;
  let motivoDeHerramientas: string | null = null;
  try {
    herramientas = await withValidSession(() => listAssistantTools(user.businessId!));
  } catch (e) {
    motivoDeHerramientas = e instanceof BackendError ? `${e.status} ${e.message}` : String(e);
  }

  // El estilo va aparte: que no se pueda leer no es motivo para esconder los
  // numeros autorizados, que es lo que de verdad decide quien tiene acceso.
  let estilo: string | null = null;
  try {
    estilo = (await withValidSession(() => getAssistantStyle(user.businessId!))).style;
  } catch {
    estilo = null;
  }

  return (
    <PageContainer content>
      <PageHeader
        title="Asistente por WhatsApp"
        description="Quien puede hablarle desde su celular, y como te contesta."
      />

      <div className="space-y-6">
        {personales && (
          <Link href="/ajustes/asistente/personales" prefetch={false} className="inline-flex rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium hover:bg-accent">
            Administrar asistentes personales
          </Link>
        )}
        <Alert variant="info">
          Un numero autorizado deja de hablar con el agente de atencion: le
          responde el asistente interno, con acceso al correo del negocio.
          Autoriza solo celulares de tu equipo.
        </Alert>

        {canales === null ? (
          <Alert variant="error">
            No se pudieron cargar los numeros autorizados: {motivo}
          </Alert>
        ) : (
          <NumerosDelAsistente businessId={user.businessId} iniciales={canales} />
        )}

        <div className="space-y-3 border-t border-border pt-6">
          <div>
            <h2 className="text-sm font-medium">Resumen diario</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              A que hora, a cuales de estos numeros, con que informacion y en
              que orden les ofrece el asistente el resumen del dia.
            </p>
          </div>
          {!configuraElNegocio ? (
            <p className="text-xs text-subtle">
              Solo quien configura el negocio elige el resumen diario.
            </p>
          ) : (
            <div className="space-y-6">
              {/*
                La regla de WhatsApp que mas sorprende, dicha una vez para toda
                la seccion: sin ella, un numero que no le escribe al asistente
                hace dias "no recibe el resumen" sin que nadie sepa por que. El
                error de cada envio lo cuenta el ultimo resumen, aqui debajo.
              */}
              <Alert variant="info">
                El resumen sale solo, por WhatsApp, a la hora que elijas. WhatsApp
                solo deja enviarselo a quien le haya escrito al asistente en las
                ultimas 24 horas; a los demas se les puede preguntar antes con una
                plantilla aprobada de tu cuenta.
              </Alert>

              {ultimo === null ? (
                <Alert variant="error">
                  No se pudo cargar el ultimo resumen: {motivoDelUltimo}
                </Alert>
              ) : (
                <UltimoResumenDiario ultima={ultimo.lastExecution} />
              )}

              {resumen === null ? (
                <Alert variant="error">
                  No se pudo cargar el resumen diario: {motivoDelResumen}
                </Alert>
              ) : (
                <>
                  <ResumenDiarioForm businessId={user.businessId} settings={resumen} />
                  {/*
                    Con un backend anterior a la plantilla del negocio la
                    respuesta no trae la cuenta ni la plantilla: entonces no hay
                    nada que elegir aqui todavia.
                  */}
                  {resumen.whatsappBusinessAccountId !== undefined && (
                    <div className="border-t border-border pt-6">
                      <PlantillaDelResumenForm
                        businessId={user.businessId}
                        settings={resumen}
                        plantillas={plantillas}
                        motivo={motivoDePlantillas}
                      />
                    </div>
                  )}
                </>
              )}

              <div className="border-t border-border pt-6">
                {fuentes === null ? (
                  <Alert variant="error">
                    No se pudo cargar la informacion del resumen: {motivoDeFuentes}
                  </Alert>
                ) : (
                  <FuentesDelResumenForm businessId={user.businessId} fuentes={fuentes} />
                )}
              </div>

              <div className="border-t border-border pt-6">
                {orden === null ? (
                  <Alert variant="error">
                    No se pudo cargar el orden del resumen: {motivoDelOrden}
                  </Alert>
                ) : (
                  <OrdenDelResumenForm businessId={user.businessId} orden={orden} />
                )}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-3 border-t border-border pt-6">
          <div>
            <h2 className="text-sm font-medium">Que puede hacer</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Las herramientas que tiene a mano. Lo que apagues aqui deja de
              estar disponible para el asistente, tambien cuando le escribes
              desde la pantalla del Asistente. No cambia nada del agente que
              atiende a tus clientes.
            </p>
            {/*
              Por que la lista puede no tener todo lo que existe. Sin esta
              linea, un negocio al que mezzi no le habilito "leer el correo" no
              tiene forma de saber si es que no existe, si se rompio algo o si
              es que no lo tiene contratado, y lo primero que hace es abrir un
              ticket. Es lo mismo que ya se hace con los modulos del producto.
            */}
            <p className="mt-0.5 text-xs text-subtle">
              Solo salen las que fuldu habilito para tu negocio. Si echas en
              falta alguna, escribenos y la revisamos.
            </p>
          </div>
          {herramientas === null ? (
            <Alert variant="error">
              No se pudieron cargar las herramientas: {motivoDeHerramientas}
            </Alert>
          ) : (
            <HerramientasDelAsistente
              businessId={user.businessId}
              iniciales={herramientas}
            />
          )}
        </div>

        <div className="space-y-3 border-t border-border pt-6">
          <div>
            <h2 className="text-sm font-medium">Como habla</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Por defecto contesta seco y sin nombre. Aqui le pones el tuyo.
            </p>
          </div>
          <EstiloDelAsistente businessId={user.businessId} inicial={estilo} />
        </div>
      </div>
    </PageContainer>
  );
}
