import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import {
  AdminPaginaSkeleton,
  InicioSkeleton,
  InventarioSkeleton,
  ProductoDetalleSkeleton,
  ProductoFormularioSkeleton,
  ProductosSkeleton,
} from "./admin-skeletons";

afterEach(cleanup);

describe("esqueletos de la Tienda", () => {
  it.each([
    ["Inicio", InicioSkeleton, "Cargando el resumen de tu tienda"],
    ["generico", AdminPaginaSkeleton, "Cargando la pantalla"],
    ["Productos", ProductosSkeleton, "Cargando productos"],
    ["Inventario", InventarioSkeleton, "Cargando inventario"],
    ["detalle", ProductoDetalleSkeleton, "Cargando el producto"],
    ["formulario", ProductoFormularioSkeleton, "Cargando el formulario"],
  ])("%s: un lector de pantalla oye que esta cargando y no lee las cajas grises", (_, Esqueleto, etiqueta) => {
    render(<Esqueleto />);

    const region = screen.getByRole("status");
    expect(region.getAttribute("aria-busy")).toBe("true");
    expect(region.textContent).toBe(etiqueta);
    expect(region.querySelector("[aria-hidden]")).toBeTruthy();
  });

  it("Productos imita la tabla real: 6 filas con foto, como la primera pagina", () => {
    const { container } = render(<ProductosSkeleton />);

    expect(container.querySelectorAll(".h-14")).toHaveLength(6);
    expect(container.querySelectorAll(".size-10")).toHaveLength(6);
  });
});
