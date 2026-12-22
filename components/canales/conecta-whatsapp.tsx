import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { CHANNEL_LOGO } from "@/lib/cuentas";
import { CONECTAR_WHATSAPP } from "@/lib/estado-de-canales";
import { cn } from "@/lib/utils";

/**
 * Lo primero que necesita un negocio nuevo, con un solo boton.
 *
 * Sale en Inicio y en la bandeja vacia mientras no haya un numero de WhatsApp.
 * No se puede cerrar: sin numero no entra ningun mensaje, y se va solo al
 * conectarlo.
 */
export function ConectaWhatsapp({
  apilado = false,
  className,
}: {
  /** En columna siempre: para huecos estrechos, como el del hilo en la bandeja. */
  apilado?: boolean;
  className?: string;
}) {
  return (
    <section
      aria-label="Conecta tu WhatsApp"
      className={cn(
        "flex w-full flex-col items-center gap-4 rounded-3xl border border-[#25d366]/40 bg-[#25d366]/[0.08] px-6 py-6 text-center",
        !apilado && "sm:flex-row sm:text-left",
        className,
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- logo estático local */}
      <img src={CHANNEL_LOGO.whatsapp} alt="" className="size-12 shrink-0 object-contain" />
      <div className={cn("min-w-0", !apilado && "flex-1")}>
        <h2 className="text-lg font-semibold tracking-tight text-foreground">
          Conecta tu WhatsApp para empezar
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Así los mensajes de tus clientes llegan aquí y tu equipo o tu agente pueden responder.
        </p>
      </div>
      <Link
        href={CONECTAR_WHATSAPP}
        className="inline-flex h-11 shrink-0 items-center justify-center gap-2 px-5 text-sm font-semibold transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] rounded-full bg-foreground text-background"
      >
        Conectar WhatsApp
        <ArrowRight className="size-4" aria-hidden />
      </Link>
    </section>
  );
}
