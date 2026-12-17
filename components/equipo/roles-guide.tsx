import { ROL_AYUDA } from "@/lib/roles";

/** El contrato: el dueno puede todo; el asesor depende del pack. */
export function RolesGuide() {
  return (
    <section className="grid gap-3 sm:grid-cols-2">
      <article className="rounded-xl border border-border bg-card p-4">
        <h2 className="text-sm font-medium">Dueno</h2>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          {ROL_AYUDA.BUSINESS_OWNER}
        </p>
      </article>
      <article className="rounded-xl border border-border bg-card p-4">
        <h2 className="text-sm font-medium">Asesor</h2>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          {ROL_AYUDA.AGENT}
        </p>
      </article>
    </section>
  );
}
