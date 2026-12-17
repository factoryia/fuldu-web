"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw, Search } from "lucide-react";

import { EmailLogDetail } from "@/components/ajustes/email-log-detail";

import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import type { EmailLogEntry } from "@/types";

const KIND_LABEL = {
  PQRS: "Aviso de PQRS",
  CUENTA: "Cuenta",
  BANDEJA: "Necesita una persona",
  SOPORTE: "Soporte",
  FACTURACION: "Cobro del plan",
} as const;

/**
 * El historial de correos del negocio.
 *
 * La busqueda filtra en el navegador: el historial ya vino entero (con su
 * tope) y volver al servidor por cada letra no aporta nada.
 *
 * El fallo muestra su motivo desplegado bajo la fila, no en un tooltip: un
 * correo que no salio es justo lo que el dueno vino a investigar, y un motivo
 * que hay que descubrir pasando el mouse es un motivo escondido.
 */
export function EmailLogTable({ entries }: { entries: EmailLogEntry[] }) {
  const router = useRouter();
  const [filtro, setFiltro] = useState("");
  const [refrescando, setRefrescando] = useState(false);
  const [abierto, setAbierto] = useState<EmailLogEntry | null>(null);

  const visibles = useMemo(() => {
    const q = filtro.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter(
      (e) =>
        e.subject.toLowerCase().includes(q) ||
        e.toEmails.toLowerCase().includes(q) ||
        (e.ccEmails ?? "").toLowerCase().includes(q),
    );
  }, [entries, filtro]);

  function refrescar() {
    setRefrescando(true);
    router.refresh();
    // El refresh de Next no avisa cuando termina: se suelta el estado tras un
    // momento para que el boton no quede girando para siempre.
    setTimeout(() => setRefrescando(false), 1200);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-0 flex-1 sm:max-w-sm">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle"
            aria-hidden
          />
          <Input
            value={filtro}
            onChange={(e) => setFiltro(e.target.value)}
            placeholder="Buscar por asunto o destinatario..."
            className="pl-9"
          />
        </div>

        <button
          type="button"
          onClick={refrescar}
          className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <RefreshCw className={cn("size-3.5", refrescando && "animate-spin")} aria-hidden />
          Actualizar
        </button>

        <span className="ml-auto text-xs text-subtle">
          {visibles.length} de {entries.length}
        </span>
      </div>

      {entries.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">
          Todavia no se ha enviado ningun correo en nombre de este negocio. Los avisos
          de PQRS y los correos de cuenta apareceran aqui.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-border text-left text-[12px] uppercase tracking-[0.05em] text-subtle">
                <th className="px-4 py-3 font-medium">Fecha</th>
                <th className="px-4 py-3 font-medium">Tipo</th>
                <th className="px-4 py-3 font-medium">Asunto</th>
                <th className="px-4 py-3 font-medium">Destinatarios</th>
                <th className="px-4 py-3 font-medium">
                  <span className="sr-only">Abrir detalle</span>Estado
                </th>
              </tr>
            </thead>
            <tbody>
              {visibles.map((e) => (
                <FilaConDetalle key={e.id} entry={e} onAbrir={() => setAbierto(e)} />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {abierto && <EmailLogDetail entry={abierto} onClose={() => setAbierto(null)} />}
    </div>
  );
}

function FilaConDetalle({
  entry,
  onAbrir,
}: {
  entry: EmailLogEntry;
  onAbrir: () => void;
}) {
  const fallo = entry.status === "FAILED";

  return (
    <>
      <tr
        onClick={onAbrir}
        tabIndex={0}
        role="button"
        aria-label={`Ver el detalle de: ${entry.subject}`}
        onKeyDown={(ev) => {
          if (ev.key === "Enter" || ev.key === " ") {
            ev.preventDefault();
            onAbrir();
          }
        }}
        className={cn(
          "cursor-pointer border-b border-border transition-colors last:border-0",
          "hover:bg-accent/50 focus-visible:bg-accent/50 focus-visible:outline-none",
          fallo && "bg-destructive/5",
        )}
      >
        <td className="whitespace-nowrap px-4 py-2.5 text-muted-foreground">
          {new Date(entry.createdAt).toLocaleString("es-CO", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "numeric",
            minute: "2-digit",
            hour12: true,
          })}
        </td>
        <td className="whitespace-nowrap px-4 py-2.5">{KIND_LABEL[entry.kind]}</td>
        <td className="max-w-[320px] truncate px-4 py-2.5" title={entry.subject}>
          {entry.subject}
        </td>
        <td className="max-w-[260px] px-4 py-2.5">
          <span className="block truncate font-mono text-[13px]" title={entry.toEmails}>
            {entry.toEmails}
          </span>
          {entry.ccEmails && (
            <span
              className="block truncate font-mono text-[12px] text-subtle"
              title={`CC: ${entry.ccEmails}`}
            >
              cc {entry.ccEmails}
            </span>
          )}
        </td>
        <td className="whitespace-nowrap px-4 py-2.5">
          <span
            className={cn(
              "inline-flex rounded-full px-2 py-0.5 text-[12px] font-medium",
              fallo ? "bg-destructive/10 text-destructive" : "bg-emerald-500/10 text-emerald-600",
            )}
          >
            {fallo ? "Fallo" : "Enviado"}
          </span>
        </td>
      </tr>

      {fallo && entry.error && (
        <tr className="border-b border-border bg-destructive/5 last:border-0">
          <td colSpan={5} className="px-4 pb-2.5 pt-0 text-[12px] text-destructive">
            {entry.error}
          </td>
        </tr>
      )}
    </>
  );
}
