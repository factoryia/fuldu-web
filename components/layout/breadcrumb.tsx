import Link from "next/link";
import { ChevronRight } from "lucide-react";

export interface BreadcrumbItem {
  label: string;
  /** Sin href es la pagina actual. */
  href?: string;
}

/**
 * Miga de pan de las subpaginas: dice donde esta uno y lleva de vuelta a la
 * seccion. Punto Hogar, 20 dic 2026: al entrar a Agentes > Chat de prueba sin
 * miga, Camilo penso que la configuracion de los agentes habia sido
 * reemplazada.
 */
export function Breadcrumb({ items }: { items: BreadcrumbItem[] }) {
  return (
    <nav aria-label="Miga de pan" className="mb-3">
      <ol className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
        {items.map((item, i) => (
          <li key={`${item.label}-${i}`} className="flex items-center gap-1.5">
            {i > 0 && <ChevronRight className="size-3.5 shrink-0" aria-hidden />}
            {item.href ? (
              <Link href={item.href} className="transition-colors hover:text-foreground hover:underline">
                {item.label}
              </Link>
            ) : (
              <span aria-current="page" className="font-medium text-foreground">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
