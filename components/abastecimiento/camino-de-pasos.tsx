import Link from "next/link";

import { cn } from "@/lib/utils";

type Paso = "stock" | "abastecimiento" | "control" | "bodega";

const PASOS: {
  id: Paso;
  href: string;
  titulo: string;
  cuando: string;
  texto: string;
}[] = [
  {
    id: "stock",
    href: "/stock",
    titulo: "Stock",
    cuando: "Se hace una vez",
    texto:
      "Revisas lo que hay y lo que se gasta, y en el Maestro de insumos cómo se pide cada uno.",
  },
  {
    id: "abastecimiento",
    href: "/abastecimiento",
    titulo: "Abastecimiento",
    cuando: "Cada semana, cada sede",
    texto:
      "La sede revisa lo que le toca pedir, ajusta si hace falta y confirma.",
  },
  {
    id: "control",
    href: "/control",
    titulo: "Control",
    cuando: "Compras",
    texto: "Aprueba los pedidos por despacho y ve lo que pide todo el grupo.",
  },
  {
    id: "bodega",
    href: "/bodega",
    titulo: "Bodega",
    cuando: "Al despachar",
    texto: "Alista lo aprobado y registra lo que de verdad sale.",
  },
];

/** Lo que se hace en cada pantalla, dicho en una frase. */
const QUE_HAGO: Record<Paso, string> = {
  stock:
    "Revisa lo que hay y lo que se gasta en cada sede. Marca si la sede pide cada producto o si se cuenta a mano; los mínimos y máximos de los manuales y la frecuencia van en «Maestro de insumos».",
  abastecimiento:
    "Lo que tienes que pedir ya viene calculado en «Vas a pedir». Arriba sale solo lo que necesita tu atención; lo demás ya está listo. Cuando termines, pulsa «Confirmar pedido» en el resumen.",
  control:
    "Elige las sedes que salen juntas, decide las alertas y pulsa «Aprobar y pasar a bodega». Para devolver un pedido, ábrelo en «Todos los pedidos».",
  bodega:
    "Marca «Listo» en cada insumo que alistes. Donde la bodega no alcanza, escribe lo que sale para cada sede. Al final, «Registrar despacho».",
};

/**
 * El camino completo de Abastecimiento en cuatro pasos, con el actual marcado y
 * lo que se hace ahi. Va arriba de las cuatro pantallas para que nadie tenga que
 * adivinar por donde empezar ni que sigue (Al Carbon, octubre de 2026).
 */
export function CaminoDePasos({ actual }: { actual: Paso }) {
  return (
    <nav
      aria-label="Pasos de abastecimiento"
      className="space-y-3 rounded-xl border border-border bg-card p-3 sm:p-4"
    >
      <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {PASOS.map((p, i) => {
          const aqui = p.id === actual;
          return (
            // En el celular solo va el paso actual: los otros tres empujaban la tarea una pantalla abajo.
            <li key={p.id} className={aqui ? undefined : "hidden sm:block"}>
              <Link
                href={p.href}
                aria-current={aqui ? "page" : undefined}
                className={cn(
                  "flex h-full gap-3 rounded-lg border p-3 transition-colors",
                  aqui
                    ? "border-foreground bg-muted/60"
                    : "border-transparent bg-muted/30 hover:bg-muted/60",
                )}
              >
                <span
                  className={cn(
                    "flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                    aqui
                      ? "bg-foreground text-background"
                      : "bg-border text-foreground",
                  )}
                >
                  {i + 1}
                </span>
                <span className="min-w-0">
                  <span className="flex flex-wrap items-baseline gap-x-2">
                    <span className="text-sm font-medium">{p.titulo}</span>
                    <span className="text-xs text-muted-foreground">
                      {p.cuando}
                    </span>
                  </span>
                  <span className="mt-0.5 hidden text-xs text-muted-foreground sm:block">
                    {p.texto}
                  </span>
                  {aqui && (
                    <span className="mt-1 block text-xs font-medium">
                      Estás aquí
                      <span className="font-normal text-muted-foreground sm:hidden">
                        {" "}
                        · paso {i + 1} de {PASOS.length}
                      </span>
                    </span>
                  )}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
      <p className="text-sm">
        <span className="font-medium">¿Qué hago aquí? </span>
        <span className="text-muted-foreground">{QUE_HAGO[actual]}</span>
      </p>
    </nav>
  );
}
