"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";

import { deleteTemplateAction } from "@/lib/actions/templates";
import { Button } from "@/components/ui/button";
import { CATEGORIA_LABEL, TemplateStatusBadge } from "./template-status-badge";
import type { MessageTemplate } from "@/types";

/**
 * Una plantilla de la lista.
 *
 * El borrado pide confirmacion en el sitio, sin dialogo: Meta borra por nombre
 * y se lleva todos los idiomas de esa plantilla a la vez, asi que no es un
 * "deshacer" facil.
 */
export function TemplateCard({
  businessId,
  template,
  canManage,
}: {
  businessId: string;
  template: MessageTemplate;
  canManage: boolean;
}) {
  const [confirmando, setConfirmando] = useState(false);
  const [pending, startTransition] = useTransition();

  const borrar = () =>
    startTransition(async () => {
      await deleteTemplateAction(businessId, template.name);
    });

  return (
    <article className="rounded-2xl border border-border bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate font-mono text-sm font-medium">{template.name}</h3>
          <p className="mt-1 text-xs text-muted-foreground">
            {CATEGORIA_LABEL[template.category] ?? template.category} &middot; {template.language}
            {template.parameters > 0 && (
              <>
                {" "}
                &middot; {template.parameters}{" "}
                {template.parameters === 1 ? "parametro" : "parametros"}
              </>
            )}
          </p>
        </div>
        <TemplateStatusBadge status={template.status} />
      </div>

      <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
        {template.preview || template.body}
      </p>

      {canManage && (
        <div className="mt-4 flex justify-end border-t border-border pt-3">
          {confirmando ? (
            <div className="flex flex-wrap items-center justify-end gap-2">
              <span className="text-xs text-muted-foreground">
                Se borra en Meta y en todos sus idiomas.
              </span>
              <Button variant="ghost" size="sm" onClick={() => setConfirmando(false)}>
                Cancelar
              </Button>
              <Button variant="destructive" size="sm" loading={pending} onClick={borrar}>
                Borrar
              </Button>
            </div>
          ) : (
            <Button variant="ghost" size="sm" onClick={() => setConfirmando(true)}>
              <Trash2 aria-hidden />
              Borrar
            </Button>
          )}
        </div>
      )}
    </article>
  );
}
