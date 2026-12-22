import Image from "next/image";
import { Suspense } from "react";

import { ConectaWhatsapp } from "@/components/canales/conecta-whatsapp";
import { getAccess } from "@/lib/access";
import { faltaWhatsapp } from "@/lib/estado-de-canales";
import { inboxPageOf } from "@/lib/inbox-data";
import { can } from "@/lib/permissions";
import { channelsOf } from "@/lib/server-data";
import { getUser } from "@/lib/session";

export const metadata = { title: "Mensajes" };

/**
 * Hueco del hilo mientras no hay conversacion abierta.
 *
 * La mascota marca el centro: un icono gris hacia que la bandeja se sintiera
 * vacia y fria. El texto es el del panel (elegir un chat), no el de un
 * chatbot de cliente: aqui quien mira es quien atiende.
 */
export default function InboxPage() {
  // En Suspense: preguntar por los canales no puede frenar la entrada a la bandeja.
  return (
    <Suspense fallback={<EligeUnChat />}>
      <HiloVacio />
    </Suspense>
  );
}

/** Sin WhatsApp y sin chats no hay nada que elegir: se ofrece conectarlo. */
async function HiloVacio() {
  const businessId = (await getUser())?.businessId;
  if (!businessId) return <EligeUnChat />;

  const [access, canales] = await Promise.all([
    getAccess(),
    channelsOf(businessId).catch(() => null),
  ]);
  if (!can(access, "POST_CANALES") || !faltaWhatsapp(canales)) return <EligeUnChat />;

  const abiertas = await inboxPageOf(businessId, "abiertas").catch(() => null);
  if (!abiertas || abiertas.items.length > 0) return <EligeUnChat />;

  return (
    <div className="flex flex-1 items-center justify-center px-6">
      <ConectaWhatsapp apilado className="max-w-md" />
    </div>
  );
}

function EligeUnChat() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
      <Image
        src="/marca/duu.png"
        alt=""
        width={200}
        height={200}
        priority
        className="mb-5 size-28 object-contain"
      />
      <h1 className="max-w-sm text-lg font-semibold tracking-tight text-foreground sm:text-xl">
        Elige una conversación
      </h1>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
        Escoge un chat de la lista para empezar a atender.
      </p>
    </div>
  );
}
