"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { ListFilter } from "lucide-react";

import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { canalLogo, INBOX_CANALES, INBOX_FILTROS, type InboxCanal } from "@/lib/cuentas";
import { inboxListHref } from "@/lib/inbox-nav";

/** Ver los chats de un solo canal, desde la cabecera de la lista como en la app. */
export function FiltroDeCanal({ correoConectado }: { correoConectado: boolean }) {
  const router = useRouter();
  const params = useSearchParams();
  const canal = INBOX_CANALES.find((c) => c.value === params.get("canal"))?.value;

  const ir = (value?: InboxCanal) =>
    router.push(
      inboxListHref({
        estado: params.get("estado") ?? undefined,
        filtro: params.get("filtro") ?? undefined,
        q: params.get("q") ?? undefined,
        canal: value,
      }),
    );

  const opciones = correoConectado
    ? [...INBOX_FILTROS, { value: "gmail" as InboxCanal, label: "Correo" }]
    : INBOX_FILTROS;

  return (
    <DropdownMenu
      align="end"
      aria-label={canal ? "Filtrar por canal (hay uno elegido)" : "Filtrar por canal"}
      triggerClassName="inline-flex size-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-foreground"
      trigger={
        canal ? (
          // eslint-disable-next-line @next/next/no-img-element -- logo estático local
          <img src={canalLogo(canal)} alt="" className="size-[18px] object-contain" />
        ) : (
          <ListFilter className="size-4" strokeWidth={1.4} aria-hidden />
        )
      }
      items={[
        { label: "Todos los canales", onClick: () => ir() },
        ...opciones.map((o) => ({ label: o.label, logo: canalLogo(o.value), onClick: () => ir(o.value) })),
      ]}
    />
  );
}
