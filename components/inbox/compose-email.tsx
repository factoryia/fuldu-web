"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { PenSquare } from "lucide-react";

import { composeEmailAction } from "@/lib/actions/inbox";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { FILA_DE_MENU } from "./menu-de-bandeja";

/**
 * Redactar un correo nuevo, el lapiz de la bandeja.
 *
 * En WhatsApp este boton no hace nada: hay que esperar a que escriban.
 * En correo si: se elige destinatario, remitente y copia, y sale un hilo.
 */
export function InboxComposeButton({
  buzones,
}: {
  buzones: { id: string; email: string }[];
}) {
  const [abierto, setAbierto] = useState(false);

  // En WhatsApp no se puede escribir primero: sin buzon no se ofrece.
  if (buzones.length === 0) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setAbierto(true)}
        title="Redactar correo"
        aria-label="Redactar correo"
        className={FILA_DE_MENU}
      >
        <PenSquare className="size-4" strokeWidth={1.5} aria-hidden />
        Redactar correo
      </button>
      {abierto && (
        <ComposeDialog buzones={buzones} onClose={() => setAbierto(false)} />
      )}
    </>
  );
}

function ComposeDialog({
  buzones,
  onClose,
}: {
  buzones: { id: string; email: string }[];
  onClose: () => void;
}) {
  const router = useRouter();
  const [state, action, pending] = useActionState(composeEmailAction, {});
  const [cc, setCc] = useState(false);

  useEffect(() => {
    if (state.conversationId) {
      onClose();
      router.push(`/inbox/${state.conversationId}`);
      router.refresh();
    }
  }, [state.conversationId, onClose, router]);

  return (
    <Dialog title="Correo nuevo" onClose={onClose} size="lg">
      <form action={action} className="space-y-3">
        {state.error && <Alert variant="error">{state.error}</Alert>}

        {buzones.length > 1 ? (
          <label className="block space-y-1.5">
            <span className="text-[13px] text-muted-foreground">De</span>
            <select
              name="fromChannelId"
              defaultValue={buzones[0].id}
              className="flex h-9 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {buzones.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.email}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <>
            <input type="hidden" name="fromChannelId" value={buzones[0].id} />
            <p className="text-[13px] text-muted-foreground">
              De <span className="text-foreground">{buzones[0].email}</span>
            </p>
          </>
        )}

        <label className="block space-y-1.5">
          <span className="text-[13px] text-muted-foreground">Para</span>
          <Input name="to" type="email" required placeholder="cliente@correo.com" autoFocus />
        </label>

        {cc ? (
          <label className="block space-y-1.5">
            <span className="text-[13px] text-muted-foreground">Cc</span>
            <Input name="cc" type="text" placeholder="copia@correo.com" />
          </label>
        ) : (
          <button
            type="button"
            onClick={() => setCc(true)}
            className="text-[13px] text-muted-foreground transition-colors hover:text-foreground"
          >
            Anadir copia
          </button>
        )}

        <label className="block space-y-1.5">
          <span className="text-[13px] text-muted-foreground">Asunto</span>
          <Input name="subject" required placeholder="Asunto" />
        </label>

        <label className="block space-y-1.5">
          <span className="sr-only">Mensaje</span>
          <textarea
            name="content"
            required
            rows={8}
            placeholder="Escribe el correo..."
            className="w-full resize-none rounded-lg border border-input bg-background px-3 py-2 text-[15px] leading-relaxed outline-none placeholder:text-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          />
        </label>

        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="ghost" onClick={onClose} disabled={pending}>
            Cancelar
          </Button>
          <Button type="submit" loading={pending} size="sm">
            Enviar correo
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
