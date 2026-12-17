"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";

import { cn } from "@/lib/utils";
import type { EmailLogEntry } from "@/types";

const KIND_LABEL = {
  PQRS: "Aviso de PQRS",
  CUENTA: "Correo de cuenta",
  BANDEJA: "Necesita una persona",
  SOPORTE: "Soporte",
  FACTURACION: "Cobro del plan",
} as const;

/**
 * El detalle de un correo enviado.
 *
 * Existe porque en la tabla el asunto y la lista de destinatarios se cortan, y
 * justo eso -a quien le llego y de que era- es lo que se viene a mirar. Aqui
 * nada se recorta: las direcciones van una por linea, que es como se leen
 * cuando hay cinco.
 *
 * Panel lateral y no una fila que se despliega: las listas de copia pueden ser
 * largas y empujarian la tabla entera cada vez que alguien abre una.
 */
export function EmailLogDetail({
  entry,
  onClose,
}: {
  entry: EmailLogEntry;
  onClose: () => void;
}) {
  const panel = useRef<HTMLDivElement>(null);

  // Escape cierra, y el foco entra al panel: quien navega con teclado no
  // deberia quedarse tabulando por la tabla de atras con esto abierto.
  useEffect(() => {
    const alTeclado = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", alTeclado);
    panel.current?.focus();
    return () => document.removeEventListener("keydown", alTeclado);
  }, [onClose]);

  const fallo = entry.status === "FAILED";
  const destinatarios = separar(entry.toEmails);
  const copias = separar(entry.ccEmails);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-label="Cerrar el detalle"
        onClick={onClose}
        className="absolute inset-0 bg-black/50 backdrop-blur-[1px]"
      />

      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="detalle-correo-titulo"
        tabIndex={-1}
        className="relative flex h-full w-full max-w-md flex-col border-l border-border bg-card shadow-xl outline-none"
      >
        <header className="flex items-start gap-3 border-b border-border p-4 sm:p-5">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] uppercase tracking-[0.06em] text-subtle">
              {KIND_LABEL[entry.kind]}
            </p>
            <h2
              id="detalle-correo-titulo"
              className="mt-1 break-words text-sm font-medium leading-snug"
            >
              {entry.subject}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="shrink-0 rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <X className="size-4" aria-hidden />
          </button>
        </header>

        <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-5">
          <Dato etiqueta="Estado">
            <span
              className={cn(
                "inline-flex rounded-full px-2 py-0.5 text-[12px] font-medium",
                fallo
                  ? "bg-destructive/10 text-destructive"
                  : "bg-emerald-500/10 text-emerald-600",
              )}
            >
              {fallo ? "No se pudo enviar" : "Enviado"}
            </span>
          </Dato>

          {fallo && entry.error && (
            <Dato etiqueta="Por que fallo">
              <p className="whitespace-pre-wrap break-words text-[13px] text-destructive">
                {entry.error}
              </p>
            </Dato>
          )}

          <Dato etiqueta="Fecha">
            <p className="text-[13px]">
              {new Date(entry.createdAt).toLocaleString("es-CO", {
                dateStyle: "full",
                timeStyle: "short",
              })}
            </p>
          </Dato>

          <Dato etiqueta="De">
            <Correo valor={entry.senderEmail} />
          </Dato>

          <Dato etiqueta="Para">
            <ListaDeCorreos valores={destinatarios} />
          </Dato>

          {copias.length > 0 && (
            <Dato etiqueta="Con copia">
              <ListaDeCorreos valores={copias} />
            </Dato>
          )}
        </div>

        <footer className="border-t border-border p-4 text-[12px] leading-relaxed text-muted-foreground sm:p-5">
          El contenido del correo no se guarda: lleva datos del caso y de la persona, y
          este historial dura mas que ellos. Aqui queda constancia de que salio, cuando y
          a quien.
        </footer>
      </div>
    </div>
  );
}

function Dato({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-[11px] uppercase tracking-[0.06em] text-subtle">{etiqueta}</p>
      <div className="mt-1">{children}</div>
    </div>
  );
}

/** Una por linea: con cinco direcciones, en una sola fila no se lee ninguna. */
function ListaDeCorreos({ valores }: { valores: string[] }) {
  if (valores.length === 0) return <p className="text-[13px] text-subtle">—</p>;
  return (
    <ul className="space-y-1">
      {valores.map((v) => (
        <li key={v}>
          <Correo valor={v} />
        </li>
      ))}
    </ul>
  );
}

function Correo({ valor }: { valor: string }) {
  return (
    <span className="block break-all font-mono text-[13px] leading-relaxed">{valor}</span>
  );
}

function separar(lista: string | null): string[] {
  if (!lista) return [];
  return lista
    .split(/[,;]/)
    .map((v) => v.trim())
    .filter(Boolean);
}
