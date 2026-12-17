"use client";

import { useState } from "react";
import { Check, Loader2, Pencil, Plus, X } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Brain } from "lucide-react";
import { aprobar, corregir, descartar, proponer } from "@/lib/actions/aprendizajes";
import { toast } from "@/lib/toast";
import type { Learning } from "@/types";

/**
 * La cola de lo que el agente podria aprender.
 *
 * <h3>Aprobar es el unico boton que llega a un cliente</h3>
 *
 * Proponer y corregir no cambian nada de lo que el agente sabe. Al aprobar se
 * crea una nota del conocimiento y desde ese momento el agente la usa para
 * contestarle a gente real. Por eso aprobar pide confirmacion y los otros no:
 * un boton que pide confirmacion para todo deja de leerse.
 */
export function ColaDeAprendizaje({
  businessId,
  iniciales,
}: {
  businessId: string;
  iniciales: Learning[];
}) {
  const [cola, setCola] = useState(iniciales);
  const [nuevo, setNuevo] = useState("");
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [editando, setEditando] = useState<string | null>(null);
  const [borrador, setBorrador] = useState("");
  const [confirmando, setConfirmando] = useState<string | null>(null);

  const pendientes = cola.filter((a) => a.status === "PENDING");

  async function agregar(e: React.FormEvent) {
    e.preventDefault();
    if (!nuevo.trim() || ocupado) return;

    setOcupado("nuevo");
    try {
      const r = await proponer(businessId, nuevo);
      if (r.error) return toast.error(r.error);
      if (r.aprendizaje) {
        // El servidor devuelve el que ya estaba si el texto se repite, asi que
        // se reemplaza por id en vez de anadir siempre.
        setCola((c) => [r.aprendizaje!, ...c.filter((a) => a.id !== r.aprendizaje!.id)]);
        setNuevo("");
      }
    } finally {
      setOcupado(null);
    }
  }

  async function accion(
    id: string,
    fn: () => Promise<{ error?: string; aprendizaje?: Learning }>,
    exito: string,
  ) {
    setOcupado(id);
    try {
      const r = await fn();
      if (r.error) return toast.error(r.error);
      if (r.aprendizaje) {
        setCola((c) => c.map((a) => (a.id === id ? r.aprendizaje! : a)));
        toast.success(exito);
      }
    } finally {
      setOcupado(null);
      setConfirmando(null);
      setEditando(null);
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={agregar} className="space-y-2">
        <label htmlFor="nuevo" className="text-sm font-medium">
          Ensenale algo
        </label>
        <textarea
          id="nuevo"
          value={nuevo}
          onChange={(e) => setNuevo(e.target.value)}
          rows={3}
          maxLength={2000}
          placeholder="El envio a Cali cuesta 12.000 y tarda 2 dias habiles."
          className="w-full resize-y rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        <div className="flex items-center justify-between gap-4">
          <p className="text-xs text-muted-foreground">
            Una cosa por vez, en una frase que se entienda sola. No pegues la
            conversacion: el agente aprenderia tambien las respuestas malas y se
            llevaria los datos del cliente.
          </p>
          <Button type="submit" size="sm" disabled={!nuevo.trim() || ocupado === "nuevo"}>
            {ocupado === "nuevo" ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <Plus className="size-4" aria-hidden />
            )}
            Proponer
          </Button>
        </div>
      </form>

      <div>
        <h2 className="text-sm font-medium">
          Por revisar{" "}
          <span className="font-normal text-muted-foreground">({pendientes.length})</span>
        </h2>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Nada de esto lo sabe el agente todavia.
        </p>
      </div>

      {pendientes.length === 0 ? (
        <EmptyState
          icon={Brain}
          title="No hay nada por revisar"
          description="Lo que propongas aparece aqui antes de que el agente lo use."
        />
      ) : (
        <ul className="space-y-2">
          {pendientes.map((a) => (
            <li key={a.id} className="rounded-xl border border-border p-3">
              {editando === a.id ? (
                <div className="space-y-2">
                  <textarea
                    value={borrador}
                    onChange={(e) => setBorrador(e.target.value)}
                    rows={3}
                    maxLength={2000}
                    className="w-full resize-y rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      disabled={!borrador.trim() || ocupado === a.id}
                      onClick={() => accion(a.id, () => corregir(businessId, a.id, borrador), "Corregido.")}
                    >
                      Guardar
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setEditando(null)}>
                      Cancelar
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  <p className="text-sm">{a.text}</p>

                  {a.conversationId && (
                    <Link
                      href={`/inbox/${a.conversationId}`}
                      className="mt-1.5 inline-block text-xs text-muted-foreground underline underline-offset-2"
                    >
                      Ver la conversacion de la que salio
                    </Link>
                  )}

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {confirmando === a.id ? (
                      <>
                        <span className="text-xs text-muted-foreground">
                          A partir de aqui el agente se lo dice a los clientes
                        </span>
                        <Button
                          size="sm"
                          disabled={ocupado === a.id}
                          onClick={() => accion(a.id, () => aprobar(businessId, a.id), "Aprendido.")}
                        >
                          {ocupado === a.id && <Loader2 className="size-4 animate-spin" aria-hidden />}
                          Si, aprobar
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setConfirmando(null)}>
                          No
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button size="sm" onClick={() => setConfirmando(a.id)}>
                          <Check className="size-4" aria-hidden />
                          Aprobar
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setEditando(a.id);
                            setBorrador(a.text);
                          }}
                        >
                          <Pencil className="size-4" aria-hidden />
                          Corregir
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={ocupado === a.id}
                          onClick={() => accion(a.id, () => descartar(businessId, a.id), "Descartado.")}
                        >
                          <X className="size-4" aria-hidden />
                          Descartar
                        </Button>
                      </>
                    )}
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
