"use client";

import { useTransition } from "react";
import Link from "next/link";
import { Check, CheckCheck } from "lucide-react";

import { marcarLeidoAction, marcarTodosLeidosAction } from "@/lib/actions/notificaciones";
import { AVISO_ORIGEN, AVISO_TONO } from "@/lib/notificaciones";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { RelativeTime } from "@/components/relative-time";
import type { AppNotification } from "@/types";

const PUNTO: Record<string, string> = {
  neutral: "bg-muted-foreground",
  success: "bg-[var(--success)]",
  warning: "bg-[var(--warning)]",
  danger: "bg-destructive",
};

/**
 * Los avisos de quien tiene la sesion abierta.
 *
 * Es cliente por una sola razon: marcar como leido tiene que sentirse
 * inmediato, y para eso hace falta el estado de la transicion. Todo lo demas
 * -el texto, la fecha, a donde lleva- viene ya resuelto del servidor.
 *
 * <b>Un aviso leido no se esconde.</b> Se apaga: pierde el punto y el fondo, y
 * se queda donde estaba. Esconderlo convertiria "ya lo vi" en "ya no puedo
 * volver a mirarlo", que es justo lo que la gente quiere hacer cuando le
 * agendan algo y no se acuerda del dia.
 */
export function ListaAvisos({ avisos }: { avisos: AppNotification[] }) {
  const [pendiente, empezar] = useTransition();
  const haySinLeer = avisos.some((a) => !a.read);

  function marcarTodos() {
    empezar(async () => {
      const resultado = await marcarTodosLeidosAction();
      if (resultado.error) toast(resultado.error, "error");
    });
  }

  function marcarUno(id: string) {
    empezar(async () => {
      const resultado = await marcarLeidoAction(id);
      if (resultado.error) toast(resultado.error, "error");
    });
  }

  return (
    <div className={cn("space-y-3", pendiente && "opacity-70")}>
      {haySinLeer && (
        <div className="flex justify-end">
          <Button variant="outline" size="sm" onClick={marcarTodos} disabled={pendiente}>
            <CheckCheck aria-hidden />
            Marcar todo como leido
          </Button>
        </div>
      )}

      <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
        {avisos.map((a) => (
          <li
            key={a.id}
            className={cn("flex gap-3 p-4 sm:px-5", !a.read && "bg-accent/40")}
          >
            <span
              aria-hidden
              className={cn(
                "mt-1.5 size-2 shrink-0 rounded-full",
                a.read ? "bg-transparent" : PUNTO[AVISO_TONO[a.type] ?? "neutral"],
              )}
            />

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <p className={cn("text-sm", !a.read && "font-medium")}>{a.title}</p>
                <RelativeTime
                  iso={a.createdAt}
                  className="shrink-0 text-xs text-muted-foreground"
                />
              </div>

              <p className="mt-1 text-sm text-muted-foreground">{a.body}</p>

              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
                <span className="text-[11px] uppercase tracking-[0.06em] text-subtle">
                  {AVISO_ORIGEN[a.type] ?? "Aviso"}
                </span>

                {a.link && (
                  <Link
                    href={a.link}
                    onClick={() => !a.read && marcarUno(a.id)}
                    className="text-xs font-medium text-foreground hover:underline"
                  >
                    Ver
                  </Link>
                )}

                {!a.read && (
                  <button
                    type="button"
                    onClick={() => marcarUno(a.id)}
                    disabled={pendiente}
                    className="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <Check className="size-3" aria-hidden />
                    Marcar como leido
                  </button>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
