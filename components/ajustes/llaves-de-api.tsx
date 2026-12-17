"use client";

import { useState } from "react";
import { Check, Copy, KeyRound, Loader2, Plus, ShieldOff, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { crearLlave, eliminarLlave, revocarLlave } from "@/lib/actions/api-keys";
import { toast } from "@/lib/toast";
import type { ApiKey } from "@/types";

/**
 * Las llaves con las que un programa entra a este negocio.
 *
 * <h3>El secreto se ensena una vez</h3>
 *
 * El servidor solo guarda su hash, asi que no hay forma de volver a mostrarlo.
 * Eso no es una limitacion que haya que disimular: es lo que hace que una
 * copia de la base de datos no sea un llavero. La pantalla lo dice antes de
 * que el dueno cierre el aviso, porque el error caro es cerrarlo sin copiar y
 * no entender por que ya no aparece.
 */
export function LlavesDeApi({
  businessId,
  iniciales,
}: {
  businessId: string;
  iniciales: ApiKey[];
}) {
  const [llaves, setLlaves] = useState(iniciales);
  const [nombre, setNombre] = useState("");
  const [creando, setCreando] = useState(false);
  const [revocando, setRevocando] = useState<string | null>(null);
  const [eliminando, setEliminando] = useState<string | null>(null);
  const [confirmando, setConfirmando] = useState<string | null>(null);
  const [secreto, setSecreto] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);

  async function crear(e: React.FormEvent) {
    e.preventDefault();
    if (!nombre.trim() || creando) return;

    setCreando(true);
    try {
      const r = await crearLlave(businessId, nombre);
      if (r.error) {
        toast.error(r.error);
        return;
      }
      if (r.creada) {
        setLlaves((lista) => [r.creada!.key, ...lista]);
        setSecreto(r.creada.secret);
        setCopiado(false);
        setNombre("");
      }
    } finally {
      setCreando(false);
    }
  }

  async function revocar(id: string) {
    setRevocando(id);
    try {
      const r = await revocarLlave(businessId, id);
      if (r.error) {
        toast.error(r.error);
        return;
      }
      // Revocar no borra la fila: se reemplaza por la version revocada. Una
      // llave que desaparece de la lista no deja saber que existio, y despues
      // de un incidente eso es justo lo que hace falta.
      if (r.llave) setLlaves((lista) => lista.map((k) => (k.id === id ? r.llave! : k)));
      setConfirmando(null);
      toast.success("Llave revocada. El acceso murio al instante.");
    } finally {
      setRevocando(null);
    }
  }

  async function eliminar(id: string) {
    setEliminando(id);
    try {
      const r = await eliminarLlave(businessId, id);
      if (r.error) {
        toast.error(r.error);
        return;
      }
      setLlaves((lista) => lista.filter((k) => k.id !== id));
      toast.success("Llave eliminada de la lista.");
    } finally {
      setEliminando(null);
    }
  }

  async function copiar() {
    if (!secreto) return;
    try {
      await navigator.clipboard.writeText(secreto);
      setCopiado(true);
    } catch {
      // Sin permiso de portapapeles no se puede copiar por nosotros, pero el
      // secreto esta en pantalla y se puede seleccionar a mano. Callarse aqui
      // es mejor que un error que sugiere que la llave no sirve.
      setCopiado(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* El secreto NO se avisa por toast: un toast se va solo, y esto hay que
          copiarlo antes de que desaparezca para siempre. Los errores si, que
          es lo que se pidio. */}
      {secreto && (
        <div className="rounded-xl border border-foreground/20 bg-accent p-4">
          <p className="text-sm font-medium">Copia la llave ahora</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Es la unica vez que se muestra. No la guardamos en claro, asi que no
            se puede volver a ver: si la pierdes, hay que crear otra.
          </p>

          <div className="mt-3 flex items-center gap-2">
            <code className="min-w-0 flex-1 overflow-x-auto rounded-lg border border-border bg-background px-3 py-2 font-mono text-xs">
              {secreto}
            </code>
            <Button type="button" variant="outline" size="sm" onClick={copiar}>
              {copiado ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
              {copiado ? "Copiada" : "Copiar"}
            </Button>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="mt-3"
            onClick={() => setSecreto(null)}
          >
            Ya la copie
          </Button>
        </div>
      )}

      <form onSubmit={crear} className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1 space-y-1.5">
          <label htmlFor="nombre-llave" className="text-sm font-medium">
            Nombre de la llave
          </label>
          <input
            id="nombre-llave"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="openClaw de Santiago"
            maxLength={80}
            className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <p className="text-xs text-muted-foreground">
            Para saber cual es al mirarlas. Ponle donde va a vivir, no &quot;llave 3&quot;.
          </p>
        </div>
        <Button type="submit" disabled={!nombre.trim() || creando}>
          {creando ? (
            <Loader2 className="size-4 animate-spin" aria-hidden />
          ) : (
            <Plus className="size-4" aria-hidden />
          )}
          Crear llave
        </Button>
      </form>

      {llaves.length === 0 ? (
        <EmptyState
          icon={KeyRound}
          title="Sin llaves"
          description="Crea una para conectar un programa a este negocio, como el servidor MCP."
        />
      ) : (
        <ul className="space-y-2">
          {llaves.map((k) => (
            <li
              key={k.id}
              className="flex items-start justify-between gap-3 rounded-lg border border-border px-3 py-3"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">
                  {k.name}
                  {!k.active && (
                    <span className="ml-2 text-xs font-normal text-muted-foreground">
                      revocada
                    </span>
                  )}
                </p>
                <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                  {k.prefix}…
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {k.lastUsedAt
                    ? `Ultimo uso: ${fecha(k.lastUsedAt)}`
                    : "Todavia no se ha usado"}
                </p>
              </div>

              {k.active ? (
                confirmando === k.id ? (
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-xs text-muted-foreground">
                      Se corta al instante
                    </span>
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      onClick={() => revocar(k.id)}
                      disabled={revocando === k.id}
                    >
                      {revocando === k.id ? (
                        <Loader2 className="size-4 animate-spin" aria-hidden />
                      ) : null}
                      Revocar
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setConfirmando(null)}
                    >
                      No
                    </Button>
                  </div>
                ) : (
                  // Dos pasos a proposito: revocar no se deshace, y quien lo
                  // pulsa sin querer deja fuera al programa que lo estaba
                  // usando sin enterarse de por que.
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="shrink-0"
                    onClick={() => setConfirmando(k.id)}
                  >
                    <ShieldOff className="size-4" aria-hidden />
                    Revocar
                  </Button>
                )
              ) : (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="shrink-0"
                  onClick={() => eliminar(k.id)}
                  disabled={eliminando === k.id}
                  aria-label={`Eliminar ${k.name}`}
                >
                  {eliminando === k.id ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden />
                  ) : (
                    <Trash2 className="size-4" aria-hidden />
                  )}
                  Eliminar
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function fecha(iso: string): string {
  return new Date(iso).toLocaleString("es-CO", {
    day: "2-digit",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}
