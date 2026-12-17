import Link from "next/link";
import { Building2 } from "lucide-react";

import { EmptyState } from "@/components/ui/empty-state";
import { RelativeTime } from "@/components/relative-time";
import { StatusBadge } from "@/components/negocios/status-badge";
import type { PlatformSignup } from "@/types";

/**
 * Los ultimos negocios dados de alta.
 *
 * Contenedor único redondeado con filas espaciosas — no una card por fila.
 * Tarjetas en móvil, tabla en desktop. Sin scroll horizontal.
 */
export function AltasRecientes({ signups }: { signups: PlatformSignup[] }) {
  if (signups.length === 0) {
    return (
      <div className="rounded-[var(--radius-lg,22px)] border border-[var(--sa-border-soft,var(--border))] bg-card shadow-[var(--sa-shadow-card,none)]">
        <EmptyState
          icon={Building2}
          title="Todavía no hay negocios"
          description="Cuando se cree el primero aparecerá aquí, con la fecha y si llegó a conectar un canal."
        />
      </div>
    );
  }

  return (
    <>
      {/* ── Mobile: cards ─────────────────────────────────────── */}
      <ul className="space-y-3 md:hidden">
        {signups.map((n) => (
          <li
            key={n.id}
            className="rounded-[var(--radius-lg,22px)] border border-[var(--sa-border-soft,var(--border))] bg-card p-5 shadow-[var(--sa-shadow-card,none)]"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <Link
                  href={`/negocios/${n.id}`}
                  className="block truncate text-[15px] font-medium text-[var(--sa-text-primary,var(--foreground))] hover:underline"
                >
                  {n.name}
                </Link>
                <p className="truncate font-mono text-xs text-[var(--sa-text-tertiary,var(--muted-foreground))]">
                  {n.slug}
                </p>
              </div>
              <StatusBadge status={n.status} />
            </div>
            <div className="mt-3 flex items-center justify-between gap-3 border-t border-[var(--sa-lines,var(--border))] pt-3 text-[13px] text-[var(--sa-text-secondary,var(--muted-foreground))]">
              <Conexion conectado={n.connected} />
              <RelativeTime iso={n.createdAt} />
            </div>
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
                Canal
              </th>
              <th scope="col" className="px-6 py-3 text-[13px] font-medium text-[var(--sa-text-tertiary,var(--muted-foreground))]">
                Estado
              </th>
              <th scope="col" className="px-6 py-3 text-[13px] font-medium text-[var(--sa-text-tertiary,var(--muted-foreground))]">
                Alta
              </th>
            </tr>
          </thead>
          <tbody>
            {signups.map((n) => (
              <tr
                key={n.id}
                className="border-b border-[var(--sa-lines,var(--border))] transition-colors duration-150 last:border-0 hover:bg-[var(--sa-surface-selected,var(--accent))]"
              >
                <td className="px-6 py-4 font-medium text-[var(--sa-text-primary,var(--foreground))]">
                  <Link href={`/negocios/${n.id}`} className="hover:underline">
                    {n.name}
                  </Link>
                </td>
                <td className="px-6 py-4">
                  <code className="rounded-[var(--radius-xs,8px)] bg-[var(--sa-surface,var(--muted))] px-2 py-1 text-xs text-[var(--sa-text-secondary,var(--muted-foreground))]">
                    {n.slug}
                  </code>
                </td>
                <td className="px-6 py-4">
                  <Conexion conectado={n.connected} />
                </td>
                <td className="px-6 py-4">
                  <StatusBadge status={n.status} />
                </td>
                <td className="px-6 py-4 text-[var(--sa-text-secondary,var(--muted-foreground))]">
                  <RelativeTime iso={n.createdAt} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-4 text-[14px] text-[var(--sa-text-tertiary,var(--muted-foreground))]">
        <Link
          href="/negocios"
          className="transition-colors duration-150 hover:text-[var(--sa-text-primary,var(--foreground))]"
        >
          Ver todos los negocios →
        </Link>
      </p>
    </>
  );
}

function Conexion({ conectado }: { conectado: boolean }) {
  return conectado ? (
    <span className="text-[var(--sa-positive,var(--success))]">Conectado</span>
  ) : (
    <span className="text-[var(--sa-text-tertiary,var(--muted-foreground))]">Sin conectar</span>
  );
}
