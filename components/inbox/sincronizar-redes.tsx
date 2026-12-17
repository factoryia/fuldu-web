"use client";

import { useTransition } from "react";
import { RefreshCw } from "lucide-react";

import { sincronizarConversacionesAction } from "@/lib/actions/inbox";
import { toast } from "@/lib/toast";

/**
 * Trae de Meta las conversaciones recientes de Instagram y Messenger.
 *
 * Existe para el dia que algo se pierde: el servidor estuvo caido, la
 * suscripcion se cayo un rato, o la pagina ya tenia conversaciones antes de
 * conectarse. Meta no reenvia lo viejo, asi que sin este boton esos mensajes
 * no aparecen nunca.
 *
 * No contesta nada y repetirlo no duplica, asi que pulsarlo "por si acaso" es
 * seguro. El icono y el titulo bastan: es una salida de emergencia, no algo
 * que se use todos los dias.
 */
export function SincronizarRedes({ businessId }: { businessId: string }) {
  const [pending, startTransition] = useTransition();

  function sincronizar() {
    startTransition(async () => {
      const r = await sincronizarConversacionesAction(businessId);
      if (r.error) {
        toast.error(r.error);
        return;
      }
      const d = r.resultado;
      if (!d) return;

      if (d.errores.length > 0) {
        toast.info(
          `${d.mensajes} mensajes nuevos · ${d.errores.join(" · ")}`,
        );
        return;
      }
      if (d.mensajes === 0) {
        toast.success(
          d.hilos === 0
            ? "Todo estaba al dia: no faltaba ningun mensaje."
            : d.hilos === 1
              ? "1 conversacion volvio a la bandeja."
              : `${d.hilos} conversaciones volvieron a la bandeja.`,
        );
        return;
      }
      toast.success(
        `${d.mensajes} ${d.mensajes === 1 ? "mensaje que faltaba" : "mensajes que faltaban"} en ${d.hilos} ${d.hilos === 1 ? "conversacion" : "conversaciones"}.`,
      );
    });
  }

  return (
    <button
      type="button"
      onClick={sincronizar}
      disabled={pending}
      title="Traer de Meta las conversaciones de Instagram y Messenger por si se perdio algun mensaje"
      aria-label="Sincronizar conversaciones de Instagram y Messenger"
      className="flex size-9 items-center justify-center rounded-lg border border-border text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-60"
    >
      <RefreshCw className={`size-4 ${pending ? "animate-spin" : ""}`} aria-hidden />
    </button>
  );
}
