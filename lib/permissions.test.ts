import { describe, expect, it } from "vitest";

import {
  ESPECIAL,
  PERMISSIONS,
  SECCION_LABEL,
  arbolDelPaquete,
  can,
  canAny,
  etiquetaCorta,
  etiquetaDePermiso,
  nombresDe,
  operacionDe,
  permisosVigentes,
  puedeEn,
  seccionDe,
} from "@/lib/permissions";
import type { PackPermissions } from "@/types";

/**
 * Los nombres y el arbol de permisos (permisos v2): <OPERACION>_<SECCION>, cada uno
 * por separado. El arbol sale del backend; aqui solo se nombra.
 */
const TIENDA: PackPermissions = {
  areas: [
    {
      area: "TIENDA",
      sections: [
        {
          section: "PEDIDOS",
          modules: ["CATALOG"],
          permissions: [
            { name: "GET_PEDIDOS", operation: "GET" },
            { name: "PUT_PEDIDOS", operation: "PUT" },
            { name: "STATUS_PEDIDOS", operation: "ESPECIAL" },
          ],
        },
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
      ],
    },
    {
      area: "EQUIPO",
      sections: [
        {
          section: "EQUIPO",
          modules: [],
          permissions: [{ name: "GET_EQUIPO", operation: "GET" }],
        },
      ],
    },
  ],
};

describe("nombres", () => {
  it("cada permiso tiene una seccion con nombre, y las especiales su etiqueta", () => {
    for (const p of PERMISSIONS) {
      const seccion = seccionDe(p);
      expect(seccion, p).not.toBeNull();
      expect(SECCION_LABEL[seccion!], p).toBeTruthy();
      if (operacionDe(p) === "ESPECIAL") expect(ESPECIAL[p], p).toBeTruthy();
    }
  });

  it("la operacion sale del prefijo", () => {
    expect(operacionDe("GET_PRODUCTOS")).toBe("GET");
    expect(operacionDe("DELETE_SEDES")).toBe("DELETE");
    expect(operacionDe("STATUS_PEDIDOS")).toBe("ESPECIAL");
  });

  it("se leen con la seccion: 'Productos: crear'", () => {
    expect(etiquetaDePermiso("POST_PRODUCTOS")).toBe("Productos: crear");
    expect(etiquetaDePermiso("GET_ENVIOS")).toBe("Tarifas de envio: consultar");
    expect(etiquetaCorta("PUT_PEDIDOS")).toBe("Modificar");
    expect(etiquetaDePermiso("STATUS_PEDIDOS")).toMatch(/^Pedidos: cambiar estado/);
  });

  it("uno que esta version no conoce sale con su nombre", () => {
    expect(etiquetaDePermiso("VIEW_TIENDA")).toBe("VIEW_TIENDA");
    expect(etiquetaDePermiso("GET_ALGO_NUEVO")).toBe("GET_ALGO_NUEVO");
  });
});

describe("arbol del paquete", () => {
  it("pone nombres y separa las cuatro de siempre de las especiales", () => {
    const arbol = arbolDelPaquete(TIENDA);
    expect(arbol.map((a) => a.label)).toEqual(["Tienda", "Equipo"]);
    const pedidos = arbol[0].sections[0];
    expect(pedidos.label).toBe("Pedidos");
    expect(pedidos.crud.map((c) => c.operation)).toEqual(["GET", "PUT"]);
    expect(pedidos.especiales.map((e) => e.name)).toEqual(["STATUS_PEDIDOS"]);
  });

  it("'todo' de una seccion o de un area son solo sus permisos", () => {
    const arbol = arbolDelPaquete(TIENDA);
    expect(nombresDe(arbol[0].sections[0])).toEqual(["GET_PEDIDOS", "PUT_PEDIDOS", "STATUS_PEDIDOS"]);
    expect(nombresDe(arbol[0])).toHaveLength(8);
    expect(nombresDe(arbol[0])).not.toContain("GET_EQUIPO");
  });

  it("sin los permisos del negocio no hay arbol", () => {
    expect(arbolDelPaquete(null)).toEqual([]);
  });
});

describe("permisos vigentes", () => {
  it("cuenta solo los que el negocio ofrece; los de un modulo apagado se conservan aparte", () => {
    expect(permisosVigentes(["GET_PEDIDOS", "GET_RESERVAS", "GET_EQUIPO"], TIENDA)).toEqual([
      "GET_PEDIDOS",
      "GET_EQUIPO",
    ]);
    expect(permisosVigentes(["GET_RESERVAS"], null)).toEqual(["GET_RESERVAS"]);
  });
});

describe("can", () => {
  const asesor = { role: "AGENT" as const, permissions: ["GET_PRODUCTOS", "DELETE_PRODUCTOS"] as const };

  it("el asesor puede solo lo de su paquete, cada operacion por separado", () => {
    expect(can(asesor, "GET_PRODUCTOS")).toBe(true);
    expect(can(asesor, "POST_PRODUCTOS")).toBe(false);
    expect(can(asesor, "PUT_PRODUCTOS")).toBe(false);
    expect(can(asesor, "DELETE_PRODUCTOS")).toBe(true);
    expect(canAny(asesor, "POST_PRODUCTOS", "GET_PRODUCTOS")).toBe(true);
    expect(puedeEn(asesor, "PRODUCTOS")).toEqual({
      consultar: true,
      crear: false,
      modificar: false,
      eliminar: true,
    });
  });

  it("el dueno puede todo; sin rol, nada", () => {
    expect(can({ role: "BUSINESS_OWNER", permissions: [] }, "DELETE_SEDES")).toBe(true);
    expect(can({ role: null, permissions: ["GET_PRODUCTOS"] }, "GET_PRODUCTOS")).toBe(false);
  });

  it("una operacion que la seccion no tiene no se puede", () => {
    const dueno = { role: "BUSINESS_OWNER" as const, permissions: [] };
    // Pedidos se crean desde el panel (Fase 3A, POST_PEDIDOS) pero no se eliminan.
    expect(puedeEn(dueno, "PEDIDOS")).toEqual({ consultar: true, crear: true, modificar: true, eliminar: false });
  });
});
