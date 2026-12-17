import { readFileSync } from "node:fs";
import { join } from "node:path";

import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Branch } from "@/types";

// Las acciones son de servidor: aqui se prueba lo que la pantalla les manda,
// no el viaje al backend.
const guardar = vi.fn();
const borrar = vi.fn();
const importar = vi.fn();
vi.mock("@/lib/actions/sedes", () => ({
  saveBranchAction: (...args: unknown[]) => guardar(...args),
  deleteBranchAction: (...args: unknown[]) => borrar(...args),
  importBranchesAction: (...args: unknown[]) => importar(...args),
}));

const { SedesManager } = await import("./sedes-manager");

const NEGOCIO = "b0000000-0000-0000-0000-000000000001";

function sede(id: string, city: string, name: string, extra: Partial<Branch> = {}): Branch {
  return {
    id,
    city,
    name,
    address: null,
    neighborhoods: [],
    main: false,
    phone: null,
    mapUrl: null,
    delivers: false,
    deliveryUrl: null,
    notes: null,
    ...extra,
  };
}

const SEDES: Branch[] = [
  sede("1", "Medellín", "Poblado"),
  sede("2", "Barranquilla", "Parque Alegra", { neighborhoods: ["Centro", "San Roque"] }),
  sede("3", "Barranquilla", "Buenavista"),
  sede("4", "Barranquilla", "Viva Barranquilla", {
    main: true,
    delivers: true,
    address: "Cra 51 B # 87-50 Riomar",
    neighborhoods: ["Riomar", "Alto Prado", "Villa Santos", "El Golf", "Altos del Limón", "Country Club", "La Castellana", "Paraíso"],
  }),
  sede("5", "Bogotá", "Usaquén"),
  sede("6", "medellin", "Laureles", { main: true }),
];

beforeEach(() => {
  // jsdom no implementa el modal nativo.
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  guardar.mockReset().mockResolvedValue({ ok: true });
  borrar.mockReset().mockResolvedValue({ ok: true });
  importar.mockReset().mockResolvedValue({ ok: true, created: 1, updated: 1 });
});

afterEach(() => cleanup());

/** Las sedes de una ciudad, en el orden en que se pintan. */
function sedesDe(ciudad: string): string[] {
  const grupo = screen.getByRole("region", { name: new RegExp(`^${ciudad}`) });
  return within(grupo)
    .getAllByRole("heading", { level: 4 })
    .map((h) => h.textContent ?? "");
}

/**
 * La pantalla de Sedes (SED-09).
 *
 * Lo que se vigila es el orden -el mismo con que el agente las cuenta- y que
 * lo que sale del formulario llegue limpio: los barrios escritos a mano se
 * convierten en una lista sin vacios ni espacios de mas.
 */
