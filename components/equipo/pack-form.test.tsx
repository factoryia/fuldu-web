import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { PackPermissions, PermissionPack } from "@/types";

/**
 * El formulario del paquete como arbol (permisos v2): area, seccion y cada operacion
 * por separado. Ofrece lo que el backend dice que vale en el negocio, marcar
 * un grupo toca solo ese grupo, y lo que el paquete tenia de un modulo
 * apagado no se pierde al guardar.
 */
const guardar = vi.fn();
vi.mock("@/lib/actions/team", () => ({
  savePackAction: (...args: unknown[]) => guardar(...args),
}));

const { PackForm } = await import("./pack-form");

const TIENDA: PackPermissions = {
  areas: [
    {
      area: "TIENDA",
      sections: [
        {
          section: "PRODUCTOS",
          modules: ["CATALOG"],
          permissions: [
            { name: "GET_PRODUCTOS", operation: "GET" },
            { name: "POST_PRODUCTOS", operation: "POST" },
            { name: "PUT_PRODUCTOS", operation: "PUT" },
            { name: "DELETE_PRODUCTOS", operation: "DELETE" },
            { name: "IMPORT_PRODUCTOS", operation: "ESPECIAL" },
          ],
        },
        {
          section: "PEDIDOS",
          modules: ["CATALOG"],
          permissions: [
            { name: "GET_PEDIDOS", operation: "GET" },
            { name: "PUT_PEDIDOS", operation: "PUT" },
            { name: "STATUS_PEDIDOS", operation: "ESPECIAL" },
          ],
        },
      ],
    },
    {
      area: "EQUIPO",
      sections: [
        {
          section: "EQUIPO",
          modules: [],
          permissions: [
            { name: "GET_EQUIPO", operation: "GET" },
            { name: "POST_EQUIPO", operation: "POST" },
          ],
        },
      ],
    },
  ],
};

/** Un paquete con algo de un modulo apagado (Reservas). */
const CAJA: PermissionPack = {
  id: "p1",
  name: "Caja",
  builtin: false,
  permissions: ["GET_PEDIDOS", "GET_RESERVAS"],
};

beforeEach(() => {
  // jsdom no implementa el modal nativo.
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  guardar.mockResolvedValue({ ok: true });
});

afterEach(() => {
  cleanup();
  guardar.mockReset();
});

function abrirArea(nombre: string) {
  fireEvent.click(screen.getByRole("button", { name: new RegExp(nombre) }));
}

async function guardado(): Promise<string[]> {
  fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
  await waitFor(() => expect(guardar).toHaveBeenCalledTimes(1));
  return [...(guardar.mock.calls[0] as [string, string, string, string[]])[3]].sort();
}

