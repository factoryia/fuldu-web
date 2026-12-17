import { cn } from "@/lib/utils";

/** Los pasos, en orden. El indice manda: es lo que pinta la barra. */
export const STEPS = [
  { slug: "negocio", label: "Tu negocio" },
  { slug: "rubro", label: "A que te dedicas" },
  { slug: "plan", label: "Plan" },
  { slug: "canal", label: "WhatsApp" },
  { slug: "listo", label: "Listo" },
] as const;

export type StepSlug = (typeof STEPS)[number]["slug"];

/**
 * Barra de progreso del asistente.
 *
 * Va encima de la card, no dentro: quien esta rellenando mira el formulario, y
 * el progreso es contexto, no contenido. Dice tambien "paso N de 5" en texto
 * porque una barra sola obliga a contar segmentos.
 */
export function OnboardingSteps({ current }: { current: StepSlug }) {
  const index = STEPS.findIndex((s) => s.slug === current);

  return (
    <div className="flex items-center gap-4 px-1">
      <span className="shrink-0 text-xs font-medium uppercase tracking-[0.14em] text-auth-subtle">
        Paso {index + 1} de {STEPS.length}
      </span>

      <div className="flex flex-1 gap-1.5" aria-hidden>
        {STEPS.map((step, i) => (
          <span
            key={step.slug}
            className={cn(
              "h-[3px] flex-1 rounded-full transition-colors",
              i <= index ? "bg-auth-brand" : "bg-auth-line",
            )}
          />
        ))}
      </div>
    </div>
  );
}
