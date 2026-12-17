import { describe, expect, it } from "vitest";
import { normalizar, sinContenidoReal } from "@/lib/editor/pagina";
import type { PaginaGuardada } from "@/lib/editor/tipos";

const pagina = (content: { type: string; props: Record<string, unknown> }[]) =>
  normalizar({ root: { props: {} }, content, zones: {} } as unknown as PaginaGuardada);

describe("la tienda publica con un diseno guardado", () => {
  it("solo menu y un bloque de HTML vacio no es contenido: se muestra el catalogo", () => {
    expect(sinContenidoReal(pagina([
      { type: "Navbar", props: { id: "n" } },
      { type: "HtmlLibre", props: { id: "h", html: "  " } },
      { type: "Imagen", props: { id: "i" } },
      { type: "Video", props: { id: "v", url: "" } },
      { type: "Footer", props: { id: "f" } },
    ]))).toBe(true);
  });

  it("con HTML, foto o cualquier otro bloque si es contenido", () => {
    expect(sinContenidoReal(pagina([{ type: "HtmlLibre", props: { id: "h", html: "<h1>Hola</h1>" } }]))).toBe(false);
    expect(sinContenidoReal(pagina([{ type: "Hero", props: { id: "x" } }]))).toBe(false);
  });
});