describe("PackForm", () => {
  it("muestra cada area encendida con sus secciones y cada operacion por separado", () => {
    render(<PackForm businessId="b1" pack={null} onClose={() => {}} disponibles={TIENDA} />);

    abrirArea("Tienda");
    expect(screen.getByLabelText("Productos: consultar")).toBeTruthy();
    expect(screen.getByLabelText("Productos: eliminar")).toBeTruthy();
    expect(screen.getByLabelText("Productos: Importar catalogo (CSV y Excel)")).toBeTruthy();
    expect(screen.getByLabelText("Pedidos: modificar")).toBeTruthy();
    expect(screen.queryByLabelText("Pedidos: crear")).toBeNull();
    expect(screen.queryByText("Reservas")).toBeNull();
  });

  it("cada casilla vale sola: consultar no marca crear", async () => {
    render(<PackForm businessId="b1" pack={null} onClose={() => {}} disponibles={TIENDA} />);
    fireEvent.change(screen.getByLabelText("Nombre"), { target: { value: "Vitrina" } });
    abrirArea("Tienda");

    fireEvent.click(screen.getByLabelText("Productos: consultar"));

    expect(await guardado()).toEqual(["GET_PRODUCTOS"]);
  });

  it("todo de una seccion marca solo esa seccion, y todo del area no toca otra area", async () => {
    render(<PackForm businessId="b1" pack={null} onClose={() => {}} disponibles={TIENDA} />);
    fireEvent.change(screen.getByLabelText("Nombre"), { target: { value: "Bodega" } });
    abrirArea("Tienda");

    fireEvent.click(screen.getByLabelText("Todo en Pedidos"));
    expect((screen.getByLabelText("Productos: consultar") as HTMLInputElement).checked).toBe(false);

    fireEvent.click(screen.getByLabelText("Todo el modulo Tienda"));

    expect(await guardado()).toEqual([
      "DELETE_PRODUCTOS",
      "GET_PEDIDOS",
      "GET_PRODUCTOS",
      "IMPORT_PRODUCTOS",
      "POST_PRODUCTOS",
      "PUT_PEDIDOS",
      "PUT_PRODUCTOS",
      "STATUS_PEDIDOS",
    ]);
  });

  it("al guardar conserva lo que el paquete tenia de modulos apagados y lo avisa", async () => {
    render(<PackForm businessId="b1" pack={CAJA} onClose={() => {}} disponibles={TIENDA} />);

    expect(screen.getByText(/Ademas tiene 1 permiso de modulos que/)).toBeTruthy();
    abrirArea("Tienda");
    fireEvent.click(screen.getByLabelText("Pedidos: modificar"));

    expect(await guardado()).toEqual(["GET_PEDIDOS", "GET_RESERVAS", "PUT_PEDIDOS"]);
  });

  it("un asesor no puede marcar lo que no tiene, pero si quitar lo que ya estaba", async () => {
    render(
      <PackForm
        businessId="b1"
        pack={{ id: "p2", name: "Mesa", builtin: false, permissions: ["STATUS_PEDIDOS"] }}
        onClose={() => {}}
        disponibles={TIENDA}
        limite={["GET_PEDIDOS", "PUT_PAQUETES"]}
      />,
    );
    abrirArea("Tienda");

    expect((screen.getByLabelText("Pedidos: consultar") as HTMLInputElement).disabled).toBe(false);
    expect((screen.getByLabelText("Pedidos: modificar") as HTMLInputElement).disabled).toBe(true);
    const estado = screen.getByLabelText(/Pedidos: Cambiar estado/) as HTMLInputElement;
    expect(estado.disabled).toBe(false);
    fireEvent.click(estado);
    fireEvent.click(screen.getByLabelText("Pedidos: consultar"));

    expect(await guardado()).toEqual(["GET_PEDIDOS"]);
  });

  it("solo lectura: se ve, no se cambia y no hay boton de guardar", () => {
    render(
      <PackForm businessId="b1" pack={CAJA} onClose={() => {}} disponibles={TIENDA} soloLectura />,
    );
    abrirArea("Tienda");

    expect((screen.getByLabelText("Pedidos: consultar") as HTMLInputElement).checked).toBe(true);
    expect((screen.getByLabelText("Pedidos: consultar") as HTMLInputElement).disabled).toBe(true);
    expect(screen.queryByRole("button", { name: "Guardar" })).toBeNull();
  });

  it("la busqueda deja solo las secciones que coinciden", () => {
    render(<PackForm businessId="b1" pack={null} onClose={() => {}} disponibles={TIENDA} />);

    fireEvent.change(screen.getByLabelText("Buscar una seccion"), { target: { value: "pedid" } });

    expect(screen.getByLabelText("Pedidos: consultar")).toBeTruthy();
    expect(screen.queryByLabelText("Productos: consultar")).toBeNull();
    expect(screen.queryByText("Integrantes")).toBeNull();
  });

  it("si no se pudieron leer los permisos del negocio lo dice y guarda los que ya tenia", async () => {
    render(<PackForm businessId="b1" pack={CAJA} onClose={() => {}} disponibles={null} />);

    expect(screen.getByText(/No se pudieron leer los permisos de este negocio/)).toBeTruthy();
    expect(await guardado()).toEqual(["GET_PEDIDOS", "GET_RESERVAS"]);
  });
});
