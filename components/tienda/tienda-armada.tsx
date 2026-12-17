import { CarritoShell } from "@/components/tienda/carrito-shell";
import { PaginaRender } from "@/components/tienda/pagina-render";
import { tokens } from "@/components/tienda/motor";
import type { PaginaGuardada } from "@/lib/editor/tipos";
import type { SitioGuardado } from "@/lib/editor/sitio";
import type { Storefront } from "@/types";

/**
 * La pagina que el dueno armo en el editor, tal cual la ve un comprador.
 */
export function TiendaArmada({
  tienda,
  pagina,
  sitio,
}: {
  tienda: Storefront;
  pagina: PaginaGuardada;
  sitio?: SitioGuardado;
}) {
  return (
    <CarritoShell tienda={tienda}>
      <main
        className="min-h-screen"
        style={{ ...tokens(tienda), backgroundColor: "var(--fondo)", color: "var(--tinta)" }}
      >
        <PaginaRender pagina={pagina} tienda={tienda} sitio={sitio} />
      </main>
    </CarritoShell>
  );
}
