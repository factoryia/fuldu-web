"use client";

import { useEffect, useState } from "react";
import { CheckCheck, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { InboxCheck } from "./inbox-check";

/**
 * Barra de seleccion de la bandeja.
 *
 * Sin seleccion, el checkbox no se queda solo: dice "Seleccionar". Con
 * seleccion, aparecen las acciones reales —marcar como leido y, si puede,
 * eliminar— para no dejar adivinar que hace la casilla.
 */
export function InboxSelectBar({
  selectedCount,
  allSelected,
  someSelected,
  unreadCount,
  unreadSelected,
  canDelete,
  pending,
  error,
  onToggleAll,
  onMarkSelected,
  onMarkAll,
  onDelete,
  onCancel,
}: {
  selectedCount: number;
  allSelected: boolean;
  someSelected: boolean;
  unreadCount: number;
  unreadSelected: number;
  canDelete: boolean;
  pending: boolean;
  error: string | null;
  onToggleAll: () => void;
  onMarkSelected: () => void;
  onMarkAll: () => void;
  onDelete: () => void;
  onCancel?: () => void;
}) {
  const [confirmando, setConfirmando] = useState(false);
  const haySeleccion = selectedCount > 0;

  useEffect(() => {
    if (!haySeleccion) setConfirmando(false);
  }, [haySeleccion]);

  return (
    <div
      className={
        haySeleccion && confirmando
          ? "mb-1 flex min-h-9 min-w-0 items-center gap-1 px-3 py-1"
          : "mb-1 flex min-h-9 min-w-0 items-center gap-1 px-3"
      }
    >
      <InboxCheck
        checked={allSelected}
        indeterminate={someSelected && !allSelected}
        onToggle={() => {
          setConfirmando(false);
          onToggleAll();
        }}
        aria-label={allSelected ? "Quitar seleccion" : "Seleccionar todos"}
      />

      {haySeleccion ? (
        confirmando ? (
          <>
            <span className="min-w-0 flex-1 truncate text-[13px] text-muted-foreground">
              Quitar {selectedCount} {selectedCount === 1 ? "conversacion" : "conversaciones"}?
            </span>
            <div className="flex shrink-0 items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="px-2"
                disabled={pending}
                onClick={() => setConfirmando(false)}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                className="px-2"
                loading={pending}
                onClick={onDelete}
                title="El correo se queda en tu buzon"
              >
                <Trash2 />
                Eliminar
              </Button>
            </div>
          </>
        ) : (
          <>
            <span className="min-w-0 flex-1 truncate text-[13px] tabular-nums text-muted-foreground">
              {selectedCount} {selectedCount === 1 ? "seleccionado" : "seleccionados"}
            </span>
            <div className="flex shrink-0 items-center">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="px-2"
                loading={pending}
                disabled={unreadSelected === 0}
                onClick={onMarkSelected}
                aria-label="Marcar como leido"
                title="Marcar como leido"
              >
                <CheckCheck />
                Leido
              </Button>
              {canDelete && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="px-2"
                  disabled={pending}
                  onClick={() => setConfirmando(true)}
                >
                  <Trash2 />
                  Eliminar
                </Button>
              )}
            </div>
          </>
        )
      ) : (
        <>
          <span className="min-w-0 flex-1 truncate text-[13px] text-muted-foreground">
            Seleccionar
          </span>
          {onCancel && (
            <Button type="button" variant="ghost" size="sm" className="shrink-0 px-2" onClick={onCancel}>
              Cancelar
            </Button>
          )}
          {unreadCount > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="shrink-0 px-2"
              loading={pending}
              onClick={onMarkAll}
              aria-label="Marcar todo como leido"
              title="Marcar todo como leido"
            >
              <CheckCheck />
              Leido
            </Button>
          )}
        </>
      )}

      {error && (
        <p className="max-w-[40%] truncate text-[12px] text-destructive" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
