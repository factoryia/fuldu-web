import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { FichaTabs, rutaDe, vistaDe } from "./ficha-tabs";

afterEach(cleanup);

describe("las pestanas de la ficha del negocio", () => {
  it("Herramientas de agentes es una pestana propia, aparte de la del Asistente", () => {
    render(<FichaTabs businessId="b1" activa="herramientas-agentes" />);

    const agentes = screen.getByRole("tab", { name: "Herramientas de agentes" });
    const asistente = screen.getByRole("tab", { name: "Asistente" });
    expect(agentes.getAttribute("href")).toBe("/negocios/b1?vista=herramientas-agentes");
    expect(agentes.getAttribute("aria-selected")).toBe("true");
    expect(asistente.getAttribute("href")).toBe("/negocios/b1?vista=herramientas");
    expect(asistente.getAttribute("aria-selected")).toBe("false");
    // Y la de los agentes del negocio, aparte de las dos (fase 4).
    expect(screen.getByRole("tab", { name: "Agentes" }).getAttribute("href")).toBe("/negocios/b1?vista=agentes");
  });

  it("la URL abre la pestana, y lo que no existe cae en General", () => {
    expect(vistaDe("herramientas-agentes")).toBe("herramientas-agentes");
    expect(vistaDe("herramientas")).toBe("herramientas");
    expect(vistaDe("inventada")).toBe("general");
    expect(rutaDe("b1", "herramientas-agentes")).toBe("/negocios/b1?vista=herramientas-agentes");
  });
});
