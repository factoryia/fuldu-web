import "server-only";

import { cache } from "react";

import {
  getInboxCounts,
  getNotifications,
  getSetup,
  listAgents,
  listChannels,
  listKnowledge,
  listTags,
  listTeam,
  listTemplates,
} from "@/lib/api";

/**
 * Lecturas del panel memorizadas dentro de UNA misma peticion RSC.
 *
 * Layout y pagina suelen pedir lo mismo (setup, canales, agentes…). Sin
 * `cache`, cada uno dispara su propio viaje al backend; con el, el segundo
 * reusa lo del primero. La memoria muere con la peticion: no cruza tenants.
 */

export const setupOf = cache(() => getSetup());

export const channelsOf = cache((businessId: string) => listChannels(businessId));

export const agentsOf = cache((businessId: string) => listAgents(businessId));

export const knowledgeOf = cache((businessId: string) => listKnowledge(businessId));

export const teamOf = cache((businessId: string) => listTeam(businessId));

export const tagsOf = cache(() => listTags());

export const notificationsOf = cache(() => getNotifications());

export const inboxCountsOf = cache((businessId: string) => getInboxCounts(businessId));

/** Plantillas viven en Meta: no van en el camino critico del layout. */
export const templatesOf = cache((businessId: string) => listTemplates(businessId));
