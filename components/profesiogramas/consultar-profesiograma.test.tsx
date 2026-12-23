import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { DocumentoDeProfesiograma, RespuestaDeProfesiograma } from "@/types";

const consultar = vi.fn();
const confirmar = vi.fn();
const escalar = vi.fn();
vi.mock("@/lib/actions/profesiogramas", () => ({
  consultarProfesiogramaAction: (...a: unknown[]) => consultar(...a),
  confirmarConsultaAction: (...a: unknown[]) => confirmar(...a),
  escalarConsultaAction: (...a: unknown[]) => escalar(...a),
}));

const { ConsultarProfesiograma } = await import("./consultar-profesiograma");

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const doc = (id: string, empresa: string, activo = true): DocumentoDeProfesiograma => ({
  id, origen: "CODESOFT", sourceId: id, empresa, codigo: "PROF", archivo: `${id}.xlsx`, activoEnFuente: activo,
  modificadoEn: null, vistoEn: null, ultimaVersion: "v1", estadoUltima: "VALIDATED_ACTIVE", ultimaCreada: null,
});

const base: RespuestaDeProfesiograma = {
  consultaId: "c1", estado: "PENDIENTE_DE_CONFIRMACION", mensaje: "Revisa y confirma.", confirmable: true,
  documentoId: "d1", empresa: "EMPRESA UNO", codigo: "PROF", origen: "CODESOFT", archivo: "d1.xlsx", versionId: "v1",
  versionCreada: null, validadaEn: "2026-11-11T15:00:00Z", sha256: "abcdef1234567890", fuenteVerificadaEn: null,
  tipo: "INGRESO", cargoPedido: "Operario", cargos: ["OPERARIO (PERFIL B12)"],
  examenes: [{ tipo: "INGRESO", clase: "EXAMEN", texto: "Optometría", grupo: "Complementarias", marca: "I-P",
    hoja: "PERFIL", celda: "K12", celdaEncabezado: "K11", extracto: "I-P" }],
  condiciones: [], periodicidad: [], cargosDisponibles: [], avisos: [],
};

function llenar() {
  render(<ConsultarProfesiograma businessId="b1" documentos={[doc("d1", "EMPRESA UNO"), doc("d2", "OTRA", false)]} />);
  const empresa = screen.getByRole("combobox", { name: "Empresa" });
  fireEvent.focus(empresa);
  // La inactiva en la intranet no se ofrece.
  expect(screen.queryByRole("option", { name: /OTRA/ })).toBeNull();
  fireEvent.change(empresa, { target: { value: "uno" } });
  fireEvent.mouseDown(screen.getByRole("option", { name: /EMPRESA UNO/ }));
  fireEvent.change(screen.getByLabelText("Cargo"), { target: { value: " Operario " } });
  fireEvent.click(screen.getByRole("button", { name: "Consultar profesiograma" }));
}

describe("Consultar profesiograma", () => {
  it("muestra cada examen con su celda y deja confirmar", async () => {
    consultar.mockResolvedValue({ ok: true, valor: base });
    confirmar.mockResolvedValue({ ok: true, valor: true });
    llenar();

    await waitFor(() => expect(consultar).toHaveBeenCalledWith("b1", { documentoId: "d1", cargo: "Operario", tipo: "INGRESO", ordenRef: undefined }));
    expect(await screen.findByText("Optometría")).toBeTruthy();
    expect(screen.getByText(/PERFIL K12 · encabezado K11/)).toBeTruthy();
    const boton = screen.getByRole("button", { name: /Confirmar/ }) as HTMLButtonElement;
    await waitFor(() => expect(boton.disabled).toBe(false));
    fireEvent.click(boton);
    await waitFor(() => expect(confirmar).toHaveBeenCalledWith("b1", "c1"));
    expect(await screen.findByText(/regístralo en SGM/)).toBeTruthy();
  });

  it("cargo no encontrado: lista los cargos reales, sin confirmar ni elegir por parecido", async () => {
    consultar.mockResolvedValue({ ok: true, valor: { ...base, estado: "CARGO_NO_ENCONTRADO", confirmable: false,
      mensaje: "No está escrito así.", cargos: [], examenes: [], cargosDisponibles: ["OPERARIO DE PLANTA", "AUXILIAR"] } });
    llenar();

    expect(await screen.findByText("OPERARIO DE PLANTA")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Confirmar/ })).toBeNull();
    expect(screen.queryByRole("button", { name: "OPERARIO DE PLANTA" })).toBeNull();
    const escalarBoton = screen.getByRole("button", { name: "Escalar" }) as HTMLButtonElement;
    await waitFor(() => expect(escalarBoton.disabled).toBe(false));
    fireEvent.click(escalarBoton);
    expect(await screen.findByText("Escribe por qué lo escalas.")).toBeTruthy();
    expect(escalar).not.toHaveBeenCalled();
  });

  it("si algo no cuadra se escala con el motivo, sin confirmar", async () => {
    consultar.mockResolvedValue({ ok: true, valor: base });
    escalar.mockResolvedValue({ ok: true, valor: true });
    llenar();

    const noCuadra = (await screen.findByRole("button", { name: "Algo no cuadra" })) as HTMLButtonElement;
    await waitFor(() => expect(noCuadra.disabled).toBe(false));
    fireEvent.click(noCuadra);
    fireEvent.change(screen.getByLabelText("Motivo para escalar"), { target: { value: "Falta la edad" } });
    fireEvent.click(screen.getByRole("button", { name: "Escalar" }));
    await waitFor(() => expect(escalar).toHaveBeenCalledWith("b1", "c1", "Falta la edad"));
    expect(confirmar).not.toHaveBeenCalled();
  });
});
