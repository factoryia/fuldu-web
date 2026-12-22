import { Suspense } from "react";
import Link from "next/link";
import { ChevronRight, Settings } from "lucide-react";

import { CHANNEL_LOGO } from "@/lib/cuentas";
import { FiltroDeCanal } from "@/components/inbox/filtro-de-canal";
import { MenuDeBandeja } from "@/components/inbox/menu-de-bandeja";
import { PuntoEnVivo } from "@/components/inbox/punto-en-vivo";

import { inboxPageOf } from "@/lib/inbox-data";
import { agentesDeLaBandeja } from "@/lib/inbox-agente";
import { faltaWhatsapp } from "@/lib/estado-de-canales";
import { listInboxFilterTags } from "@/lib/api";
import {
  agentsOf,
  channelsOf,
  knowledgeOf,
  tagsOf,
  teamOf,
} from "@/lib/server-data";
import { getAccess } from "@/lib/access";
import { can } from "@/lib/permissions";
import { withValidSession } from "@/lib/session-guard";
import { InboxCatalogProvider } from "@/components/inbox/inbox-catalog";
import { InboxPanel } from "@/components/inbox/inbox-panel";
import { InboxSearch } from "@/components/inbox/inbox-search";
import { InboxComposeButton } from "@/components/inbox/compose-email";
import { InboxSoundToggle } from "@/components/inbox/inbox-sound-toggle";
import { SincronizarRedes } from "@/components/inbox/sincronizar-redes";
import { Skeleton } from "@/components/ui/skeleton";
import type { AiAgent, Tag, TeamMember } from "@/types";

/**
 * Esqueleto de la lista: se pinta en cuanto entras a /inbox, mientras el
 * servidor trae la pagina de conversaciones. Sin esto el layout entero
 * esperaba y la pantalla ANTERIOR se quedaba quieta (parecia que el clic
 * no hacia nada).
 */
