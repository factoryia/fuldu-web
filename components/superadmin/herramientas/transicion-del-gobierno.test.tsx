import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { GovernanceBusinessRow, GovernanceOverview } from "@/types";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh, push: vi.fn() }) }));
vi.mock("@/lib/actions/gobierno-de-herramientas", () => ({
  ejecutarLoteAction: vi.fn(),
  vistaGlobalDelGobiernoAction: vi.fn(),
}));
const toastSuccess = vi.fn();
vi.mock("@/lib/toast", () => ({ toast: { success: (m: string) => toastSuccess(m), error: vi.fn() } }));

const { TransicionDelGobierno } = await import("./transicion-del-gobierno");

function id(n: number) {
  return `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
}

function negocio(n: number, extra: Partial<GovernanceBusinessRow> = {}): GovernanceBusinessRow {
  return {
    businessId: id(n), nombre: `Negocio ${n}`, modo: "LEGADO", conFila: false, herenciaDelNegocio: "PENDIENTE",
    agentes: { total: 1, completos: 0, nuevos: 0, pendientes: 1, incompletos: 0, sinMarca: 1 },
    bloqueos: 0, inconsistencias: 0, diferenciasTecnicas: 0, excepcionesPendientes: 0, listoParaGobernado: false,
    siguiente: "HERENCIA_DEL_NEGOCIO", error: null, ...extra,
  };
}

function vista(negocios: GovernanceBusinessRow[]): GovernanceOverview {
  return {
    negocios,
    totales: {
      negocios: negocios.length, legado: negocios.length, sombra: 0, gobernado: 0, herenciaDelNegocioCompleta: 0,
      agentes: negocios.length, agentesCompletos: 0, agentesNuevos: 0, agentesPendientes: negocios.length,
      agentesSinMarca: negocios.length, conInconsistencias: 0, conDiferenciasTecnicas: 0, conExcepcionesPendientes: 0,
      paraHerenciaDelNegocio: negocios.length, paraHerenciaDeLosAgentes: 0, paraSombra: 0, listosParaGobernado: 0,
      conError: 0,
    },
    herramientasQueFaltan: [{ clave: "simular_plan_empresa", motivo: "RETIRADA", negocios: 2 }],
    maximoPorLote: 10,
  };
}

const acciones = { recargar: vi.fn(), ejecutar: vi.fn() };

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
});

afterEach(() => {
  cleanup();
  for (const f of [...Object.values(acciones), refresh, toastSuccess]) f.mockReset();
});

describe("la transicion de todos los negocios", () => {
  it("ensena los totales y lo que falta, y al abrir no ejecuta nada", () => {
    render(<TransicionDelGobierno inicial={vista([negocio(1), negocio(2, { error: "No se pudo leer este negocio" })])}
      acciones={acciones} />);

    const totales = within(screen.getByRole("group", { name: "Paso" }).closest("section") as HTMLElement);
    expect(totales.getByText("Listos para GOBERNADO")).toBeTruthy();
    expect(screen.getByText(/simular_plan_empresa: Retirada del catalogo \(2 negocio\(s\)\)/)).toBeTruthy();
    expect(screen.getByText("No se pudo leer este negocio")).toBeTruthy();
    // Solo el que se pudo leer entra al lote.
    expect(within(screen.getByRole("list", { name: "Negocios para este paso" })).getAllByRole("checkbox")).toHaveLength(1);
    // Ningun paso lleva a GOBERNADO.
    expect(screen.queryByRole("button", { name: /GOBERNADO/ })).toBeNull();
    expect(acciones.ejecutar).not.toHaveBeenCalled();
  });

  it("como mucho 10 por lote; revisar, confirmar y ver el resultado por negocio", async () => {
    const lista = Array.from({ length: 11 }, (_, i) => negocio(i + 1));
    acciones.ejecutar.mockResolvedValue({ ok: true, valor: {
      paso: "HERENCIA_DEL_NEGOCIO",
      negocios: [
        { businessId: id(1), nombre: "Negocio 1", resultado: "HECHO", detalle: "21 incorporadas", agentes: [] },
        { businessId: id(2), nombre: "Negocio 2", resultado: "FALLO", detalle: "No se completo", agentes: [] },
      ],
    } });
    acciones.recargar.mockResolvedValue({ ok: true, valor: vista(lista.slice(2)) });
    render(<TransicionDelGobierno inicial={vista(lista)} acciones={acciones} />);

    const casillas = within(screen.getByRole("list", { name: "Negocios para este paso" })).getAllByRole("checkbox");
    for (const c of casillas.slice(0, 10)) fireEvent.click(c);
    expect((casillas[10] as HTMLInputElement).disabled).toBe(true);
    for (const c of casillas.slice(2, 10)) fireEvent.click(c);

    fireEvent.click(screen.getByRole("button", { name: "Revisar el lote" }));
    const modal = within(screen.getByRole("dialog"));
    expect(within(modal.getByRole("list", { name: "Negocios del lote" })).getAllByRole("listitem")).toHaveLength(2);
    expect(acciones.ejecutar).not.toHaveBeenCalled();
    fireEvent.click(modal.getByRole("button", { name: "Ejecutar en 2 negocio(s)" }));

    await waitFor(() => expect(acciones.ejecutar).toHaveBeenCalledWith("HERENCIA_DEL_NEGOCIO", [id(1), id(2)]));
    const resultado = within(await screen.findByRole("list", { name: "Resultado del lote" }));
    expect(resultado.getByText("Hecho")).toBeTruthy();
    expect(resultado.getByText("Fallo")).toBeTruthy();
    expect(acciones.recargar).toHaveBeenCalled();
    expect(toastSuccess).toHaveBeenCalledWith("Preparar la disponibilidad: 1 de 2 negocios");
  });

  it("cada paso ofrece solo los negocios a los que les toca", () => {
    render(<TransicionDelGobierno inicial={vista([negocio(1), negocio(2, { siguiente: "PASAR_A_SOMBRA" })])}
      acciones={acciones} />);

    fireEvent.click(screen.getByRole("button", { name: "3. Pasar a SOMBRA" }));
    const lista = within(screen.getByRole("list", { name: "Negocios para este paso" }));
    expect(lista.getByText("Negocio 2")).toBeTruthy();
    expect(lista.queryByText("Negocio 1")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "2. Preparar la herencia de los agentes" }));
    expect(screen.getByText("Ningun negocio esta listo para este paso.")).toBeTruthy();
  });
});
