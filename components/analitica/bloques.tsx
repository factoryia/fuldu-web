import { ReintentarCarga } from "@/components/admin/reintentar-carga";

/** Una tarjeta de la analitica con su titulo y como se calcula. */
export function Bloque({
  titulo,
  descripcion,
  children,
  id,
}: {
  titulo: string;
  descripcion?: React.ReactNode;
  children: React.ReactNode;
  id?: string;
}) {
  return (
    <section id={id} className="rounded-xl border border-border bg-card p-4 sm:p-5">
      <h2 className="text-sm font-medium">{titulo}</h2>
      {descripcion && <p className="mt-0.5 text-xs text-muted-foreground">{descripcion}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

/** Una advertencia sobre los datos: desde cuando hay, que falta, que es parcial. */
export function Aviso({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-foreground">
      {children}
    </p>
  );
}

/** Lo que no cargo, con la forma de reintentar: el resto de la pantalla se queda. */
export function ErrorDeCarga({ que }: { que: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card px-4 py-4 text-sm text-muted-foreground">
      <span>No pudimos cargar {que} en este momento.</span>
      <ReintentarCarga />
    </div>
  );
}

/** Un listado vacio dentro de un bloque. */
export function Vacio({ children }: { children: React.ReactNode }) {
  return <p className="py-6 text-center text-sm text-muted-foreground">{children}</p>;
}
