"use client";

import { useState, useTransition } from "react";
import { AlertCircle, FileText, Loader2, MessagesSquare, StickyNote, Trash2 } from "lucide-react";

import { deleteKnowledgeAction } from "@/lib/actions/knowledge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { AiAgent, KnowledgeDocument, KnowledgeSource } from "@/types";
import { AgentSelect } from "./agent-select";
import { QuotableToggle } from "./quotable-toggle";
import { PaymentInstrumentSelect } from "./payment-instrument-select";
import { SendableToggle } from "./sendable-toggle";

const ORIGEN: Record<KnowledgeSource, { icon: typeof FileText; label: string }> = {
  DOCUMENT: { icon: FileText, label: "Documento" },
  NOTE: { icon: StickyNote, label: "Nota" },
  CONVERSATION: { icon: MessagesSquare, label: "Conversacion" },
};

/** Estado del indexado, en palabras que signifiquen algo para el negocio. */
function Estado({ doc }: { doc: KnowledgeDocument }) {
  if (doc.status === "INDEXED") {
    return (
      <Badge variant="success">
        Listo · {doc.chunkCount} {doc.chunkCount === 1 ? "fragmento" : "fragmentos"}
      </Badge>
    );
  }
  if (doc.status === "FAILED") return <Badge variant="danger">No se pudo leer</Badge>;
  return (
    <Badge variant="warning">
      <Loader2 className="size-3 animate-spin" aria-hidden />
      Procesando
    </Badge>
  );
}

export function DocumentList({
  businessId,
  documents,
  canManage,
  canDelete = canManage,
  agents = [],
}: {
  businessId: string;
  documents: KnowledgeDocument[];
  /** PUT_CONOCIMIENTO: si se envia, si se cita y que agente lo usa. */
  canManage: boolean;
  /** DELETE_CONOCIMIENTO (permisos v2). Sin pasarlo, lo mismo que canManage. */
  canDelete?: boolean;
  /** Los agentes del negocio, para elegir cual usa cada documento. */
  agents?: AiAgent[];
}) {
  return (
    <ul className="space-y-3">
      {documents.map((doc) => (
        <DocumentRow
          key={doc.id}
          businessId={businessId}
          doc={doc}
          canManage={canManage}
          canDelete={canDelete}
          agents={agents}
        />
      ))}
    </ul>
  );
}

function DocumentRow({
  businessId,
  doc,
  canManage,
  canDelete,
  agents,
}: {
  businessId: string;
  doc: KnowledgeDocument;
  canManage: boolean;
  canDelete: boolean;
  agents: AiAgent[];
}) {
  const [confirmando, setConfirmando] = useState(false);
  const [pending, startTransition] = useTransition();
  const { icon: Icon, label } = ORIGEN[doc.source];

  return (
    <li className="rounded-xl border border-border bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 gap-3">
          <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-muted">
            <Icon className="size-4 text-muted-foreground" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{doc.title}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">{label}</p>
            {canManage && doc.status === "INDEXED" && (
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                <SendableToggle businessId={businessId} document={doc} />
                <QuotableToggle businessId={businessId} document={doc} />
                <AgentSelect businessId={businessId} document={doc} agents={agents} />
              </div>
            )}
            {canManage && doc.hasFile && (
              <div className="mt-2">
                <PaymentInstrumentSelect businessId={businessId} document={doc} />
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Estado doc={doc} />
          {canDelete &&
            (confirmando ? (
              <span className="flex items-center gap-1">
                <Button variant="ghost" size="sm" onClick={() => setConfirmando(false)}>
                  Cancelar
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  loading={pending}
                  onClick={() =>
                    startTransition(async () => {
                      await deleteKnowledgeAction(businessId, doc.id);
                    })
                  }
                >
                  Borrar
                </Button>
              </span>
            ) : (
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Borrar ${doc.title}`}
                onClick={() => setConfirmando(true)}
              >
                <Trash2 aria-hidden />
              </Button>
            ))}
        </div>
      </div>

      {doc.status === "FAILED" && doc.failureReason && (
        <div className="mt-3 flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3">
          <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
          <p className="text-xs leading-relaxed text-muted-foreground">{doc.failureReason}</p>
        </div>
      )}
    </li>
  );
}
