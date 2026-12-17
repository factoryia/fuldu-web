import Link from "next/link";
import { ArrowRight, Bot, UserRound, Users, Wrench, type LucideIcon } from "lucide-react";

import { DashCard, DashCardHeader, DashLink, DashMuted } from "@/components/inicio/dash-ui";

/**
 * Cuanto escribio la IA frente al equipo, y las derivaciones pendientes.
 *
 * Antes el anillo decia "Resuelto automaticamente por IA", pero el numero era la
 * proporcion de MENSAJES de IA: que la IA mande un mensaje no prueba que haya
 * resuelto nada. "escaladas" eran los mensajes del equipo, "sin respuesta" una
 * formula sin contador detras y los "motivos de escalamiento" estaban escritos
 * a mano en el codigo. Aqui solo queda lo que el dato sostiene.
 */
export function AiPerformance({
  mensajes,
  derivadas,
  agenteListo,
}: {
  /** null = sin metricas (el servidor no respondio o falta el permiso de analitica). */
  mensajes: { total: number; ia: number; equipo: number; pctIa: number | null } | null;
  /** Derivadas por el agente sin atender, ahora. null = sin datos. */
  derivadas: number | null;
  agenteListo: boolean;
}) {
  return (
    <DashCard className="flex h-full flex-col overflow-hidden" padding="none">
      <DashCardHeader
        icon={Bot}
        title="IA y equipo"
        action={<DashLink href="/analitica">Ver analítica</DashLink>}
      />

      {!agenteListo ? (
        <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
            <Wrench className="size-5" strokeWidth={1.7} aria-hidden />
          </span>
          <p className="mt-3.5 text-sm font-semibold text-foreground">
            Agente todavía no configurado
          </p>
          <DashMuted className="mt-1 max-w-xs">
            Créalo para que conteste solo y veas aquí cuánto escribe frente al equipo.
          </DashMuted>
          <Link
            href="/agentes"
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-3.5 py-2 text-xs font-medium text-foreground shadow-[0_1px_2px_rgba(16,24,40,0.03)] transition-colors hover:bg-accent dark:shadow-none"
          >
            Crear agente
            <ArrowRight className="size-3.5" strokeWidth={1.8} aria-hidden />
          </Link>
        </div>
      ) : (
        <div className="flex flex-1 flex-col justify-between gap-5 p-5">
          {mensajes == null || mensajes.pctIa == null ? (
            <div className="rounded-xl border border-border/70 bg-muted/35 px-4 py-4">
              <DashMuted>
                {mensajes == null
                  ? "Sin datos de mensajes por ahora."
                  : "Todavia no se ha enviado ningun mensaje a clientes en el periodo."}
              </DashMuted>
            </div>
          ) : (
            <div className="flex items-center gap-4">
              <Anillo pct={mensajes.pctIa} />
              <div className="min-w-0">
                <p className="text-[13px] font-medium leading-snug text-foreground">
                  de los mensajes a clientes los escribio la IA
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  Incluye los automáticos, como el aviso de cierre. No dice cuántos casos resolvió.
                </p>
              </div>
            </div>
          )}

          {mensajes != null && (
            <ul className="grid grid-cols-2 gap-2.5">
              <Stat Icon={Bot} n={mensajes.ia} texto="mensajes de IA" accent />
              <Stat Icon={Users} n={mensajes.equipo} texto="mensajes del equipo" />
            </ul>
          )}

          <div className="rounded-xl border border-border/70 bg-muted/35 px-3.5 py-3">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-2 text-[13px] font-medium text-foreground">
                <UserRound className="size-3.5 shrink-0 text-muted-foreground" strokeWidth={1.8} aria-hidden />
                Derivadas a una persona sin atender
              </p>
              <span className="rounded-lg bg-card px-2 py-0.5 text-sm font-semibold tabular-nums text-foreground ring-1 ring-border/80">
                {derivadas ?? "—"}
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
              El motivo de cada derivación queda en la nota interna del chat; todavía no se resume aquí.
            </p>
          </div>
        </div>
      )}
    </DashCard>
  );
}

function Stat({
  Icon,
  n,
  texto,
  accent = false,
}: {
  Icon: LucideIcon;
  n: number;
  texto: string;
  accent?: boolean;
}) {
  return (
    <li className="rounded-xl border border-border/70 bg-muted/35 px-3.5 py-3">
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Icon
          className={accent ? "size-3.5 shrink-0 text-primary" : "size-3.5 shrink-0 text-muted-foreground"}
          strokeWidth={1.8}
          aria-hidden
        />
        <span className="truncate">{texto}</span>
      </div>
      <p className="mt-1.5 text-[22px] font-semibold leading-none tabular-nums tracking-[-0.03em] text-foreground">
        {n.toLocaleString("es-CO")}
      </p>
    </li>
  );
}

function Anillo({ pct }: { pct: number }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  const limpio = Math.max(0, Math.min(100, pct));
  const dash = (limpio / 100) * c;

  return (
    <div className="relative size-[84px] shrink-0">
      <svg viewBox="0 0 84 84" className="size-full -rotate-90" aria-hidden>
        <circle
          cx="42"
          cy="42"
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth="6.5"
          className="text-muted"
        />
        <circle
          cx="42"
          cy="42"
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth="6.5"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${c}`}
          className="text-primary transition-[stroke-dasharray] duration-500"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[19px] font-semibold tabular-nums tracking-[-0.03em] text-foreground">
          {limpio}%
        </span>
      </div>
    </div>
  );
}
