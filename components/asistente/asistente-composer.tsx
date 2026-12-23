"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  ArrowUp,
  CalendarDays,
  FolderOpen,
  Loader2,
  Mail,
  Paperclip,
  Plus,
  Search,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { BotonFoto } from "@/components/asistente/boton-foto";
import { COMPLEMENTOS, type ComplementoId } from "@/lib/complementos";
import { sugerenciasPara } from "@/lib/asistente/capacidades";
import { cn } from "@/lib/utils";

type Props = {
  valor: string;
  onChange: (v: string) => void;
  onEnviar: () => void;
  onFoto: (foto: File) => void;
  pensando: boolean;
  instalados: ComplementoId[];
  inputRef?: React.RefObject<HTMLTextAreaElement | null>;
};

function iconoSkill(titulo: string): LucideIcon {
  if (/drive/i.test(titulo)) return FolderOpen;
  if (/cita|calendario/i.test(titulo)) return CalendarDays;
  if (/buscar/i.test(titulo)) return Search;
  return Mail;
}

export function AsistenteComposer({
  valor,
  onChange,
  onEnviar,
  onFoto,
  pensando,
  instalados,
  inputRef,
}: Props) {
  const [abierto, setAbierto] = useState(false);
  const [filtro, setFiltro] = useState("");
  const [activo, setActivo] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const buscarRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const router = useRouter();
  const instaladosSet = new Set(instalados);

  const skills = useMemo(() => {
    return sugerenciasPara(instalados)
      .filter((s) => s.texto.trim().length > 0)
      .map((s) => ({
        id: s.titulo,
        titulo: s.titulo,
        detalle: s.detalle,
        prompt: s.texto,
        Icon: iconoSkill(s.titulo),
      }));
  }, [instalados]);

  const q = filtro.trim().toLowerCase();
  const skillsFiltrados = skills.filter(
    (s) => !q || s.titulo.toLowerCase().includes(q) || s.detalle.toLowerCase().includes(q),
  );
  const comps = COMPLEMENTOS.filter(
    (c) => !q || c.nombre.toLowerCase().includes(q) || c.detalle.toLowerCase().includes(q),
  );

  type Fila =
    | { kind: "skill"; id: string; titulo: string; detalle: string; prompt: string; Icon: LucideIcon }
    | {
        kind: "comp";
        id: string;
        titulo: string;
        detalle: string;
        href: string;
        logo: string;
        on: boolean;
      };

  const filas: Fila[] = [
    ...skillsFiltrados.map((s) => ({
      kind: "skill" as const,
      id: s.id,
      titulo: s.titulo,
      detalle: s.detalle,
      prompt: s.prompt,
      Icon: s.Icon,
    })),
    ...comps.map((c) => ({
      kind: "comp" as const,
      id: c.id,
      titulo: c.nombre,
      detalle: c.detalle,
      href: c.href,
      logo: c.logo,
      on: instaladosSet.has(c.id),
    })),
  ];

  useEffect(() => {
    if (!abierto) return;
    const onDoc = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) {
        setAbierto(false);
        setFiltro("");
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setAbierto(false);
        setFiltro("");
      }
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [abierto]);

  useEffect(() => {
    if (abierto) {
      setActivo(0);
      requestAnimationFrame(() => buscarRef.current?.focus());
    }
  }, [abierto]);

  useEffect(() => {
    setActivo(0);
  }, [filtro]);

  function abrir() {
    setAbierto((v) => !v);
    setFiltro("");
  }

  function elegirSkill(prompt: string) {
    setAbierto(false);
    setFiltro("");
    onChange(prompt);
    requestAnimationFrame(() => {
      inputRef?.current?.focus();
      const el = inputRef?.current;
      if (el) {
        const n = prompt.length;
        el.setSelectionRange(n, n);
      }
    });
  }

  function onKeyLista(e: React.KeyboardEvent) {
    if (!abierto || filas.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActivo((i) => (i + 1) % filas.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActivo((i) => (i - 1 + filas.length) % filas.length);
    } else if (e.key === "Enter") {
      const fila = filas[activo];
      if (!fila) return;
      e.preventDefault();
      if (fila.kind === "skill") {
        elegirSkill(fila.prompt);
      } else if (fila.on) {
        elegirSkill(`Usa ${fila.titulo}: `);
      } else {
        setAbierto(false);
        router.push(fila.href);
      }
    }
  }

  return (
    <div ref={rootRef} className="relative mx-auto w-full max-w-[720px]">
      {abierto && (
        <div
          role="listbox"
          id={listId}
          aria-label="Complementos y skills"
          className="absolute inset-x-0 bottom-[calc(100%+0.65rem)] z-30 overflow-hidden rounded-2xl border border-border bg-card text-foreground shadow-md"
        >
          <div className="border-b border-border px-3 py-2">
            <div className="flex items-center gap-2 rounded-lg bg-muted px-2.5 py-2">
              <Search className="size-3.5 shrink-0 text-muted-foreground" strokeWidth={1.75} aria-hidden />
              <input
                ref={buscarRef}
                value={filtro}
                onChange={(e) => setFiltro(e.target.value)}
                onKeyDown={onKeyLista}
                placeholder="Buscar complementos y skills..."
                className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-subtle"
                aria-autocomplete="list"
                aria-controls={listId}
              />
            </div>
          </div>

          <ul className="max-h-[min(22rem,50vh)] overflow-y-auto p-1.5">
            {filas.length === 0 && (
              <li className="px-3 py-6 text-center text-sm text-muted-foreground">Sin resultados</li>
            )}
            {filas.map((fila, i) => {
              const selected = i === activo;
              const clase = cn(
                "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors duration-150",
                selected ? "bg-accent" : "hover:bg-accent/70",
              );

              if (fila.kind === "skill") {
                const Icon = fila.Icon;
                return (
                  <li key={fila.id} role="option" aria-selected={selected}>
                    <button
                      type="button"
                      className={clase}
                      onMouseEnter={() => setActivo(i)}
                      onClick={() => elegirSkill(fila.prompt)}
                    >
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-background">
                        <Icon className="size-4 text-muted-foreground" strokeWidth={1.75} aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium">{fila.titulo}</span>
                        <span className="block text-xs text-muted-foreground">{fila.detalle}</span>
                      </span>
                    </button>
                  </li>
                );
              }

              return (
                <li key={fila.id} role="option" aria-selected={selected}>
                  {fila.on ? (
                    <button
                      type="button"
                      className={clase}
                      onMouseEnter={() => setActivo(i)}
                      onClick={() => elegirSkill(`Usa ${fila.titulo}: `)}
                    >
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-background">
                        <Image src={fila.logo} alt="" width={18} height={18} unoptimized />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium">{fila.titulo}</span>
                        <span className="block text-xs text-muted-foreground">{fila.detalle}</span>
                      </span>
                      <span className="shrink-0 rounded-md bg-[var(--sa-tag-green-bg,#dff4ed)] px-2 py-0.5 text-[11px] font-medium text-[var(--sa-tag-green-text,#24a984)]">
                        Conectado
                      </span>
                    </button>
                  ) : (
                    <Link href={fila.href} className={clase} onMouseEnter={() => setActivo(i)}>
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-background">
                        <Image src={fila.logo} alt="" width={18} height={18} unoptimized />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium">{fila.titulo}</span>
                        <span className="block text-xs text-muted-foreground">{fila.detalle}</span>
                      </span>
                      <span className="shrink-0 text-xs font-medium text-muted-foreground">Conectar</span>
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>

          <p className="border-t border-border px-4 py-2.5 text-xs text-muted-foreground">
            Skills según tus integraciones · complementos para conectar más
          </p>
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          onEnviar();
        }}
        className="flex items-end gap-2 rounded-3xl border border-foreground/10 bg-card px-2 py-[7px] shadow-[0_5px_14px_rgba(0,0,0,0.06)] focus-within:border-[#3988e5]/60"
      >
        <button
          type="button"
          onClick={abrir}
          aria-expanded={abierto}
          aria-controls={listId}
          aria-label="Abrir complementos"
          className={cn(
            "mb-0.5 flex size-9 shrink-0 items-center justify-center rounded-full border border-border bg-background transition-colors duration-150 hover:bg-accent sm:size-10",
            abierto && "bg-accent",
          )}
        >
          {abierto ? (
            <Paperclip className="size-4 rotate-45 sm:size-[18px]" strokeWidth={1.75} aria-hidden />
          ) : (
            <Plus className="size-4 sm:size-[18px]" strokeWidth={1.75} aria-hidden />
          )}
        </button>

        <textarea
          ref={inputRef}
          value={valor}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              onEnviar();
            }
          }}
          rows={1}
          placeholder="Pregúntame o pídeme algo…"
          aria-label="Mensaje para el asistente"
          className="max-h-32 min-h-10 flex-1 resize-none bg-transparent px-1 py-2.5 text-[15px] leading-snug text-foreground outline-none placeholder:text-subtle sm:px-2"
        />

        <BotonFoto onFoto={onFoto} disabled={pensando} className="mb-0.5" />

        <button
          type="submit"
          disabled={!valor.trim() || pensando}
          aria-label="Enviar"
          className="mb-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-[#3988e5] text-white transition-opacity duration-150 hover:opacity-90 disabled:opacity-35"
        >
          {pensando ? (
            <Loader2 className="size-4 animate-spin sm:size-[18px]" aria-hidden />
          ) : (
            <ArrowUp className="size-4 sm:size-[18px]" strokeWidth={1.75} aria-hidden />
          )}
        </button>
      </form>
    </div>
  );
}