export function InboxListSkeleton() {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center justify-between gap-3 px-5 pb-4 pt-5">
        <Skeleton className="h-7 w-32" />
        <Skeleton className="size-8 rounded-lg" />
      </div>
      <div className="px-5 pb-3">
        <Skeleton className="h-11 w-full rounded-xl" />
      </div>
      <div className="flex flex-col gap-1 px-3">
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="flex items-center gap-3 rounded-xl px-2 py-3">
            <Skeleton className="size-10 shrink-0 rounded-full" />
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-3.5 w-40 max-w-full" />
              <Skeleton className="h-3 w-56 max-w-full" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Lista de la bandeja: vive en su propio Suspense para no bloquear la
 * navegacion desde otra pantalla.
 *
 * La pagina pide solo 10 hilos y sin las tres agregaciones (counts=false):
 * antes limit 50 + conteos dejaban el esqueleto 15 s aunque el badge dijera
 * "10". Equipo / agentes / canales van en paralelo y suelen venir de cache
 * del shell; no son el cuello de botella.
 */
export async function InboxListPane({
  businessId,
  userId,
}: {
  businessId: string;
  userId: string;
}) {
  const [page, team, agents, canalesLeidos, filtros, access] = await Promise.all([
    // Las abiertas: es lo que se ve al entrar. Archivados, un numero o una
    // etiqueta los pide el panel al servidor con su propio filtro.
    withValidSession(() => inboxPageOf(businessId, "abiertas")),
    teamOf(businessId).catch((): TeamMember[] => []),
    agentsOf(businessId).catch((): AiAgent[] => []),
    channelsOf(businessId).catch(() => null),
    listInboxFilterTags().catch((): Tag[] => []),
    getAccess(),
  ]);

  const canales = canalesLeidos ?? [];
  const teamNames = Object.fromEntries(team.map((m) => [m.id, m.name]));
  // Quien contesta depende del canal de cada chat, no del negocio: lo decide
  // agenteContestaEnElChat con estos dos datos que ya estan aqui.
  const agentes = agentesDeLaBandeja(agents, canales);
  const correoConectado = canales.some((c) => c.provider === "EMAIL");
  const numeros = canales
    .filter((c) => c.provider === "YCLOUD" || c.provider === "META")
    .map((c) => ({ id: c.id, label: c.senderRef ?? c.accountRef ?? "" }))
    .filter((n) => n.label !== "");

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex items-center justify-between gap-2 px-4 pb-2.5 pt-[18px]">
        <div className="flex items-center gap-2">
          <h1 className="text-[22px] font-semibold tracking-[-0.01em]">Mensajes</h1>
          <PuntoEnVivo />
        </div>
        <div className="flex items-center gap-0.5">
          <Suspense fallback={null}>
            <FiltroDeCanal correoConectado={correoConectado} />
          </Suspense>
          <MenuDeBandeja>
            <InboxComposeButton
              buzones={canales
                .filter((c) => c.provider === "EMAIL" && c.accountRef)
                .map((c) => ({ id: c.id, email: c.accountRef! }))}
            />
            <InboxSoundToggle />
            {canales.some((c) => c.provider === "INSTAGRAM" || c.provider === "FACEBOOK") && (
              <SincronizarRedes businessId={businessId} />
            )}
          </MenuDeBandeja>
        </div>
      </header>

      <Suspense fallback={<div className="h-11 px-5" />}>
        <div className="px-3 pb-2.5">
          <InboxSearch />
        </div>
      </Suspense>

      <InboxPanel
        conversations={page.items}
        hasMore={page.hasMore}
        counts={page.counts}
        businessId={businessId}
        currentUserId={userId}
        canDelete={can(access, "DELETE_CHATS")}
        teamNames={teamNames}
        agentes={agentes}
        correoConectado={correoConectado}
        numeros={numeros}
        pedirWhatsapp={can(access, "POST_CANALES") && faltaWhatsapp(canalesLeidos)}
        etiquetas={filtros}
        puedeVerPruebas={can(access, "PUT_AGENTES")}
      />

      {/* Al pie, la puerta a los canales y las plantillas, como en la app. */}
      <footer className="flex shrink-0 flex-col gap-0.5 border-t border-border p-1.5">
        {can(access, "GET_CANALES") && (
          <Link href="/ajustes/cuentas" className={PIE}>
            <Settings className="size-4" strokeWidth={1.4} aria-hidden />
            <span className="flex-1 truncate">Ajustes de la bandeja</span>
            {[...new Set(canales.map((c) => LOGO_DE[c.provider]).filter(Boolean))].map((logo) => (
              // eslint-disable-next-line @next/next/no-img-element -- logo estático local
              <img key={logo} src={logo} alt="" className="size-[15px] object-contain" />
            ))}
            <ChevronRight className="size-3.5 text-subtle" aria-hidden />
          </Link>
        )}
      </footer>
    </div>
  );
}

const PIE =
  "flex h-9 items-center gap-2 rounded-[9px] px-2.5 text-xs font-semibold text-foreground transition-colors hover:bg-foreground/5";

const LOGO_DE: Record<string, string> = {
  YCLOUD: CHANNEL_LOGO.whatsapp,
  META: CHANNEL_LOGO.whatsapp,
  INSTAGRAM: CHANNEL_LOGO.instagram,
  FACEBOOK: CHANNEL_LOGO.facebook,
  TELEGRAM: CHANNEL_LOGO.telegram,
  EMAIL: CHANNEL_LOGO.gmail,
};

/**
 * Catalogo del hilo (etiquetas, documentos, canales). En Suspense aparte:
 * el hilo puede pintar con catalogo vacio un instante y rellenarse.
 */
export async function InboxCatalogGate({
  businessId,
  children,
}: {
  businessId: string;
  children: React.ReactNode;
}) {
  const [tags, documentos, canales] = await Promise.all([
    tagsOf().catch((): Tag[] => []),
    knowledgeOf(businessId).catch(() => []),
    channelsOf(businessId).catch(() => []),
  ]);

  return (
    <InboxCatalogProvider
      tags={tags}
      templates={[]}
      documents={documentos}
      channels={canales}
    >
      {children}
    </InboxCatalogProvider>
  );
}
