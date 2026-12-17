import { BLOQUES } from "@/lib/editor/bloques";
import type { PaginaGuardada } from "@/lib/editor/tipos";
import type { SitioGuardado } from "@/lib/editor/sitio";
import type { Storefront } from "@/types";

/**
 * Pinta una pagina armada en el editor. Lo usan el lienzo y la tienda publica.
 *
 * El mismo componente en los dos sitios a proposito: si el editor pintara con
 * un codigo y la tienda publica con otro, la pagina publicada dejaria de
 * parecerse a la que el dueno aprobo, y el fallo solo se veria desde fuera.
 *
 * Un bloque de un tipo que ya no existe se salta en vez de reventar: una
 * pagina vieja con un bloque retirado tiene que seguir abriendo.
 */
export function PaginaRender({
  pagina,
  tienda,
  sitio,
  vista = "tienda",
}: {
  pagina: PaginaGuardada;
  tienda: Storefront;
  sitio?: SitioGuardado;
  vista?: "editor" | "tienda";
}) {
  const root = (pagina.root?.props ?? {}) as Record<string, any>;
  const foto = root.fondo === "FOTO" ? String(root.fotoFondo?.imagenUrl ?? "") : "";
  const fondoPagina =
    root.fondo === "SUAVE"
      ? "var(--fondo-suave)"
      : root.fondo === "OSCURO"
        ? "#0b0d12"
        : undefined;

  return (
    <div className="relative min-h-full" style={fondoPagina ? { backgroundColor: fondoPagina } : undefined}>
      {foto ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={foto} alt="" className="pointer-events-none absolute inset-0 size-full object-cover" />
      ) : null}
      <div className={foto ? "relative" : undefined}>
        {pagina.content.map((bloque) => {
          const def = BLOQUES[bloque.type];
          if (!def) return null;
          return (
            <def.Render key={bloque.props.id} props={bloque.props} tienda={tienda} sitio={sitio} vista={vista} />
          );
        })}
      </div>
    </div>
  );
}
