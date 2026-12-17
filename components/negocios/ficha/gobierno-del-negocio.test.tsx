import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { GovernancePreparation, ModuleException, ShadowDifference } from "@/types";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh, push: vi.fn() }) }));
vi.mock("@/lib/actions/gobierno-de-herramientas", () => ({
  cambiarModoAction: vi.fn(),
  decidirExcepcionAction: vi.fn(),
  diferenciasDeLaSombraAction: vi.fn(),
  excepcionesDeModuloAction: vi.fn(),
  gobiernoDelNegocioAction: vi.fn(),
  reconocerDiferenciasAction: vi.fn(),
}));
vi.mock("@/lib/actions/herramientas-del-agente", () => ({
  cambiarHerramientasDelAgentePlataformaAction: vi.fn(),
  herramientasDelAgentePlataformaAction: vi.fn(),
}));
const toastSuccess = vi.fn();
vi.mock("@/lib/toast", () => ({ toast: { success: (m: string) => toastSuccess(m), error: vi.fn() } }));

const { GobiernoDelNegocio } = await import("./gobierno-del-negocio");

const NEGOCIO = "6f1c2a52-1f0e-4f43-9d55-2b1d3c4e5f60";
const ANA = "11111111-1f0e-4f43-9d55-2b1d3c4e5f60";

function preparacion(extra: Partial<GovernancePreparation> = {}): GovernancePreparation {
  return {
    businessId: NEGOCIO, negocio: "Alfa", modo: "SOMBRA", conFila: true, sombraDesde: "2026-11-03T15:00:00Z",
    diasEnSombra: 3, herenciaDelNegocio: "COMPLETA",
    agentes: { total: 2, completos: 2, nuevos: 0, pendientes: 0, incompletos: 0, sinMarca: 0 },
    inconsistencias: [],
    muestra: { evaluaciones: 60, elegibles: 50, noElegibles: 0, fallos: 10, conDiferencias: 5, ultima: null },
    minimoDeDias: 7, minimoDeMuestra: 200, diferenciasTecnicasPendientes: 0, diferenciasDeDecisionPendientes: 1,
    excepcionesPendientes: 1,
    requisitos: [
      { requisito: "HERENCIA_DEL_NEGOCIO", cumple: true, detalle: "La disponibilidad del negocio esta completa." },
      { requisito: "DIAS_EN_SOMBRA", cumple: false, detalle: "3 de 7 dias seguidos en SOMBRA." },
      { requisito: "MUESTRA_SUFICIENTE", cumple: false, detalle: "Muestra insuficiente: 50 de 200 turnos." },
    ],
    advertencias: [{ clave: "EXCEPCIONES_PENDIENTES", detalle: "1 herramienta(s) heredada(s) sin su modulo por decidir." }],
    transiciones: ["LEGADO", "GOBERNADO"],
    listoParaGobernado: false,
    medicionDesde: "2026-11-03T15:00:00Z",
    huecos: { sinComparar: 0, fallos: 0, noElegibles: 0, ultimo: null },
    ...extra,
  };
}

const DIFERENCIA: ShadowDifference = {
  agentId: ANA, agente: "Ana", clave: "agendar_cita", etiqueta: "Agendar cita", tipo: "FALTARIA_EN_GOBERNADO",
  motivo: "NO_ASIGNADA", tecnica: false, primeraVez: "2026-11-09T10:00:00Z", ultimaVez: "2026-11-10T10:00:00Z",
  veces: 7, estado: "PENDIENTE", reconocidaEn: null, reconocidaPor: null,
  entregaLegado: true, entregariaGobernado: false, reconocible: true, motivoReconocido: null, nota: null,
};

/** Tecnica: GOBERNADO se la daria y hoy no la tiene. Se corrige, no se acepta. */
const TECNICA: ShadowDifference = {
  ...DIFERENCIA, clave: "consultar_correo", etiqueta: "Consultar correo", tipo: "SOBRARIA_EN_GOBERNADO",
  motivo: null, tecnica: true, entregaLegado: false, entregariaGobernado: true, reconocible: false,
};

const EXCEPCION: ModuleException = {
  agentId: ANA, agente: "Ana", clave: "registrar_pqrs", etiqueta: "Registrar PQRS", modulos: ["PQRS"],
  estado: "HEREDADA_SIN_MODULO", aprobada: false, aprobadaEn: null, aprobadaPor: null,
};

