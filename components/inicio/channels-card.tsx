import Image from "next/image";
import Link from "next/link";
import { AlertTriangle, ArrowRight, Plug, Radio } from "lucide-react";

import { DashCard, DashCardHeader, DashLink, DashMuted } from "@/components/inicio/dash-ui";
import { cn } from "@/lib/utils";

/** Logos de canal que ya usa el producto en cuentas y marketing. */
const LOGO: Record<string, string> = {
  WhatsApp: "/logos/channels/whatsapp.svg",
  Instagram: "/logos/channels/instagram.svg",
  Messenger: "/logos/channels/messenger.svg",
  Facebook: "/logos/channels/facebook.svg",
  Correo: "/logos/channels/gmail.svg",
};

export function ChannelsCard({
  filas,
  alerta,
}: {
  filas: {
    nombre: string;
    /** Conversaciones abiertas de ese tipo de canal, contadas en el servidor. null = sin datos. */
    conversaciones: number | null;
    ok: boolean;
    href: string;
  }[];
  alerta?: string | null;
}) {
  return (
    <DashCard className="flex h-full flex-col overflow-hidden" padding="none">
      <DashCardHeader
        icon={Radio}
        title="Canales"
        subtitle="Chats abiertos"
        action={<DashLink href="/ajustes/cuentas">Gestionar</DashLink>}
      />

      <div className="flex flex-1 flex-col p-5">
        {alerta && (
          <p className="mb-3 flex items-start gap-2 rounded-xl border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-800 dark:text-amber-200">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" strokeWidth={1.8} aria-hidden />
            {alerta}
          </p>
        )}

        {filas.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center py-6 text-center">
            <span className="flex size-11 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
              <Plug className="size-5" strokeWidth={1.7} aria-hidden />
            </span>
            <p className="mt-3.5 text-sm font-semibold text-foreground">
              Ningún canal conectado
            </p>
            <DashMuted className="mt-1 max-w-xs">
              Conecta WhatsApp o Instagram para empezar a recibir conversaciones.
            </DashMuted>
            <Link
              href="/ajustes/cuentas/whatsapp"
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-3.5 py-2 text-xs font-medium text-foreground shadow-[0_1px_2px_rgba(16,24,40,0.03)] transition-colors hover:bg-accent dark:shadow-none"
            >
              Conectar WhatsApp
              <ArrowRight className="size-3.5" strokeWidth={1.8} aria-hidden />
            </Link>
          </div>
        ) : (
          <ul className="space-y-2">
            {filas.map((f) => {
              const logo = LOGO[f.nombre];
              return (
                <li key={f.nombre}>
                  <Link
                    href={f.href}
                    className="group flex items-center gap-3 rounded-xl border border-border/70 bg-muted/35 px-3.5 py-3 transition-all duration-150 hover:border-foreground/15 hover:bg-accent/60"
                  >
                    {logo ? (
                      <Image
                        src={logo}
                        alt=""
                        width={22}
                        height={22}
                        className="size-[22px] shrink-0"
                      />
                    ) : (
                      <Radio className="size-[22px] shrink-0 text-muted-foreground" strokeWidth={1.6} aria-hidden />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-semibold text-foreground">
                        {f.nombre}
                      </p>
                      <p
                        className={cn(
                          "mt-0.5 flex items-center gap-1.5 text-xs font-medium",
                          f.ok
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-amber-600 dark:text-amber-400",
                        )}
                      >
                        <span
                          className={cn(
                            "size-1.5 rounded-full",
                            f.ok ? "bg-emerald-500" : "bg-amber-500",
                          )}
                          aria-hidden
                        />
                        {f.ok ? "Conectado" : "Requiere reconexión"}
                      </p>
                    </div>
                    <span
                      className="shrink-0 rounded-lg bg-card px-2.5 py-1 text-xs font-semibold tabular-nums text-foreground ring-1 ring-border/80"
                      title="Chats abiertos de este canal"
                    >
                      {f.conversaciones ?? "—"}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </DashCard>
  );
}
