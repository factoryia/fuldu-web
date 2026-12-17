import { Bot, User } from "lucide-react";

import { Avatar } from "@/components/ui/avatar";
import type { AgentLoad } from "@/types";

/**
 * Quien esta contestando: la IA o el equipo.
 *
 * El porcentaje decide si los agentes sirven. El detalle por persona evita
 * leer un 90% de IA y no saber si el equipo dejo de entrar.
 */
export function WhoAnswers({
  aiReplies,
  humanReplies,
  aiShare,
  byAgent,
}: {
  aiReplies: number;
  humanReplies: number;
  aiShare: number;
  byAgent: AgentLoad[];
}) {
  const total = aiReplies + humanReplies;
  const humano = total === 0 ? 0 : 100 - aiShare;
  const topeAsesor = Math.max(1, ...byAgent.map((a) => a.messages));

  return (
    <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
      <h2 className="text-sm font-medium">Quien contesta</h2>
      <p className="mt-0.5 text-xs text-muted-foreground">
        Mensajes que vio el cliente en el periodo, no conversaciones tocadas. Sin notas internas ni
        envios de campanas.
      </p>

      {total === 0 ? (
        <p className="mt-10 text-center text-sm text-muted-foreground">
          Todavia no se ha enviado ninguna respuesta.
        </p>
      ) : (
        <>
          <div className="mt-5 flex h-2.5 overflow-hidden rounded-full bg-muted">
            <div className="bg-primary" style={{ width: `${aiShare}%` }} />
            <div className="bg-foreground/25" style={{ width: `${humano}%` }} />
          </div>

          <dl className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-lg bg-muted/50 px-3 py-2.5">
              <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Bot className="size-3.5" strokeWidth={1.7} aria-hidden />
                IA y automaticos
              </dt>
              <dd className="mt-1 text-lg font-semibold tabular-nums">
                {aiReplies}
                <span className="ml-1.5 text-xs font-normal text-muted-foreground">{aiShare}%</span>
              </dd>
            </div>
            <div className="rounded-lg bg-muted/50 px-3 py-2.5">
              <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <User className="size-3.5" strokeWidth={1.7} aria-hidden />
                Equipo
              </dt>
              <dd className="mt-1 text-lg font-semibold tabular-nums">
                {humanReplies}
                <span className="ml-1.5 text-xs font-normal text-muted-foreground">{humano}%</span>
              </dd>
            </div>
          </dl>

          {byAgent.length > 0 && (
            <ul className="mt-5 space-y-3 border-t border-border pt-4">
              {byAgent.map((a) => (
                <li key={a.id} className="flex items-center gap-2.5">
                  <Avatar name={a.name} size={24} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-sm">{a.name}</span>
                      <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                        {a.messages}
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-foreground/40"
                        style={{ width: `${(a.messages / topeAsesor) * 100}%` }}
                      />
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
