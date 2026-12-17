"use client";

import { useState, useTransition } from "react";

import { guardarNumerosAction } from "@/lib/actions/team";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import type { InboxChannel } from "@/types";

/** El nombre de un numero o buzon para leerlo en Equipo. */
export function nombreDelCanal(c: InboxChannel): string {
  const tipo =
    c.provider === "META" || c.provider === "YCLOUD"
      ? "WhatsApp"
      : c.provider === "INSTAGRAM"
        ? "Instagram"
        : c.provider === "FACEBOOK"
          ? "Messenger"
          : "Correo";
  return `${tipo} ${c.senderRef ?? c.accountRef ?? ""}`.trim();
}

/**
 * Que numeros ve esta persona en la bandeja (Urbrands, 9 nov 2026: venta
 * directa y encargos en el mismo negocio). Sin ninguno marcado ve todos.
 */
export function NumerosSelect({
  businessId,
  userId,
  nombre,
  canales,
  ve,
}: {
  businessId: string;
  userId: string;
  nombre: string;
  canales: InboxChannel[];
  /** Los que ve hoy; vacio = todos. */
  ve: string[];
}) {
  const [abierto, setAbierto] = useState(false);
  const [marcados, setMarcados] = useState<string[]>(ve);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const unico = ve.length === 1 ? canales.find((c) => c.id === ve[0]) : undefined;
  const resumen =
    ve.length === 0 ? "Todos los números" : unico ? nombreDelCanal(unico) : `${ve.length} números`;

  function guardar() {
    setError(null);
    startTransition(async () => {
      const r = await guardarNumerosAction(businessId, userId, marcados);
      if (r.ok) setAbierto(false);
      else setError(r.message);
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setMarcados(ve);
          setError(null);
          setAbierto(true);
        }}
        aria-label={`Números que ve ${nombre}`}
        className="h-8 max-w-[10.5rem] truncate rounded-lg border border-border bg-background px-2 text-xs text-muted-foreground transition-colors hover:bg-accent"
      >
        Ve: {resumen}
      </button>

      {abierto && (
        <Dialog
          title={`Números que ve ${nombre}`}
          description="En la bandeja solo verá los chats de los números marcados. Sin ninguno marcado, ve todos."
          onClose={() => setAbierto(false)}
        >
          <div className="space-y-2">
            {canales.map((c) => (
              <label key={c.id} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={marcados.includes(c.id)}
                  onChange={(e) =>
                    setMarcados((m) => (e.target.checked ? [...m, c.id] : m.filter((x) => x !== c.id)))
                  }
                />
                {nombreDelCanal(c)}
              </label>
            ))}
          </div>
          {error && <p className="mt-3 text-sm text-destructive">{error}</p>}
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => setAbierto(false)}>
              Cancelar
            </Button>
            <Button type="button" onClick={guardar} disabled={pending}>
              {pending ? "Guardando..." : "Guardar"}
            </Button>
          </div>
        </Dialog>
      )}
    </>
  );
}
