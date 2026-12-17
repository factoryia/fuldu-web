"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { PenSquare } from "lucide-react";

import { composeEmailAction } from "@/lib/actions/inbox";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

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

  if (buzones.length === 0) {
    return (
      <span
        title="Escribir primero requiere una plantilla aprobada por Meta: todavia no esta disponible"
        className="flex size-9 cursor-not-allowed items-center justify-center rounded-lg border border-border text-subtle/60"
      >
        <PenSquare className="size-[18px]" strokeWidth={1.7} aria-hidden />
      </span>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setAbierto(true)}
        title="Redactar correo"
        aria-label="Redactar correo"
        className="flex size-9 items-center justify-center rounded-lg border border-border text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
      >
        <PenSquare className="size-[18px]" strokeWidth={1.7} aria-hidden />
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
