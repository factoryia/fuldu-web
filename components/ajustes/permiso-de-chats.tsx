"use client";

import { useState, useTransition } from "react";
import { Eye, ShieldAlert } from "lucide-react";

import {
  autorizarLosChatsAction,
  retirarLosChatsAction,
} from "@/lib/actions/conversaciones-soporte";
import { fechaLarga } from "@/lib/soporte";
import { toast } from "@/lib/toast";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import type { ConversationAccess } from "@/types";

/**
 * Donde el dueno decide si soporte puede leer sus conversaciones.
 *
 * <h3>Esta es la pantalla del consentimiento</h3>
 *
 * Todo lo demas de esta funcionalidad existe para que esta decision sea real: que
 * el dueno sepa quien pide, para que, cuanto va a durar y que puede retirarlo. Un
 * interruptor sin esa informacion seria un consentimiento de mentira.
 *
 * <b>Nada viene marcado por defecto</b> y autorizar pide una confirmacion
 * aparte. No es friccion gratuita: es la diferencia entre decidir y pulsar.
 */
export function PermisoDeChats({ permisos }: { permisos: ConversationAccess[] }) {
  if (permisos.length === 0) return null;

  return (
    <div className="space-y-3">
      {permisos.map((p) => (
        <Peticion key={p.id} permiso={p} />
      ))}
    </div>
  );
}

function Peticion({ permiso }: { permiso: ConversationAccess }) {
  const [confirmando, setConfirmando] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [pendiente, startTransition] = useTransition();

  const quien = permiso.requestedByName ?? "Alguien de soporte";

  function autorizar() {
    startTransition(async () => {
      const r = await autorizarLosChatsAction(permiso.id);
      setConfirmando(false);
      setError(r.error);
      if (!r.error) toast("Autorizado. Puedes retirarlo cuando quieras.", "success");
    });
  }

  function retirar() {
    startTransition(async () => {
      const r = await retirarLosChatsAction(permiso.id);
      setError(r.error);
      if (!r.error) {
        toast(
          permiso.active ? "Retiraste el acceso a tus conversaciones." : "No autorizado.",
          "success",
        );
      }
    });
  }

  return (
    <Card className="p-5">
      {error && (
        <Alert variant="error" className="mb-4">
          {error}
        </Alert>
      )}

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 space-y-2">
          <p className="flex items-center gap-2 text-sm font-medium">
            {permiso.active ? (
              <Eye className="size-4 shrink-0 text-[var(--warning,#b45309)]" aria-hidden />
            ) : (
              <ShieldAlert className="size-4 shrink-0 text-subtle" aria-hidden />
            )}
            {permiso.active
              ? `${quien} puede ver tus conversaciones`
              : `${quien} pide ver tus conversaciones`}
          </p>

          <p className="text-sm text-muted-foreground">
            Para: {permiso.reason}
          </p>

          <p className="text-xs text-subtle">
            {permiso.active && permiso.expiresAt
              ? `Autorizado hasta el ${fechaLarga(permiso.expiresAt)}.`
              : `Lo pidio el ${fechaLarga(permiso.requestedAt)}.`}
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap gap-2">
          {permiso.active ? (
            <Button variant="outline" onClick={retirar} disabled={pendiente}>
              {pendiente ? "Retirando..." : "Retirar acceso"}
            </Button>
          ) : (
            <>
              {/* "No autorizar" antes que "Autorizar": la opcion segura primero,
                  y la que cede acceso con un paso mas. */}
              <Button variant="outline" onClick={retirar} disabled={pendiente}>
                No autorizar
              </Button>
              <Button onClick={() => setConfirmando(true)} disabled={pendiente}>
                Autorizar
              </Button>
            </>
          )}
        </div>
      </div>

      {confirmando && (
        <Dialog
          title="Autorizar acceso a tus conversaciones"
          description="Lee esto antes de decidir."
          onClose={() => setConfirmando(false)}
        >
          <div className="space-y-4">
            <Alert variant="warning" title="Vas a dejar que alguien de fuera las lea">
              <strong>{quien}</strong> podra abrir tus chats con tus clientes y leerlos
              mientras dure esta sesion de soporte. No podra contestar, ni escribir, ni
              borrar nada.
            </Alert>

            <ul className="space-y-1.5 text-sm text-muted-foreground">
              <li>· Es temporal: caduca solo, y como mucho dura lo que dure la sesion.</li>
              <li>· Es de esta sesion: si vuelve otro dia, tendra que pedirtelo otra vez.</li>
              <li>· Puedes retirarlo cuando quieras, desde aqui mismo.</li>
              <li>· Todo lo que haga dentro queda en tu registro de actividad.</li>
            </ul>

            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setConfirmando(false)}
                disabled={pendiente}
              >
                Cancelar
              </Button>
              <Button onClick={autorizar} disabled={pendiente}>
                {pendiente ? "Autorizando..." : "Si, autorizar"}
              </Button>
            </div>
          </div>
        </Dialog>
      )}
    </Card>
  );
}
