import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Inbox } from "lucide-react";

import { currentConversationAccess } from "@/lib/api";
import { getSupportSession, getUser } from "@/lib/session";
import { getAccess, requirePage } from "@/lib/access";
import { can } from "@/lib/permissions";
import { ChatsBajoPermiso } from "@/components/inbox/chats-bajo-permiso";
import type { ConversationAccess } from "@/types";
import { InboxCatalogProvider } from "@/components/inbox/inbox-catalog";
import {
  InboxCatalogGate,
  InboxListPane,
  InboxListSkeleton,
} from "@/components/inbox/inbox-list-pane";
import { InboxRealtime } from "@/components/inbox/inbox-realtime";
import { InboxShell } from "@/components/inbox/inbox-shell";
import { EmptyState } from "@/components/ui/empty-state";

/**
 * Bandeja en dos paneles: la lista siempre presente y el hilo a la derecha.
 *
 * La lista vive en el layout y no en la pagina para que al cambiar de
 * conversacion solo se vuelva a renderizar el hilo: no parpadea ni pierde el
 * scroll.
 *
 * Debajo de `md` no caben las dos columnas a la vez, asi que `InboxShell`
 * decide cual se ve: la lista, o el hilo si hay una conversacion abierta.
 *
 * <h3>Por que la carga va en Suspense</h3>
 *
 * Antes este layout hacia `await` de la bandeja entera antes de devolver
 * nada. Next no cambia de ruta hasta que el layout termina: desde
 * Publicaciones/Inicio el clic en Bandeja pedia el RSC (rapido) pero la
 * pantalla no se movia 15 s. Con Suspense el cascaron sale al instante y la
 * lista se rellena cuando llega.
 */
export default async function InboxLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser();
  if (!user) redirect("/login");

  const businessId = user.businessId;
  if (!businessId) {
    return (
      <div className="px-4 py-6 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-md">
          <EmptyState
            icon={Inbox}
            title="Sin bandeja asignada"
            description="Tu usuario no pertenece a ningun negocio. La bandeja es para los asesores de cada empresa."
          />
        </div>
      </div>
    );
  }

  // Un conductor entra por aqui, como cualquier asesor: lo suyo es su agenda.
  const acceso = await getAccess();
  if (!can(acceso, "GET_CHATS") && can(acceso, "GET_MIS_SERVICIOS")) redirect("/flota/mis-servicios");

  // Leer la bandeja tambien es un permiso (GET_CHATS, permisos v2): sin el, a /sin-acceso.
  await requirePage("GET_CHATS");

  /*
    Una sesion de soporte tiene negocio, asi que llegaria hasta aqui y se
    estrellaria contra el 403 del backend mientras el dueno no autorice.
  */
  const soporte = await getSupportSession();
  if (soporte) {
    let permiso: ConversationAccess | null = null;
    try {
      permiso = await currentConversationAccess();
    } catch {
      /* sin respuesta se supone lo mas prudente: no hay permiso */
    }

    if (!permiso?.active) {
      return (
        <ChatsBajoPermiso
          negocio={soporte.businessName ?? "este negocio"}
          permiso={permiso}
        />
      );
    }
  }

  return (
    <>
      <InboxRealtime />

      <InboxShell
        list={
          <Suspense fallback={<InboxListSkeleton />}>
            <InboxListPane businessId={businessId} userId={user.userId} />
          </Suspense>
        }
        thread={
          <Suspense
            fallback={
              <InboxCatalogProvider tags={[]} templates={[]} documents={[]} channels={[]}>
                {children}
              </InboxCatalogProvider>
            }
          >
            <InboxCatalogGate businessId={businessId}>{children}</InboxCatalogGate>
          </Suspense>
        }
      />
    </>
  );
}
