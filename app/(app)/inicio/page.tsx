import { cookies } from "next/headers";
import { Inbox } from "lucide-react";

import { getInboxNow, getModeloDeIa, listChannels, listConversationsPage, listIntegrations, listLearnings } from "@/lib/api";
import { fichaDeIntegracion, fichaDelCanal, type ComplementoId } from "@/lib/complementos";
import { getAccess } from "@/lib/access";
import { relativeTime } from "@/lib/format";
import { agentesDeLaBandeja } from "@/lib/inbox-agente";
import { impedimento, porResponder } from "@/lib/por-responder";
import { faltaWhatsapp } from "@/lib/estado-de-canales";
import { can } from "@/lib/permissions";
import { agentsOf, channelsOf } from "@/lib/server-data";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { PageContainer } from "@/components/layout/page-container";
import { EmptyState } from "@/components/ui/empty-state";
import { AsistenteWorkspace } from "@/components/asistente/asistente-workspace";
import { Portada } from "@/components/inicio/portada";
import { saludoSegunHora } from "@/components/inicio/dashboard-data";
import { COOKIE_DEL_SALUDO } from "@/lib/saludo";

export const metadata = { title: "Inicio" };

const CANAL: Record<string, { nombre: string; href: string }> = {
  META: { nombre: "WhatsApp", href: "/ajustes/cuentas/whatsapp" },
  YCLOUD: { nombre: "WhatsApp", href: "/ajustes/cuentas/whatsapp" },
  INSTAGRAM: { nombre: "Instagram", href: "/ajustes/cuentas/instagram" },
  FACEBOOK: { nombre: "Messenger", href: "/ajustes/cuentas/facebook" },
};

/**
 * La portada de la app: saludo, caja de pregunta, atajos y quien espera. Los
 * numeros del negocio viven en Analitica, no aqui.
 */
export default async function InicioPage() {
  const user = await getUser();

  if (!user?.businessId) {
    return (
      <PageContainer>
        <EmptyState
          icon={Inbox}
          title="Sin negocio asignado"
          description="Tu usuario no pertenece a ningún negocio."
        />
      </PageContainer>
    );
  }

  const businessId = user.businessId;
  const access = await getAccess();
  const [page, ahora, agentes, canalesLeidos, aprendizajes] = await Promise.all([
    withValidSession(() => listConversationsPage(businessId, { limit: 50, counts: false })),
    getInboxNow(businessId).catch(() => null),
    agentsOf(businessId).catch(() => []),
    channelsOf(businessId).catch(() => null),
    // Opcional: sin el permiso, o si falla, la portada sale igual.
    can(access, "GET_APRENDIZAJES") ? listLearnings(businessId, "PENDING").catch(() => []) : [],
  ]);

  const canales = canalesLeidos ?? [];

  // Los chats que le tocan a una persona, el que mas espera primero.
  const pendientes = porResponder(page.items, agentesDeLaBandeja(agentes, canales));
  const porAprobar = {
    businessId,
    puedeResponder: can(access, "POST_CHATS"),
    totalChats: pendientes.length,
    chats: pendientes.slice(0, 5).map((c) => ({
      id: c.id,
      nombre: c.displayName,
      mensaje: c.lastMessagePreview ?? "Archivo adjunto",
      hace: relativeTime(c.lastMessageAt),
      impedimento: impedimento(c),
    })),
    puedeAprender: can(access, "PUT_APRENDIZAJES"),
    totalAprendizajes: aprendizajes.length,
    aprendizajes: aprendizajes.slice(0, 3).map((a) => ({
      id: a.id,
      texto: a.text,
      conversationId: a.conversationId,
    })),
  };

  const estadoDeChats = !ahora
    ? "Abre tu bandeja."
    : ahora.waitingReply === 0
      ? "Nadie está esperando respuesta."
      : `${ahora.waitingReply === 1 ? "1 chat espera" : `${ahora.waitingReply} chats esperan`} respuesta${
          ahora.repliedToday > 0 ? ` · hoy van ${ahora.repliedToday} respondidos` : ""
        }`;

  // Un canal con el permiso vencido deja de recibir: es lo unico que se avisa aqui.
  const vencido = can(access, "GET_CANALES")
    ? canales.find((c) => c.tokenVencido && CANAL[c.provider])
    : undefined;

  const apodo = (await cookies()).get(COOKIE_DEL_SALUDO)?.value?.trim();
  const saludo = saludoSegunHora();
  const nombre = user.name?.split(" ")[0] ?? "";

  const portada = {
    saludo: apodo ? `${saludo}, ${apodo}` : nombre && !nombre.includes("@") ? `${saludo}, ${nombre}` : saludo,
    recado: ahora?.waitingReply === 0 ? "Todo al día. ¿Qué hacemos ahora?" : "¿En qué te ayudo?",
    puedePreguntar: can(access, "POST_ASISTENTE"),
    estadoDeChats,
    canalVencido: vencido ? CANAL[vencido.provider] : undefined,
    pedirWhatsapp: can(access, "POST_CANALES") && faltaWhatsapp(canalesLeidos),
    porAprobar,
    agentes: agentes.slice(0, 3).map((a) => ({
      id: a.id,
      nombre: a.name,
      detalle: !a.enabled ? "Apagado" : a.autoReply ? "Responde solo" : "No responde solo",
    })),
    verAgentes: can(access, "GET_AGENTES"),
  };

  if (!portada.puedePreguntar) {
    return (
      <PageContainer>
        <Portada {...portada} />
      </PageContainer>
    );
  }

  // Lo que Duu puede usar, y que modelo contesta (informativo: si falla, el de fuldu).
  const [integraciones, todos, modelo] = await Promise.all([
    listIntegrations(businessId).catch(() => []),
    listChannels(businessId).catch(() => []),
    getModeloDeIa(businessId).catch(() => null),
  ]);
  const instalados = [
    ...todos.filter((c) => c.provider === "EMAIL").map((c) => fichaDelCanal(c.emailProvider)),
    ...integraciones.map((i) => fichaDeIntegracion(i.type)),
  ].filter((id): id is ComplementoId => id !== null);

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <AsistenteWorkspace
        portada={portada}
        businessId={businessId}
        instalados={instalados}
        modelo={modelo?.activo ? modelo : null}
      />
    </div>
  );
}
