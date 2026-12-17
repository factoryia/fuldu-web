import Link from "next/link";
import { ChevronRight, Plug } from "lucide-react";

import { getAccess } from "@/lib/access";
import { can } from "@/lib/permissions";
import { ACCOUNT_CHANNELS, CHANNEL_LOGO } from "@/lib/cuentas";
import { getUser } from "@/lib/session";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { cn } from "@/lib/utils";

export const metadata = { title: "Cuentas conectadas" };

/**
 * Hub de canales a conectar.
 *
 * Antes el sidebar listaba WhatsApp, Instagram, Facebook y Telegram otra vez,
 * debajo del filtro de la bandeja, y se leia como un menu duplicado. Aqui
 * viven juntos; el sidebar solo apunta a esta pantalla.
 */
export default async function CuentasPage() {
  const user = await getUser();

  if (!user?.businessId) {
    return (
      <PageContainer>
        <div className="mx-auto max-w-md">
          <EmptyState
            icon={Plug}
            title="Sin negocio asignado"
            description="Las cuentas pertenecen a cada empresa."
          />
        </div>
      </PageContainer>
    );
  }

  if (!can(await getAccess(), "GET_CANALES")) {
    return (
      <PageContainer>
        <div className="mx-auto max-w-md">
          <EmptyState
            icon={Plug}
            title="Sin permiso para administrar cuentas"
            description="Un asesor atiende conversaciones; no conecta canales."
          />
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer content>
      <PageHeader
        title="Cuentas conectadas"
        description="Conecta WhatsApp, Instagram o Facebook para que los mensajes lleguen a la bandeja."
      />

      <ul className="divide-y divide-border rounded-xl border border-border bg-card">
        {ACCOUNT_CHANNELS.map((c) => {
          const pronto = "soon" in c && c.soon;
          const fila = (
            <span className="flex items-center gap-3 px-4 py-3.5">
              <img
                src={CHANNEL_LOGO[c.slug]}
                alt=""
                width={22}
                height={22}
                className="size-[22px] shrink-0 object-contain"
              />
              <span className="min-w-0 flex-1 truncate text-sm font-medium">{c.label}</span>
              {pronto ? (
                <span className="shrink-0 rounded border border-border px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.04em] text-subtle">
                  Pronto
                </span>
              ) : (
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              )}
            </span>
          );

          return (
            <li key={c.slug}>
              {pronto ? (
                <span className="block text-subtle">{fila}</span>
              ) : (
                <Link
                  href={c.href}
                  className={cn(
                    "block transition-colors hover:bg-accent/50",
                    "focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--ring)]",
                  )}
                >
                  {fila}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </PageContainer>
  );
}
