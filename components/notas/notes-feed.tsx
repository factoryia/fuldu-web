"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, NotebookPen, Search, Sparkles } from "lucide-react";

import { cn } from "@/lib/utils";
import { relativeTime } from "@/lib/format";
import { AvatarContacto } from "@/components/inbox/avatar-contacto";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import type { NoteEntry, Tag } from "@/types";

/** Un dia por pastilla: "Hoy", "Ayer" o la fecha corta. */
function diaDe(iso: string) {
  const fecha = new Date(iso);
  const hoy = new Date();
  const ayer = new Date(hoy);
  ayer.setDate(hoy.getDate() - 1);

  const mismoDia = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

  if (mismoDia(fecha, hoy)) return "Hoy";
  if (mismoDia(fecha, ayer)) return "Ayer";
  return fecha.toLocaleDateString("es-CO", { day: "numeric", month: "long" });
}

/** La fecha larga, para el titulo de una ficha. */
function fechaLarga(iso: string) {
  return new Date(iso).toLocaleDateString("es-CO", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function autorDe(n: NoteEntry, teamNames: Record<string, string>) {
  if (n.authorType === "AI") return "Asistente";
  if (n.authorId && teamNames[n.authorId]) return teamNames[n.authorId];
  if (n.authorType === "HUMAN") return "Alguien del equipo";
  return null;
}

/**
 * Si esta nota trae la lectura del agente.
 *
 * Solo el motivo la convierte en ficha. Las etiquetas viajan en todas las
 * notas -son estado del hilo- y por si solas no hacen que haya nada que
 * contar: una nota que escribio un asesor a mano se pinta como siempre
 * aunque su conversacion tenga diez etiquetas.
 */
function esFicha(n: NoteEntry) {
  return Boolean(n.reason);
}

function Etiquetas({ titulo, tags }: { titulo: string; tags: Tag[] }) {
  if (tags.length === 0) return null;
  return (
    <div>
      <p className="text-xs font-medium text-muted-foreground">{titulo}</p>
      <ul className="mt-1 flex flex-wrap gap-1.5">
        {tags.map((t) => (
          <li
            key={t.id}
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-2 py-0.5 text-xs"
          >
            <span
              className="size-2 shrink-0 rounded-full"
              style={{ backgroundColor: t.color }}
              aria-hidden
            />
            {t.name}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Apartado({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs font-medium text-muted-foreground">{titulo}</p>
      <div className="mt-0.5 text-sm">{children}</div>
    </div>
  );
}

/**
 * La ficha de un prospecto: quien es, que se le vio y que se puede hacer.
 *
 * Las dos listas de etiquetas van separadas y no en una sola fila mezclada, y
 * es lo unico de esta tarjeta que no es cosmetico: una etiqueta que puso una
 * persona es un hecho comprobado y una que puso el modelo es una sospecha con
 * buena pinta. Juntarlas obliga a quien llama a tratarlas igual.
 */
function FichaDeProspecto({ n }: { n: NoteEntry }) {
  const tags = n.tags ?? [];
  const deLaIa = tags.filter((t) => t.source === "AI");
  const delUsuario = tags.filter((t) => t.source === "USER");
  // La que puso el sistema al registrar una simulacion (etiqueta reservada).
  const delSistema = tags.filter((t) => t.source === "SYSTEM");
  // Marcas anteriores a que se guardara el origen. No se meten en ninguna de
  // las dos listas: no consta quien las puso, y suponerlo es inventar.
  const sinOrigen = tags.filter((t) => !t.source);

  return (
    <div className="space-y-3">
      <Etiquetas titulo="Etiquetas asignadas por la IA" tags={deLaIa} />
      <Etiquetas titulo="Etiquetas asignadas por el usuario" tags={delUsuario} />
      <Etiquetas titulo="Etiquetas asignadas por el sistema" tags={delSistema} />
      <Etiquetas titulo="Etiquetas sin origen registrado" tags={sinOrigen} />

      <Apartado titulo="Motivo">
        <p className="whitespace-pre-wrap leading-relaxed">{n.reason}</p>
      </Apartado>

      <Apartado titulo="Dinero disponible del cliente">
        {/* El servidor ya lo redacta, incluido el "No lo dijo". Aqui no se
            calcula ni se rellena nada: un cero inventado en esta linea es lo
            que haria que alguien descarte a un cliente que nunca dijo nada. */}
        <p className={cn(!n.amount && "text-muted-foreground")}>
          {n.amount ?? "No lo dijo"}
        </p>
      </Apartado>

      {(n.actions?.length ?? 0) > 0 && (
        <Apartado titulo="Acciones posibles">
          <ul className="list-disc space-y-0.5 pl-4">
            {n.actions?.map((a) => (
              <li key={a} className="leading-relaxed">
                {a}
              </li>
            ))}
          </ul>
        </Apartado>
      )}
    </div>
  );
}

/**
 * El feed de notas internas, como en la app: en la lista, quien, cuando y dos
 * lineas; la nota completa (motivo, dinero, acciones) se abre al tocarla y
 * desde ahi se va al chat.
 *
 * <b>El buscador es de esta pagina y lo dice.</b> Lo que recorta de verdad la
 * lista son los filtros de arriba, que se resuelven en el servidor sobre todas
 * las notas del negocio; esto es para encontrar una palabra entre las que ya
 * estan delante. Llamarlo "buscar notas" a secas prometeria buscar en todas.
 */
export function NotesFeed({
  notes,
  teamNames,
}: {
  notes: NoteEntry[];
  teamNames: Record<string, string>;
}) {
  const [q, setQ] = useState("");
  const [abierta, setAbierta] = useState<NoteEntry | null>(null);
  const termino = q.trim().toLowerCase();

  const visibles = useMemo(() => {
    if (!termino) return notes;
    return notes.filter((n) => {
      const autor = autorDe(n, teamNames)?.toLowerCase() ?? "";
      return (
        n.content.toLowerCase().includes(termino) ||
        n.conversationName.toLowerCase().includes(termino) ||
        autor.includes(termino) ||
        // El motivo y las etiquetas tambien: en una ficha son lo que se lee, y
        // buscar "pension" tendria que encontrarla aunque no este en el texto.
        (n.reason?.toLowerCase().includes(termino) ?? false) ||
        (n.tags ?? []).some((t) => t.name.toLowerCase().includes(termino))
      );
    });
  }, [notes, termino, teamNames]);

  const porDia = useMemo(() => {
    const grupos = new Map<string, NoteEntry[]>();
    for (const n of visibles) {
      const dia = diaDe(n.createdAt);
      grupos.set(dia, [...(grupos.get(dia) ?? []), n]);
    }
    return grupos;
  }, [visibles]);

  return (
    <div className="space-y-6">
      <div className="relative max-w-md">
        <Search
          className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <label htmlFor="notas-q" className="sr-only">
          Buscar en las notas de esta pagina
        </label>
        <Input
          id="notas-q"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar en esta pagina"
          className="h-11 rounded-xl bg-muted pl-10 shadow-none"
        />
      </div>

      {visibles.length === 0 ? (
        <EmptyState
          icon={NotebookPen}
          title="Sin coincidencias"
          description={`Ninguna nota coincide con "${q.trim()}".`}
        />
      ) : (
        <div className="space-y-8">
          {Array.from(porDia.entries()).map(([dia, delDia]) => (
            <section key={dia}>
              <h2 className="mb-3 text-sm font-medium">{dia}</h2>
              <ul className="overflow-hidden rounded-xl border border-border bg-card">
                {delDia.map((n, i) => {
                  const autor = autorDe(n, teamNames);
                  return (
                    <li key={n.id} className={cn(i > 0 && "border-t border-border")}>
                      <button
                        type="button"
                        onClick={() => setAbierta(n)}
                        className="group flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors hover:bg-accent/50 focus-visible:bg-accent/50 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--ring)]"
                      >
                        <AvatarContacto name={n.conversationName} size={36} />
                        <span className="min-w-0 flex-1">
                          <span className="flex items-baseline justify-between gap-3">
                            <span className="truncate text-sm font-medium">{n.conversationName}</span>
                            <time dateTime={n.createdAt} className="shrink-0 text-[11px] text-muted-foreground">
                              {relativeTime(n.createdAt)}
                            </time>
                          </span>
                          <span className="mt-0.5 line-clamp-2 text-[13px]">{n.reason ?? n.content}</span>
                          <span className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-muted-foreground">
                            <span className="inline-flex items-center gap-1">
                              {n.authorType === "AI" && <Sparkles className="size-3" aria-hidden />}
                              {autor ?? "Nota"}
                            </span>
                            {(n.tags ?? []).map((t) => (
                              <span key={t.id} className="inline-flex items-center gap-1">
                                <span className="size-2 rounded-full" style={{ backgroundColor: t.color }} aria-hidden />
                                {t.name}
                              </span>
                            ))}
                          </span>
                        </span>
                        <ChevronRight className="mt-2 size-3.5 shrink-0 text-muted-foreground" aria-hidden />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}

      {abierta && (
        <Dialog
          title={abierta.conversationName}
          description={`${autorDe(abierta, teamNames) ?? "Nota"} · ${fechaLarga(abierta.createdAt)}`}
          onClose={() => setAbierta(null)}
        >
          {esFicha(abierta) ? (
            <FichaDeProspecto n={abierta} />
          ) : (
            <p className="whitespace-pre-wrap text-sm leading-relaxed">{abierta.content}</p>
          )}
          <Link
            href={`/inbox/${abierta.conversationId}`}
            className="mt-5 inline-flex h-9 items-center rounded-full bg-primary-solid px-4 text-[13px] font-semibold text-primary-foreground"
          >
            Ir al chat
          </Link>
        </Dialog>
      )}
    </div>
  );
}
