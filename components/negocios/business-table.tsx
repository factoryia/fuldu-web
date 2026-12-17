import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { StatusBadge } from "./status-badge";
import { ProviderBadge } from "./provider-badge";
import { ConnectButton } from "./connect-button";
import { Badge } from "@/components/ui/badge";
import type { BusinessRow } from "@/types";

function accountLabel(b: BusinessRow) {
  if (!b.accountRef) return null;
  return b.accountRef;
}

/**
 * El plan que tiene hoy el negocio.
 *
 * Viene en la misma respuesta que la fila: pedirlo por negocio serian
 * veinticinco viajes para pintar una columna. Un plan retirado se marca en vez
 * de esconderse -el cliente que lo tenia lo conserva- y "sin plan" se pinta como
 * tal, porque es justo la fila que hay que ver para asignarle uno.
 */
function PlanCell({ plan }: { plan: BusinessRow["plan"] }) {
  if (!plan) {
    return (
      <span className="text-[13px] text-[var(--sa-text-tertiary,var(--muted-foreground))]">
        Sin plan
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="text-[var(--sa-text-primary,var(--foreground))]">{plan.title}</span>
      {!plan.active && <Badge variant="warning">Retirado</Badge>}
    </span>
  );
}

/**
 * Tabla de negocios. Cards en móvil, tabla en desktop.
 * Contenedor único redondeado, filas espaciosas, separadores suaves.
 */
export function BusinessTable({ businesses }: { businesses: BusinessRow[] }) {
  return (
    <>
      {/* ── Mobile: cards ─────────────────────────────────────── */}
      <ul className="space-y-3 md:hidden">
        {businesses.map((b) => (
          <li
            key={b.id}
            className="rounded-[var(--radius-lg,22px)] border border-[var(--sa-border-soft,var(--border))] bg-card p-5 shadow-[var(--sa-shadow-card,none)]"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <Link
                  href={`/negocios/${b.id}`}
                  className="flex items-center gap-1 text-[15px] font-medium text-[var(--sa-text-primary,var(--foreground))] hover:underline"
                >
                  <span className="truncate">{b.name}</span>
                  <ChevronRight className="size-3.5 shrink-0 text-[var(--sa-text-tertiary,var(--muted-foreground))]" aria-hidden />
                </Link>
                <p className="truncate font-mono text-xs text-[var(--sa-text-tertiary,var(--muted-foreground))]">
                  {b.slug}
                </p>
              </div>
              <StatusBadge status={b.status} />
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[var(--sa-lines,var(--border))] pt-3">
              <ProviderBadge provider={b.provider} />
              <span className="text-[13px] text-[var(--sa-text-secondary,var(--muted-foreground))]">
                {accountLabel(b) ?? "Sin conectar"}
              </span>
            </div>

            <div className="mt-2 flex items-center gap-1.5 text-[13px] text-[var(--sa-text-secondary,var(--muted-foreground))]">
              <span className="text-[var(--sa-text-tertiary,var(--muted-foreground))]">Plan:</span>
              <PlanCell plan={b.plan} />
            </div>

            {!b.connected && (
              <div className="mt-3 flex justify-end">
                <ConnectButton business={b} />
              </div>
            )}
          </li>
        ))}
      </ul>

      {/* ── Desktop: tabla en contenedor único ────────────────── */}
      <div className="hidden overflow-hidden rounded-[var(--radius-lg,22px)] border border-[var(--sa-border-soft,var(--border))] bg-card shadow-[var(--sa-shadow-card,none)] md:block">
        <table className="w-full text-[14px]">
          <thead>
            <tr className="border-b border-[var(--sa-lines,var(--border))] text-left">
              <th scope="col" className="px-6 py-3 text-[13px] font-medium text-[var(--sa-text-tertiary,var(--muted-foreground))]">
                Negocio
              </th>
              <th scope="col" className="px-6 py-3 text-[13px] font-medium text-[var(--sa-text-tertiary,var(--muted-foreground))]">
                Identificador
              </th>
              <th scope="col" className="px-6 py-3 text-[13px] font-medium text-[var(--sa-text-tertiary,var(--muted-foreground))]">
                Plan
              </th>
              <th scope="col" className="px-6 py-3 text-[13px] font-medium text-[var(--sa-text-tertiary,var(--muted-foreground))]">
                Bandeja
              </th>
              <th scope="col" className="px-6 py-3 text-[13px] font-medium text-[var(--sa-text-tertiary,var(--muted-foreground))]">
                Estado
              </th>
              <th scope="col" className="px-6 py-3">
                <span className="sr-only">Acciones</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {businesses.map((b) => (
              <tr
                key={b.id}
                className="border-b border-[var(--sa-lines,var(--border))] transition-colors duration-150 last:border-0 hover:bg-[var(--sa-surface-selected,var(--accent))]"
              >
                <td className="px-6 py-4 font-medium text-[var(--sa-text-primary,var(--foreground))]">
                  <Link href={`/negocios/${b.id}`} className="hover:underline">
                    {b.name}
                  </Link>
                </td>
                <td className="px-6 py-4">
                  <code className="rounded-[var(--radius-xs,8px)] bg-[var(--sa-surface,var(--muted))] px-2 py-1 text-xs text-[var(--sa-text-secondary,var(--muted-foreground))]">
                    {b.slug}
                  </code>
                </td>
                <td className="px-6 py-4">
                  <PlanCell plan={b.plan} />
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    <ProviderBadge provider={b.provider} />
                    {b.accountRef && (
                      <span className="font-mono text-xs text-[var(--sa-text-tertiary,var(--muted-foreground))]">
                        {accountLabel(b)}
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-6 py-4">
                  <StatusBadge status={b.status} />
                </td>
                <td className="px-6 py-4">
                  <div className="flex justify-end">
                    {!b.connected && <ConnectButton business={b} />}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
