import { cn } from "@/lib/utils";

/**
 * El encabezado de cada seccion: etiqueta, titulo y una frase.
 *
 * Uno solo para toda la portada, para que todas las secciones tengan el mismo
 * ritmo -mismo tamano, mismo aire- y la pagina se lea como una pieza.
 */
export function Encabezado({
  etiqueta,
  titulo,
  texto,
  alineado = "centro",
  className,
}: {
  etiqueta: string;
  titulo: React.ReactNode;
  texto?: string;
  alineado?: "centro" | "izquierda";
  className?: string;
}) {
  const centro = alineado === "centro";
  return (
    <div className={cn(centro ? "mx-auto max-w-3xl text-center" : "max-w-2xl", className)}>
      <p
        data-reveal
        className="inline-flex items-center gap-2 rounded-full border border-[var(--mz-line)] bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.1em] text-[var(--mz-coral-ink)] shadow-[var(--mz-shadow-sm)]"
      >
        <span className="size-1.5 rounded-full bg-[var(--mz-coral)]" aria-hidden />
        {etiqueta}
      </p>
      <h2
        data-reveal
        className="mt-6 text-[clamp(2rem,4.6vw,3.4rem)] font-semibold leading-[1.04] tracking-[-0.04em] text-balance"
      >
        {titulo}
      </h2>
      {texto && (
        <p
          data-reveal
          className={cn(
            "mt-6 text-[clamp(1rem,1.6vw,1.15rem)] leading-relaxed text-[var(--mz-muted)]",
            centro && "mx-auto max-w-2xl text-balance",
          )}
        >
          {texto}
        </p>
      )}
    </div>
  );
}
