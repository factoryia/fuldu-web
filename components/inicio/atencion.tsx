import Link from "next/link";
import { AlertTriangle, ArrowRight, CheckCircle2, Info, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Algo que el dueno tiene que mirar hoy.
 *
 * @param nivel "alta" es que algo no funciona (un canal caido, el agente
 *              callado); "media" es que algo se va a acabar o falta terminar.
 */
export interface Aviso {
  id: string;
  nivel: "alta" | "media";
  titulo: string;
  texto: string;
  href: string;
  accion: string;
}

/**
 * Lo que necesita atencion, o la confirmacion de que no hay nada.
 *
 * Es la primera pieza del tablero porque es la unica pregunta que un dueno se
 * hace al entrar: "hay algo mal?". Si no hay nada, se dice en una linea y la
 * pagina sigue; una lista vacia con titulo grande seria ruido.
 */
export function Atencion({
  avisos,
  vacio = "Tus canales responden y el agente esta contestando.",
}: {
  avisos: Aviso[];
  /** Que se reviso para decir que todo esta en orden: lo que no se miro no se afirma. */
  vacio?: string;
}) {
  if (avisos.length === 0) {
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.05] px-4 py-2.5 dark:border-emerald-500/25 dark:bg-emerald-500/[0.08]">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="size-4" strokeWidth={1.9} aria-hidden />
        </span>
        <p className="text-[13px] leading-snug">
          <span className="font-semibold text-foreground">Todo en orden.</span>{" "}
          <span className="text-muted-foreground">{vacio}</span>
        </p>
      </div>
    );
  }

  return (
    <section aria-labelledby="atencion">
      <h2 id="atencion" className="mb-2.5 text-xs font-semibold uppercase tracking-[0.06em] text-muted-foreground">
        Necesita tu atencion
      </h2>
      <ul className="grid gap-3 md:grid-cols-2">
        {avisos.map((a) => (
          <li key={a.id}>
            <Link
              href={a.href}
              className={cn(
                "group flex h-full items-start gap-3 rounded-2xl border p-4 transition-all duration-150",
                a.nivel === "alta"
                  ? "border-destructive/30 bg-destructive/[0.04] hover:border-destructive/45 hover:bg-destructive/[0.07]"
                  : "border-[var(--warning)]/35 bg-[var(--warning)]/[0.06] hover:border-[var(--warning)]/55 hover:bg-[var(--warning)]/[0.1]",
              )}
            >
              <Icono nivel={a.nivel} />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-foreground">{a.titulo}</span>
                <span className="mt-0.5 block text-[13px] text-muted-foreground">{a.texto}</span>
                <span className="mt-2.5 inline-flex items-center gap-1 text-xs font-medium text-foreground">
                  {a.accion}
                  <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" aria-hidden />
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Icono({ nivel }: { nivel: Aviso["nivel"] }) {
  const I: LucideIcon = nivel === "alta" ? AlertTriangle : Info;
  return (
    <span
      className={cn(
        "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl",
        nivel === "alta" ? "bg-destructive/12 text-destructive" : "bg-[var(--warning)]/15 text-[var(--warning)]",
      )}
    >
      <I className="size-4" aria-hidden />
    </span>
  );
}