const acciones = {
  preparacion: vi.fn(),
  cambiarModo: vi.fn(),
  diferencias: vi.fn(),
  reconocer: vi.fn(),
  excepciones: vi.fn(),
  decidir: vi.fn(),
  herramientasDelAgente: vi.fn(),
  cambiarHerramientas: vi.fn(),
};

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  acciones.diferencias.mockResolvedValue({ ok: true, valor: [DIFERENCIA] });
  acciones.excepciones.mockResolvedValue({ ok: true, valor: [EXCEPCION] });
});

afterEach(() => {
  cleanup();
  for (const f of [...Object.values(acciones), refresh, toastSuccess]) f.mockReset();
});

function pintar(p: GovernancePreparation | null = preparacion()) {
  return render(<GobiernoDelNegocio businessId={NEGOCIO} inicial={p} acciones={acciones} />);
}

describe("el gobierno de herramientas de un negocio", () => {
  it("ensena el modo, los requisitos y las advertencias, y al abrir solo lee", async () => {
    pintar();

    const seccion = within(screen.getByRole("region", { name: "Gobierno de herramientas" }));
    expect(seccion.getByText("Sombra")).toBeTruthy();
    expect(seccion.getByText(/3 de 7 dias \(faltan 4\)/)).toBeTruthy();
    const requisitos = within(seccion.getByRole("list", { name: "Requisitos para GOBERNADO" }));
    expect(requisitos.getByText(/Muestra insuficiente: 50 de 200/)).toBeTruthy();
    expect(requisitos.getAllByLabelText("Falta")).toHaveLength(2);
    expect(seccion.getByText(/sin su modulo por decidir/)).toBeTruthy();
    // GOBERNADO no se ofrece hasta que se cumple todo.
    expect((seccion.getByRole("button", { name: "Activar GOBERNADO" }) as HTMLButtonElement).disabled).toBe(true);
    await waitFor(() => expect(seccion.getByText("Agendar cita")).toBeTruthy());
    expect(acciones.cambiarModo).not.toHaveBeenCalled();
    expect(acciones.reconocer).not.toHaveBeenCalled();
    expect(acciones.decidir).not.toHaveBeenCalled();
  });

  it("si la medicion volvio a empezar, dice desde cuando y por que", () => {
    pintar(preparacion({
      medicionDesde: "2026-11-06T10:00:00Z",
      huecos: { sinComparar: 2, fallos: 1, noElegibles: 0, ultimo: "2026-11-06T10:00:00Z" },
    }));
    const medicion = document.querySelector("[data-medicion]") as HTMLElement;
    expect(medicion.textContent).toMatch(/volvio a empezar por 2 atencion\(es\) sin comparar, 1 fallo\(s\) al calcular/);
    cleanup();

    pintar(preparacion({ medicionDesde: "2026-11-06T10:00:00Z" }));
    expect((document.querySelector("[data-medicion]") as HTMLElement).textContent).toMatch(/diferencia tecnica/);
    cleanup();

    pintar();
    expect(document.querySelector("[data-medicion]")).toBeNull();
  });

  it("volver a LEGADO pide confirmacion, dice que no se borra nada y manda el modo visto", async () => {
    acciones.cambiarModo.mockResolvedValue({ ok: true, valor: preparacion({ modo: "LEGADO", transiciones: ["SOMBRA"] }) });
    pintar();

    fireEvent.click(screen.getByRole("button", { name: "Volver a LEGADO" }));
    const modal = within(screen.getByRole("dialog"));
    expect(modal.getByText(/empiezan de cero/)).toBeTruthy();
    expect(acciones.cambiarModo).not.toHaveBeenCalled();
    fireEvent.click(modal.getByRole("button", { name: "Confirmar" }));

    await waitFor(() => expect(acciones.cambiarModo).toHaveBeenCalledWith(NEGOCIO, "SOMBRA", "LEGADO"));
    await waitFor(() => expect(screen.getByRole("button", { name: "Pasar a SOMBRA" })).toBeTruthy());
    expect(toastSuccess).toHaveBeenCalledWith("Modo cambiado a Legado");
  });

  it("activar GOBERNADO exige marcar que se entiende; un 409 recarga y lo dice", async () => {
    acciones.cambiarModo.mockResolvedValue({ ok: false, mensaje: "El modo de este negocio cambio mientras lo mirabas", conflicto: true });
    acciones.preparacion.mockResolvedValue({ ok: true, valor: preparacion({ modo: "LEGADO", transiciones: ["SOMBRA"] }) });
    pintar(preparacion({ listoParaGobernado: true, requisitos: [] }));

    fireEvent.click(screen.getByRole("button", { name: "Activar GOBERNADO" }));
    const modal = within(screen.getByRole("dialog"));
    expect(modal.getByText(/reciben solo lo que tienen/)).toBeTruthy();
    const confirmar = modal.getByRole("button", { name: "Confirmar" }) as HTMLButtonElement;
    expect(confirmar.disabled).toBe(true);
    fireEvent.click(modal.getByRole("checkbox"));
    expect(confirmar.disabled).toBe(false);
    fireEvent.click(confirmar);

    await waitFor(() => expect(acciones.cambiarModo).toHaveBeenCalledWith(NEGOCIO, "SOMBRA", "GOBERNADO"));
    await waitFor(() => expect(acciones.preparacion).toHaveBeenCalledWith(NEGOCIO));
    expect(screen.getByText(/cambio mientras lo mirabas/)).toBeTruthy();
    await waitFor(() => expect(screen.getByRole("button", { name: "Pasar a SOMBRA" })).toBeTruthy());
  });

  it("cada diferencia dice su clase y que hace cada lado", async () => {
    acciones.diferencias.mockResolvedValue({ ok: true, valor: [DIFERENCIA, TECNICA] });
    pintar();
    const region = within(screen.getByRole("region", { name: "Diferencias de la sombra" }));
    await waitFor(() => expect(region.getByText("Agendar cita")).toBeTruthy());

    const administrativa = within(document.querySelector('[data-diferencia*="|agendar_cita|"]') as HTMLElement);
    expect(administrativa.getByText("Administrativa")).toBeTruthy();
    expect(administrativa.getByText("La recibe")).toBeTruthy();
    expect(administrativa.getByText("No la recibiria")).toBeTruthy();
    const tecnica = within(document.querySelector('[data-diferencia*="|consultar_correo|"]') as HTMLElement);
    expect(tecnica.getByText("Tecnica: se corrige")).toBeTruthy();
    expect(tecnica.getByText("No la recibe")).toBeTruthy();
    expect(tecnica.getByText("La recibiria")).toBeTruthy();
  });

  it("aceptar como esperada pide el motivo y lo manda", async () => {
    acciones.reconocer.mockResolvedValue({ ok: true, valor: { changed: 1 } });
    acciones.preparacion.mockResolvedValue({ ok: true, valor: preparacion() });
    pintar();
    const region = within(screen.getByRole("region", { name: "Diferencias de la sombra" }));
    await waitFor(() => expect(region.getByText("Agendar cita")).toBeTruthy());

    fireEvent.click(region.getByRole("checkbox", { name: "Ana: Agendar cita" }));
    fireEvent.click(region.getByRole("button", { name: "Aceptar como esperadas" }));
    // Nada se manda al abrir el dialogo.
    expect(acciones.reconocer).not.toHaveBeenCalled();
    const modal = within(screen.getByRole("dialog"));
    expect(modal.getByText(/Ana: Agendar cita. Hoy la recibe; en GOBERNADO no la recibiria/)).toBeTruthy();
    const aceptar = modal.getByRole("button", { name: "Aceptar" }) as HTMLButtonElement;
    expect(aceptar.disabled).toBe(true);

    const motivo = modal.getByLabelText("Motivo de la decision");
    fireEvent.change(motivo, { target: { value: "corto" } });
    expect(aceptar.disabled).toBe(true);
    fireEvent.change(motivo, { target: { value: "Ana ya no agenda: lo hace la recepcion" } });
    expect(aceptar.disabled).toBe(false);
    fireEvent.click(aceptar);

    await waitFor(() => expect(acciones.reconocer).toHaveBeenCalledWith(NEGOCIO, "ESPERADA",
      [{ agentId: ANA, tool: "agendar_cita", kind: "FALTARIA_EN_GOBERNADO" }],
      "Ana ya no agenda: lo hace la recepcion"));
    expect(toastSuccess).toHaveBeenCalledWith("1 diferencia(s) marcadas como esperada");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("una tecnica no se acepta como esperada: solo se marca como corregida", async () => {
    acciones.diferencias.mockResolvedValue({ ok: true, valor: [DIFERENCIA, TECNICA] });
    acciones.reconocer.mockResolvedValue({ ok: true, valor: { changed: 1 } });
    acciones.preparacion.mockResolvedValue({ ok: true, valor: preparacion() });
    pintar();
    const region = within(screen.getByRole("region", { name: "Diferencias de la sombra" }));
    await waitFor(() => expect(region.getByText("Consultar correo")).toBeTruthy());

    fireEvent.click(region.getByRole("checkbox", { name: "Ana: Agendar cita" }));
    fireEvent.click(region.getByRole("checkbox", { name: "Ana: Consultar correo" }));
    const aceptar = region.getByRole("button", { name: "Aceptar como esperadas" }) as HTMLButtonElement;
    expect(aceptar.disabled).toBe(true);
    expect(region.getByRole("note").textContent).toMatch(/1 de las marcadas son tecnicas/);

    fireEvent.click(region.getByRole("checkbox", { name: "Ana: Agendar cita" }));
    fireEvent.click(region.getByRole("button", { name: "Marcar como corregidas" }));
    await waitFor(() => expect(acciones.reconocer).toHaveBeenCalledWith(NEGOCIO, "CORREGIDA",
      [{ agentId: ANA, tool: "consultar_correo", kind: "SOBRARIA_EN_GOBERNADO" }], null));
  });

  it("ensena quien la reconocio y por que; un 409 recarga la lista y deja el mensaje", async () => {
    const reconocida: ShadowDifference = {
      ...DIFERENCIA, estado: "ESPERADA", reconocidaEn: "2026-11-10T12:00:00Z", reconocidaPor: "u1",
      motivoReconocido: "NO_ASIGNADA", nota: "Ana ya no agenda: lo hace la recepcion",
    };
    acciones.diferencias
      .mockResolvedValueOnce({ ok: true, valor: [DIFERENCIA] })
      .mockResolvedValue({ ok: true, valor: [reconocida] });
    acciones.reconocer.mockResolvedValue({
      ok: false, conflicto: true, mensaje: "Alguna de esas diferencias ya no es la misma: vuelve a revisarla",
    });
    pintar();
    const region = within(screen.getByRole("region", { name: "Diferencias de la sombra" }));
    await waitFor(() => expect(region.getByText("Agendar cita")).toBeTruthy());

    fireEvent.click(region.getByRole("checkbox", { name: "Ana: Agendar cita" }));
    fireEvent.click(region.getByRole("button", { name: "Volver a pendientes" }));

    await waitFor(() => expect(region.getByText(/ya no es la misma/)).toBeTruthy());
    await waitFor(() => expect(region.getByText(/Ana ya no agenda: lo hace la recepcion/)).toBeTruthy());
    expect(region.getByText("Esperada")).toBeTruthy();
  });

  it("una excepcion de modulo se conserva o se retira (con confirmacion y la version del agente)", async () => {
    acciones.decidir.mockResolvedValue({ ok: true, valor: null });
    acciones.preparacion.mockResolvedValue({ ok: true, valor: preparacion() });
    acciones.herramientasDelAgente.mockResolvedValue({ ok: true, valor: { version: "v7" } });
    acciones.cambiarHerramientas.mockResolvedValue({ ok: true, valor: { version: "v8" } });
    pintar();
    const region = within(screen.getByRole("region", { name: "Excepciones de modulo" }));
    await waitFor(() => expect(region.getByText(/Heredada sin su modulo/)).toBeTruthy());

    fireEvent.click(region.getByRole("button", { name: "Conservar como excepcion" }));
    await waitFor(() => expect(acciones.decidir).toHaveBeenCalledWith(NEGOCIO, ANA, "registrar_pqrs", true));

    fireEvent.click(region.getByRole("button", { name: "Retirar herramienta" }));
    expect(acciones.cambiarHerramientas).not.toHaveBeenCalled();
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Retirar" }));
    await waitFor(() => expect(acciones.cambiarHerramientas).toHaveBeenCalledWith(NEGOCIO, ANA,
      { version: "v7", agregar: [], quitar: ["registrar_pqrs"], marcarRevisadas: [] }));
  });

  it("en GOBERNADO no ensena requisitos y solo ofrece volver a LEGADO; sin lectura lo dice", () => {
    pintar(preparacion({ modo: "GOBERNADO", transiciones: ["LEGADO"], sombraDesde: null }));
    expect(screen.queryByRole("list", { name: "Requisitos para GOBERNADO" })).toBeNull();
    expect(screen.getByRole("button", { name: "Volver a LEGADO" })).toBeTruthy();
    cleanup();

    pintar(null);
    expect(screen.getByText("No se pudo leer el modo de este negocio.")).toBeTruthy();
  });
});
