import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { ProductModule } from "@/lib/modulos";

/**
 * El menu del celular ofrece una pantalla de modulo solo con el modulo
 * encendido Y el permiso de verla, igual que el rail de escritorio. Antes
 * miraba solo el modulo, y PQRS, Vacantes y Sedes no tenian permiso propio.
 */
vi.mock("next/navigation", () => ({
  usePathname: () => "/inicio",
  useSearchParams: () => new URLSearchParams(),
}));

const { NavLinks } = await import("./nav-links");

afterEach(cleanup);

const TODOS: ProductModule[] = [
  "PQRS",
  "VACANCIES",
  "BRANCHES",
  "RESERVATIONS",
  "EVENTS",
  "CATALOG",
  "AGENDA",
  "SUPPLY",
  "CAMPAIGNS",
  "FLEET",
];

function enlaces() {
  return screen.getAllByRole("link").map((a) => a.getAttribute("href"));
}

describe("NavLinks", () => {
  it("un asesor sin permisos de pantalla no ve ninguna pantalla de modulo", () => {
    render(<NavLinks role="AGENT" permissions={[]} modules={TODOS} />);

    const hrefs = enlaces();
    for (const ruta of ["/pqrs", "/vacantes", "/sedes", "/reservas", "/eventos", "/admin", "/agenda", "/stock", "/campanas", "/equipo", "/analitica", "/flota"]) {
      expect(hrefs).not.toContain(ruta);
    }
    expect(hrefs).toContain("/inicio");
  });

  it("con el permiso y el modulo encendido, si; con el permiso y el modulo apagado, no", () => {
    render(
      <NavLinks
        role="AGENT"
        permissions={["GET_PQRS", "GET_VACANTES", "GET_SEDES", "GET_RESERVAS", "GET_PRODUCTOS"]}
        modules={["PQRS", "VACANCIES", "BRANCHES", "RESERVATIONS"]}
      />,
    );

    const hrefs = enlaces();
    for (const ruta of ["/pqrs", "/vacantes", "/sedes", "/reservas"]) expect(hrefs).toContain(ruta);
    expect(hrefs).not.toContain("/admin");
  });

  it("Flota abre con cualquiera de sus permisos", () => {
    for (const permiso of ["GET_VEHICULOS", "GET_CONDUCTORES", "GET_CONTRATOS", "GET_PROGRAMACION", "GET_MIS_SERVICIOS"]) {
      render(<NavLinks role="AGENT" permissions={[permiso]} modules={["FLEET"]} />);
      expect(enlaces()).toContain("/flota");
      cleanup();
    }
  });

  it("el dueno ve todas las del negocio", () => {
    render(<NavLinks role="BUSINESS_OWNER" permissions={[]} modules={TODOS} />);

    const hrefs = enlaces();
    for (const ruta of ["/pqrs", "/vacantes", "/sedes", "/reservas", "/eventos", "/admin", "/agenda", "/stock", "/flota"]) {
      expect(hrefs).toContain(ruta);
    }
  });
});
