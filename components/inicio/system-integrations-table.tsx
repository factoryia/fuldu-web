import Link from "next/link";
import {
  ArrowRight,
  Blocks,
  CheckCircle2,
  Clock3,
  Plug,
  XCircle,
} from "lucide-react";

export type SystemStatus = "connected" | "pending" | "disconnected";

export interface SystemRow {
  id: string;
  name: string;
  category: string;
  detail: string;
  status: SystemStatus;
  href: string;
  logo?: string;
}

const STATUS = {
  connected: {
    label: "Conectado",
    icon: CheckCircle2,
    color: "text-[var(--sa-positive)]",
    soft: "bg-[var(--sa-positive-bg)] text-[var(--sa-positive)]",
  },
  pending: {
    label: "Pendiente",
    icon: Clock3,
    color: "text-[var(--sa-warning)]",
    soft: "bg-[var(--sa-warning-bg)] text-[var(--sa-warning)]",
  },
  disconnected: {
    label: "Sin conectar",
    icon: XCircle,
    color: "text-[var(--sa-text-tertiary)]",
    soft: "bg-[var(--sa-surface)] text-[var(--sa-text-secondary)]",
  },
} as const;

/**
 * Tabla de integraciones + card de resumen al lado.
 */
export function SystemIntegrationsTable({ rows }: { rows: SystemRow[] }) {
  const conectados = rows.filter((r) => r.status === "connected").length;
  const pendientes = rows.filter((r) => r.status === "pending").length;
  const sinConectar = rows.filter((r) => r.status === "disconnected");
  const prioridad = sinConectar.slice(0, 4);

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_280px]">
      {/* Tabla */}
      <div className="ds-module min-w-0">
        <div className="ds-module-header min-h-[48px]">
          <div className="flex items-center gap-2">
            <Blocks className="size-[18px] text-[var(--sa-icon)]" strokeWidth={1.6} aria-hidden />
            <span className="text-[15px] font-medium text-[var(--sa-text-title)]">
              Integraciones
            </span>
          </div>
          <Link href="/ajustes/complementos" className="ds-btn">
            Gestionar
            <ArrowRight className="size-3.5" strokeWidth={1.7} aria-hidden />
          </Link>
        </div>

        <div className="overflow-hidden rounded-xl border border-[var(--sa-border-interior)] bg-background">
          {rows.length === 0 ? (
            <p className="px-5 py-10 text-center text-[13px] text-[var(--sa-text-tertiary)]">
              No hay integraciones para mostrar.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead>
                  <tr className="h-10 border-b border-[var(--sa-lines)] bg-[var(--sa-surface)] text-[var(--sa-text-secondary)]">
                    <th className="px-5 font-medium">Nombre</th>
                    <th className="hidden px-4 font-medium md:table-cell">Tipo</th>
                    <th className="px-4 font-medium">Estado</th>
                    <th className="px-5 font-medium">
                      <span className="sr-only">Acción</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => {
                    const s = STATUS[row.status];
                    const StatusIcon = s.icon;
                    return (
                      <tr
                        key={row.id}
                        className="h-[50px] border-b border-[var(--sa-lines)] transition-colors duration-150 last:border-0 hover:bg-[var(--sa-surface-inner)]"
                      >
                        <td className="px-5">
                          <div className="flex min-w-0 items-center gap-3">
                            <span className="flex size-8 shrink-0 items-center justify-center rounded-[9px] border border-[var(--sa-border-soft)] bg-background">
                              {row.logo ? (
                                <img
                                  src={row.logo}
                                  alt=""
                                  width={16}
                                  height={16}
                                  className="size-4 object-contain"
                                />
                              ) : (
                                <Plug className="size-3.5 text-[var(--sa-icon)]" strokeWidth={1.6} aria-hidden />
                              )}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate font-medium text-[var(--sa-text-primary)]">
                                {row.name}
                              </p>
                              <p className="truncate text-[12px] text-[var(--sa-text-tertiary)] md:hidden">
                                {row.category}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="hidden px-4 text-[var(--sa-text-secondary)] md:table-cell">
                          {row.category}
                        </td>
                        <td className="px-4">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[12px] font-medium ${s.soft}`}
                          >
                            <StatusIcon className="size-3.5" strokeWidth={1.7} aria-hidden />
                            {s.label}
                          </span>
                        </td>
                        <td className="px-5 text-right">
                          <Link
                            href={row.href}
                            className="inline-flex text-[13px] font-medium text-[var(--sa-text-secondary)] transition-colors hover:text-[var(--sa-text-primary)]"
                          >
                            {row.status === "connected" ? "Abrir" : "Configurar"}
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Card resumen */}
      <aside className="ds-module flex h-full min-h-0 flex-col">
        <div className="ds-module-header">
          <span className="text-[15px] font-medium text-[var(--sa-text-title)]">Estado del sistema</span>
        </div>
        <div className="ds-module-body-lg flex flex-1 flex-col gap-5 !p-5">
          <SystemHealth
            activas={conectados}
            pendientes={pendientes}
            faltan={sinConectar.length}
          />

          <div>
            <p className="text-[13px] font-medium text-[var(--sa-text-secondary)]">Siguiente paso</p>
            {prioridad.length === 0 ? (
              <p className="mt-3 text-[13px] leading-relaxed text-[var(--sa-text-tertiary)]">
                Todo conectado. El asistente ya puede usar tus herramientas.
              </p>
            ) : (
              <ul className="mt-3 space-y-1">
                {prioridad.map((row) => (
                  <li key={row.id}>
                    <Link
                      href={row.href}
                      className="flex items-center gap-2.5 rounded-[10px] px-2.5 py-2.5 transition-colors duration-150 hover:bg-[var(--sa-surface-selected)]"
                    >
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-[var(--sa-border-soft)] bg-background">
                        {row.logo ? (
                          <img src={row.logo} alt="" width={14} height={14} className="size-3.5 object-contain" />
                        ) : (
                          <Plug className="size-3 text-[var(--sa-icon)]" strokeWidth={1.6} aria-hidden />
                        )}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-[var(--sa-text-primary)]">
                        {row.name}
                      </span>
                      <ArrowRight className="size-3.5 shrink-0 text-[var(--sa-text-tertiary)]" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <Link
            href="/ajustes/complementos"
            className="ds-btn-primary mt-auto w-full justify-center"
          >
            Abrir complementos
          </Link>
        </div>
      </aside>
    </div>
  );
}

function SystemHealth({
  activas,
  pendientes,
  faltan,
}: {
  activas: number;
  pendientes: number;
  faltan: number;
}) {
  const total = activas + pendientes + faltan;
  const pct = total === 0 ? 0 : Math.round((activas / total) * 100);

  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-[13px] text-[var(--sa-text-secondary)]">
          <span className="text-[22px] font-semibold tabular-nums tracking-[-0.4px] text-[var(--sa-text-title)]">
            {activas}
          </span>
          <span className="text-[var(--sa-text-tertiary)]"> de {total} conectadas</span>
        </p>
        <span className="text-[12px] tabular-nums text-[var(--sa-text-tertiary)]">{pct}%</span>
      </div>

      <div
        className="mt-3 flex h-1.5 overflow-hidden rounded-full bg-[var(--sa-surface)]"
        role="img"
        aria-label={`${activas} activas, ${pendientes} pendientes, ${faltan} sin conectar`}
      >
        {activas > 0 && (
          <div
            className="bg-[var(--sa-positive)] transition-[width] duration-200"
            style={{ width: `${(activas / total) * 100}%` }}
          />
        )}
        {pendientes > 0 && (
          <div
            className="bg-[var(--sa-warning)] transition-[width] duration-200"
            style={{ width: `${(pendientes / total) * 100}%` }}
          />
        )}
      </div>

      <ul className="mt-4 space-y-2.5">
        <HealthRow tono="ok" label="Activas" valor={activas} />
        <HealthRow tono="warn" label="Pendientes" valor={pendientes} />
        <HealthRow tono="mute" label="Sin conectar" valor={faltan} />
      </ul>
    </div>
  );
}

function HealthRow({
  label,
  valor,
  tono,
}: {
  label: string;
  valor: number;
  tono: "ok" | "warn" | "mute";
}) {
  const dot =
    tono === "ok"
      ? "bg-[var(--sa-positive)]"
      : tono === "warn"
        ? "bg-[var(--sa-warning)]"
        : "bg-[var(--sa-text-tertiary)]";

  return (
    <li className="flex items-center justify-between gap-3 text-[13px]">
      <span className="inline-flex items-center gap-2 text-[var(--sa-text-secondary)]">
        <span className={`size-1.5 shrink-0 rounded-full ${dot}`} aria-hidden />
        {label}
      </span>
      <span className="font-medium tabular-nums text-[var(--sa-text-primary)]">{valor}</span>
    </li>
  );
}
