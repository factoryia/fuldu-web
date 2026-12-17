"use client";

import { useState, useTransition } from "react";

import { renameContactAction } from "@/lib/actions/inbox";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

/**
 * Ponerle o cambiarle el nombre a la persona de este chat.
 *
 * El telefono o el correo no se tocan: identifican al contacto. Esto solo
 * cambia como aparece en la bandeja.
 */
export function RenameContact({
  conversationId,
  displayName,
  contactName,
  contactRef,
}: {
  conversationId: string;
  displayName: string;
  contactName: string | null;
  contactRef: string;
}) {
  const [abierto, setAbierto] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setAbierto(true)}
        title="Cambiar nombre"
        className="min-w-0 truncate text-left text-[17px] font-semibold hover:underline decoration-border underline-offset-4"
      >
        {displayName}
      </button>
      {abierto && (
        <RenameContactDialog
          conversationId={conversationId}
          inicial={contactName ?? ""}
          placeholder={contactRef}
          onClose={() => setAbierto(false)}
        />
      )}
    </>
  );
}

export function RenameContactDialog({
  conversationId,
  inicial,
  placeholder,
  onClose,
}: {
  conversationId: string;
  inicial: string;
  placeholder: string;
  onClose: () => void;
}) {
  const [nombre, setNombre] = useState(inicial);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function guardar(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const r = await renameContactAction(conversationId, nombre);
      if (!r.ok) {
        setError(r.message);
        return;
      }
      onClose();
    });
  }

  return (
    <Dialog
      title={inicial.trim() ? "Cambiar nombre" : "Poner nombre"}
      description="Asi aparece en la bandeja. El telefono o el correo no cambian."
      onClose={onClose}
    >
      <form onSubmit={guardar} className="space-y-4">
        <Field label="Nombre" htmlFor="nombre-contacto" error={error ?? undefined}>
          <Input
            name="nombre-contacto"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder={placeholder}
            maxLength={80}
            autoFocus
            required
          />
        </Field>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="outline" type="button" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" loading={pending}>
            Guardar
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
