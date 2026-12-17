import {
  Eye,
  FileText,
  Sparkles,
  Target,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";

import { DashCard, DashCardHeader, DashLink, DashMuted } from "@/components/inicio/dash-ui";

/**
 * Chats con seguimiento apuntado o con una etiqueta de venta, contados en el
 * servidor sobre todo el negocio.
 *
 * Antes decia "oportunidades esta semana" y "clientes con intencion de compra":
 * no habia ninguna semana en el calculo (eran los 50 chats mas recientes) y una
 * etiqueta con "venta" en el nombre no prueba intencion de compra. Ahora dice
 * lo que se cuenta.
 */
export function OpportunitiesCard({
  total,
  etiquetaDeVenta,
  seguimiento,
  cotizacion,
}: {
  total: number;
  etiquetaDeVenta: number;
  seguimiento: number;
  cotizacion: number;
}) {
  return (
    <DashCard className="flex h-full flex-col overflow-hidden" padding="none">
      <DashCardHeader
        icon={TrendingUp}
        title="Seguimientos y etiquetas de venta"
        action={<DashLink href="/seguimiento">Ver seguimiento</DashLink>}
      />

      {total === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
            <Target className="size-5" strokeWidth={1.7} aria-hidden />
          </span>
          <p className="mt-3.5 text-sm font-semibold text-foreground">
            Ningún chat con seguimiento ni etiqueta de venta
          </p>
          <DashMuted className="mt-1 max-w-sm">
            Cuando un chat tenga un seguimiento apuntado o una etiqueta como prospecto, cotización o
            venta, aparecerá aquí.
          </DashMuted>
        </div>
      ) : (
        <div className="flex flex-1 flex-col justify-between gap-5 p-5">
          <div>
            <p className="text-[34px] font-semibold leading-none tracking-[-0.04em] tabular-nums text-foreground">
              {total.toLocaleString("es-CO")}
            </p>
            <DashMuted className="mt-1.5">
              {total === 1
                ? "chat con seguimiento o etiqueta de venta"
                : "chats con seguimiento o etiqueta de venta"}
            </DashMuted>
          </div>

          <ul className="grid grid-cols-3 gap-2.5">
            <Mini Icon={Sparkles} label="Etiqueta de venta" n={etiquetaDeVenta} />
            <Mini Icon={Eye} label="Seguimiento" n={seguimiento} />
            <Mini Icon={FileText} label="Cotización" n={cotizacion} />
          </ul>

          <p className="flex items-center gap-2 rounded-xl border border-amber-500/20 bg-amber-500/[0.06] px-3.5 py-2.5 text-xs text-muted-foreground">
            <Target className="size-4 shrink-0 text-amber-600 dark:text-amber-400" strokeWidth={1.8} aria-hidden />
            Se cuenta por el nombre de la etiqueta que puso el equipo o el agente, no es una compra confirmada.
          </p>
        </div>
      )}
    </DashCard>
  );
}

function Mini({
  Icon,
  label,
  n,
}: {
  Icon: LucideIcon;
  n: number;
  label: string;
}) {
  return (
    <li className="rounded-xl border border-border/70 bg-muted/35 px-3 py-3 text-center">
      <Icon className="mx-auto size-4 text-muted-foreground" strokeWidth={1.7} aria-hidden />
      <p className="mt-1.5 text-[18px] font-semibold leading-none tabular-nums text-foreground">
        {n.toLocaleString("es-CO")}
      </p>
      <p className="mt-1 text-[11px] text-muted-foreground">{label}</p>
    </li>
  );
}