describe("la pantalla de sedes", () => {
  it("agrupa por ciudad, en orden alfabetico, con la principal primero", () => {
    render(<SedesManager businessId={NEGOCIO} sedes={SEDES} puedeEditar />);

    const ciudades = screen
      .getAllByRole("heading", { level: 3 })
      .map((h) => h.querySelector("button > span")?.textContent);
    // "Medellín" y "medellin" son la misma ciudad: un solo grupo.
    expect(ciudades).toEqual(["Barranquilla", "Bogotá", "Medellín"]);
    expect(screen.getByText("6 sedes en 3 ciudades")).toBeTruthy();

    expect(sedesDe("Barranquilla")).toEqual(["Viva Barranquilla", "Buenavista", "Parque Alegra"]);
    expect(sedesDe("Medellín")).toEqual(["Laureles", "Poblado"]);

    const viva = screen.getByRole("heading", { name: "Viva Barranquilla" }).closest("li") as HTMLElement;
    expect(within(viva).getByText("Principal")).toBeTruthy();
    expect(within(viva).getByText("Domicilios")).toBeTruthy();
    // La sede sin barrios lo dice: el agente no sabra a quien mandarle.
    const buenavista = screen.getByRole("heading", { name: "Buenavista" }).closest("li") as HTMLElement;
    expect(within(buenavista).getByText("Sin barrios cargados")).toBeTruthy();
  });

  it("resume los barrios en la fila y los muestra todos al desplegarla", () => {
    render(<SedesManager businessId={NEGOCIO} sedes={SEDES} puedeEditar />);

    const viva = screen.getByRole("heading", { name: "Viva Barranquilla" }).closest("li") as HTMLElement;
    expect(within(viva).getByText("Riomar · Alto Prado · Villa Santos")).toBeTruthy();
    expect(within(viva).queryByText("Paraíso")).toBeNull();

    const mas = within(viva).getByRole("button", {
      name: "Ver los 8 barrios de Viva Barranquilla (Barranquilla)",
    });
    expect(mas.textContent).toBe("+5");
    fireEvent.click(mas);

    expect(within(viva).getByText("Paraíso")).toBeTruthy();
    expect(within(viva).getByText("Barrios que atiende (8)")).toBeTruthy();

    fireEvent.click(
      within(viva).getByRole("button", { name: "Ocultar detalle de Viva Barranquilla (Barranquilla)" }),
    );
    expect(within(viva).queryByText("Paraíso")).toBeNull();
  });

  it("pliega una ciudad desde su encabezado y todas con un boton", () => {
    render(<SedesManager businessId={NEGOCIO} sedes={SEDES} puedeEditar />);

    const encabezado = screen.getByRole("button", { name: /^Barranquilla/ });
    expect(encabezado.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(encabezado);

    expect(encabezado.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("heading", { name: "Parque Alegra" })).toBeNull();
    expect(screen.getByRole("heading", { name: "Usaquén" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Plegar todas" }));
    expect(screen.queryAllByRole("heading", { level: 4 })).toEqual([]);

    fireEvent.click(screen.getByRole("button", { name: "Desplegar todas" }));
    expect(screen.getAllByRole("heading", { level: 4 })).toHaveLength(6);
  });

  it("lo encontrado se ve aunque su ciudad este plegada", () => {
    render(<SedesManager businessId={NEGOCIO} sedes={SEDES} puedeEditar />);

    fireEvent.click(screen.getByRole("button", { name: "Plegar todas" }));
    fireEvent.change(screen.getByLabelText("Buscar"), { target: { value: "riomar" } });

    expect(screen.getAllByRole("heading", { level: 4 }).map((h) => h.textContent)).toEqual([
      "Viva Barranquilla",
    ]);
    expect(screen.getByText("1 de 6 sedes")).toBeTruthy();
  });

  it("filtra por barrio sin distinguir tildes", () => {
    render(<SedesManager businessId={NEGOCIO} sedes={SEDES} puedeEditar />);

    fireEvent.change(screen.getByLabelText("Buscar"), { target: { value: "san roque" } });

    expect(screen.getAllByRole("heading", { level: 4 }).map((h) => h.textContent)).toEqual([
      "Parque Alegra",
    ]);

    fireEvent.change(screen.getByLabelText("Buscar"), { target: { value: "" } });
    fireEvent.change(screen.getByLabelText("Filtrar por ciudad"), { target: { value: "Bogotá" } });

    expect(screen.getAllByRole("heading", { level: 4 }).map((h) => h.textContent)).toEqual([
      "Usaquén",
    ]);
  });

  it("el formulario manda los barrios como lista limpia", async () => {
    render(<SedesManager businessId={NEGOCIO} sedes={SEDES} puedeEditar />);

    fireEvent.click(screen.getByRole("button", { name: "Nueva sede" }));
    const dialogo = screen.getByRole("dialog", { name: "Nueva sede" });

    fireEvent.change(within(dialogo).getByLabelText("Ciudad"), { target: { value: " Barranquilla " } });
    fireEvent.change(within(dialogo).getByLabelText("Nombre de la sede"), {
      target: { value: "Viva Barranquilla" },
    });
    fireEvent.change(within(dialogo).getByLabelText("Barrios que atiende"), {
      target: { value: "Riomar\n  Alto Prado ;; Villa Santos\n\n riomar \nEl Golf;" },
    });
    fireEvent.click(within(dialogo).getByRole("checkbox", { name: /Sede principal/ }));
    fireEvent.click(within(dialogo).getByRole("checkbox", { name: /Hace domicilios/ }));
    fireEvent.change(within(dialogo).getByLabelText("Link de domicilio"), {
      target: { value: "https://rappi.com.co/viva" },
    });
    fireEvent.click(within(dialogo).getByRole("button", { name: "Crear sede" }));

    await waitFor(() => expect(guardar).toHaveBeenCalledTimes(1));
    expect(guardar).toHaveBeenCalledWith(NEGOCIO, null, {
      city: "Barranquilla",
      name: "Viva Barranquilla",
      address: null,
      neighborhoods: ["Riomar", "Alto Prado", "Villa Santos", "El Golf"],
      main: true,
      phone: null,
      mapUrl: null,
      delivers: true,
      deliveryUrl: "https://rappi.com.co/viva",
      notes: null,
    });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("sin ciudad ni nombre no manda nada y lo dice bajo cada campo", () => {
    render(<SedesManager businessId={NEGOCIO} sedes={SEDES} puedeEditar />);

    fireEvent.click(screen.getByRole("button", { name: "Nueva sede" }));
    const dialogo = screen.getByRole("dialog", { name: "Nueva sede" });
    fireEvent.click(within(dialogo).getByRole("button", { name: "Crear sede" }));

    expect(guardar).not.toHaveBeenCalled();
    expect(within(dialogo).getByText("Falta la ciudad.")).toBeTruthy();
    expect(within(dialogo).getByText("Falta el nombre de la sede.")).toBeTruthy();
  });

  it("al editar, el formulario trae los barrios uno por linea y guarda sobre la misma sede", async () => {
    render(<SedesManager businessId={NEGOCIO} sedes={SEDES} puedeEditar />);

    fireEvent.click(screen.getByTitle("Editar Parque Alegra (Barranquilla)"));
    const dialogo = screen.getByRole("dialog", { name: "Editar Parque Alegra" });
    const barrios = within(dialogo).getByLabelText("Barrios que atiende") as HTMLTextAreaElement;
    expect(barrios.value).toBe("Centro\nSan Roque");

    fireEvent.click(within(dialogo).getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(guardar).toHaveBeenCalledTimes(1));
    expect(guardar.mock.calls[0][1]).toBe("2");
    expect(guardar.mock.calls[0][2].neighborhoods).toEqual(["Centro", "San Roque"]);
  });

  it("borrar pide confirmacion antes de llamar al backend", async () => {
    render(<SedesManager businessId={NEGOCIO} sedes={SEDES} puedeEditar />);

    fireEvent.click(screen.getByTitle("Borrar Usaquén (Bogotá)"));
    expect(borrar).not.toHaveBeenCalled();

    const dialogo = screen.getByRole("dialog", { name: "¿Borrar Usaquén?" });
    fireEvent.click(within(dialogo).getByRole("button", { name: "Borrar sede" }));

    await waitFor(() => expect(borrar).toHaveBeenCalledWith(NEGOCIO, "5"));
  });

  it("en el celular, editar y borrar salen del menu de la fila", () => {
    render(<SedesManager businessId={NEGOCIO} sedes={SEDES} puedeEditar />);

    fireEvent.click(screen.getByRole("button", { name: "Acciones de Usaquén (Bogotá)" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Borrar" }));

    expect(screen.getByRole("dialog", { name: "¿Borrar Usaquén?" })).toBeTruthy();
  });

  it("sin permiso de edicion se ven las sedes pero no los botones", () => {
    render(<SedesManager businessId={NEGOCIO} sedes={SEDES} puedeEditar={false} />);

    expect(screen.getByRole("heading", { name: "Viva Barranquilla" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Nueva sede" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Importar CSV" })).toBeNull();
    expect(screen.queryByTitle("Editar Usaquén (Bogotá)")).toBeNull();
    expect(screen.queryByRole("button", { name: "Acciones de Usaquén (Bogotá)" })).toBeNull();
  });

  it("importa el CSV de Al Carbon tras ensenar la vista previa", async () => {
    render(<SedesManager businessId={NEGOCIO} sedes={[]} puedeEditar />);

    fireEvent.click(screen.getByRole("button", { name: "Importar desde Excel" }));
    const dialogo = screen.getByRole("dialog", { name: "Importar sedes" });

    const csv =
      readFileSync(join(process.cwd(), "lib/pruebas/sedes-al-carbon-barranquilla.csv"), "utf8") +
      ",Sin ciudad,Cl 1,,,,,,\n";
    const archivo = new File([csv], "sedes.csv", { type: "text/csv" });
    fireEvent.change(within(dialogo).getByLabelText("Archivo CSV de sedes"), {
      target: { files: [archivo] },
    });

    await within(dialogo).findByText("2 sedes listas para importar");
    expect(within(dialogo).getByText("Fila 4: Falta la ciudad.")).toBeTruthy();
    expect(importar).not.toHaveBeenCalled();

    fireEvent.click(within(dialogo).getByRole("button", { name: "Importar 2 sedes" }));

    await waitFor(() => expect(importar).toHaveBeenCalledTimes(1));
    const [negocio, sedes] = importar.mock.calls[0];
    expect(negocio).toBe(NEGOCIO);
    expect(sedes.map((s: Branch) => s.name)).toEqual(["Viva Barranquilla", "Parque Alegra"]);
    await screen.findByText("Listo: se creó 1 sede y se actualizó 1.");
  });
});
