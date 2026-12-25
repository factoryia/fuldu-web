"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CornerDownLeft, MessagesSquare, Search, Sparkles, type LucideIcon } from "lucide-react";

import { alAbrirBuscador, filtrarAcciones, preguntarADuu, type Accion } from "@/lib/buscador";
import { cn } from "@/lib/utils";

type Fila = { id: string; label: string; icon: LucideIcon; grupo: string; hacer: () => void };

/**
 * El buscador de acciones (Ctrl+K / Cmd+K): ir a cualquier pantalla, crear algo
 * o pedirselo a Duu sin soltar el teclado.
 *
 * Solo ofrece lo que le pasan, y quien lo pasa ya filtro por modulo y permiso:
 * aqui no se decide quien puede que.
 */
export function BuscadorDeAcciones({
  crear,
  pantallas,
  puedePreguntar,
  puedeBuscarChats,
}: {
  crear: readonly Accion[];
  pantallas: readonly Accion[];
  puedePreguntar: boolean;
  puedeBuscarChats: boolean;
}) {
  const [abierto, setAbierto] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.repeat) return;
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || e.key.toLowerCase() !== "k") return;
      e.preventDefault();
      // Con otro modal abierto no se pone encima: se perderia lo que hay a medias.
      setAbierto((a) => !a && !document.querySelector("dialog[open]"));
    };
    window.addEventListener("keydown", onKeyDown);
    const dejarDeOir = alAbrirBuscador(() => setAbierto(true));
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      dejarDeOir();
    };
  }, []);

  if (!abierto) return null;
  return (
    <Ventana
      crear={crear}
      pantallas={pantallas}
      puedePreguntar={puedePreguntar}
      puedeBuscarChats={puedeBuscarChats}
      cerrar={() => setAbierto(false)}
    />
  );
}

function Ventana({
  crear,
  pantallas,
  puedePreguntar,
  puedeBuscarChats,
  cerrar,
}: Parameters<typeof BuscadorDeAcciones>[0] & { cerrar: () => void }) {
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);
  const lista = useRef<HTMLDivElement>(null);
  const id = useId();
  const [texto, setTexto] = useState("");
  const [elegida, setElegida] = useState(0);

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  const filas = useMemo<Fila[]>(() => {
    const ir = (grupo: string) => (a: Accion): Fila => ({
      id: a.id,
      label: a.label,
      icon: a.icon,
      grupo,
      hacer: () => router.push(a.href),
    });
    const escrito = texto.trim();
    const salida = [
      ...filtrarAcciones(crear, texto).map(ir("Crear")),
      ...filtrarAcciones(pantallas, texto).map(ir("Ir a")),
    ];
    if (escrito && puedeBuscarChats) {
      salida.push({
        id: "chats",
        label: `Buscar "${escrito}" en los chats`,
        icon: MessagesSquare,
        grupo: "Buscar",
        hacer: () => router.push(`/inbox?q=${encodeURIComponent(escrito)}`),
      });
    }
    if (escrito && puedePreguntar) {
      salida.push({
        id: "duu",
        label: `Pedirle a Duu: "${escrito}"`,
        icon: Sparkles,
        grupo: "Duu",
        hacer: () => preguntarADuu(escrito),
      });
    }
    return salida;
  }, [crear, pantallas, texto, puedeBuscarChats, puedePreguntar, router]);

  const actual = Math.min(elegida, Math.max(filas.length - 1, 0));

  useEffect(() => {
    lista.current?.querySelector("[aria-selected='true']")?.scrollIntoView?.({ block: "nearest" });
  }, [actual]);

  function usar(fila: Fila | undefined) {
    if (!fila) return;
    cerrar();
    fila.hacer();
  }

  return (
    <dialog
      ref={ref}
      aria-label="Buscar o pedir algo"
      onClick={(e) => {
        if (e.target === e.currentTarget) cerrar();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          cerrar();
        } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          if (filas.length === 0) return;
          const paso = e.key === "ArrowDown" ? 1 : -1;
          setElegida((actual + paso + filas.length) % filas.length);
        } else if (e.key === "Enter" && !e.nativeEvent.isComposing) {
          e.preventDefault();
          usar(filas[actual]);
        }
      }}
      className="mx-auto mt-[12vh] w-[min(94vw,36rem)] overflow-hidden rounded-2xl border border-border bg-card p-0 text-foreground shadow-2xl backdrop:bg-black/40"
    >
      <div className="flex items-center gap-3 border-b border-border px-4">
        <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        <input
          autoFocus
          role="combobox"
          aria-expanded
          aria-controls={`${id}-lista`}
          aria-activedescendant={filas.length > 0 ? `${id}-${actual}` : undefined}
          aria-label="Buscar o pedir algo"
          value={texto}
          onChange={(e) => {
            setTexto(e.target.value);
            setElegida(0);
          }}
          placeholder={puedePreguntar ? "Busca una pantalla o pídele algo a Duu…" : "Busca una pantalla…"}
          className="h-13 min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted-foreground"
        />
        <kbd className="rounded border border-border px-1.5 py-0.5 font-sans text-[11px] text-muted-foreground">Esc</kbd>
      </div>

      <div ref={lista} id={`${id}-lista`} role="listbox" aria-label="Resultados" className="max-h-[50vh] overflow-y-auto p-2">
        {filas.length === 0 && (
          <p className="px-3 py-8 text-center text-sm text-muted-foreground">Nada con ese nombre.</p>
        )}
        {filas.map((fila, i) => (
          <div key={fila.id} role="presentation">
            {fila.grupo !== filas[i - 1]?.grupo && (
              <p role="presentation" className="px-3 pb-1 pt-2 text-xs text-muted-foreground">
                {fila.grupo}
              </p>
            )}
            <div
              id={`${id}-${i}`}
              role="option"
              aria-selected={i === actual}
              onMouseMove={() => i !== actual && setElegida(i)}
              onClick={() => usar(fila)}
              className={cn(
                "flex h-10 cursor-pointer items-center gap-3 rounded-lg px-3 text-sm",
                i === actual && "bg-foreground/[0.07]",
              )}
            >
              <fila.icon className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.6} aria-hidden />
              <span className="min-w-0 flex-1 truncate">{fila.label}</span>
              {i === actual && <CornerDownLeft className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />}
            </div>
          </div>
        ))}
      </div>
    </dialog>
  );
}
