import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("not found");
  },
}));

import { ADMIN_NAV } from "@/lib/admin/nav";
import MarketingLayout from "./layout";

/** La maqueta de Marketing (sin backend) no se ofrece ni se abre por URL. */
describe("Marketing del panel oculto", () => {
  it("no aparece en el menu del panel", () => {
    const rutas = ADMIN_NAV.flatMap((s) => s.items.flatMap((i) => [i.href, ...(i.children ?? []).map((c) => c.href)]));
    expect(rutas.some((r) => r.startsWith("/admin/marketing"))).toBe(false);
  });

  it("la URL directa responde 404 para todo el segmento", () => {
    expect(() => MarketingLayout()).toThrow("not found");
  });

  it("los modulos operativos siguen en el menu", () => {
    const rutas = ADMIN_NAV.flatMap((s) => s.items.flatMap((i) => [i.href, ...(i.children ?? []).map((c) => c.href)]));
    expect(rutas).toEqual(expect.arrayContaining(["/admin/promociones", "/admin/colecciones", "/admin/clientes"]));
  });
});
