import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { DocumentoDeProfesiograma, EstadoDeVersion, FuenteDeProfesiogramas } from "@/types";

const guardar = vi.fn();
const traer = vi.fn();
const leer = vi.fn();
vi.mock("@/lib/actions/profesiogramas", () => ({
  guardarFuenteAction: (...a: unknown[]) => guardar(...a),
  sincronizarAction: (...a: unknown[]) => traer(...a),
  procesarPendientesAction: (...a: unknown[]) => leer(...a),
  subirProfesiogramaAction: vi.fn(),
  consultarProfesiogramaAction: vi.fn(),
  confirmarConsultaAction: vi.fn(),
  escalarConsultaAction: vi.fn(),
}));

const { PantallaDeProfesiogramas } = await import("./pantalla-de-profesiogramas");
const { direccion } = await import("./pasos-de-profesiogramas");

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const doc = (id: string, estadoUltima: EstadoDeVersion): DocumentoDeProfesiograma => ({
  id, origen: "CODESOFT", sourceId: id, empresa: `Empresa ${id}`, codigo: null, archivo: `${id}.xlsx`, activoEnFuente: true,
  modificadoEn: null, vistoEn: null, ultimaVersion: `v${id}`, estadoUltima, ultimaCreada: null,
});
const conectada: FuenteDeProfesiogramas = {
  configurada: true, baseUrl: "https://intranet.ejemplo.co", usuario: "medicina", macroProceso: "3", subdocumento: "14",
  habilitada: true, ultima: null, ultimaBuena: null, verificada: false,
};

function abrir(documentos: DocumentoDeProfesiograma[], fuente: FuenteDeProfesiogramas | null, administra = true) {
  render(<PantallaDeProfesiogramas businessId="b1" documentos={documentos} fuente={fuente} consulta administra={administra} />);
}

describe("Pantalla de profesiogramas", () => {
  it("sin conectar abre en el paso 1 y guarda la dirección limpia con los números de siempre", async () => {
    guardar.mockResolvedValue({ ok: true, valor: conectada });
    abrir([], null);
    expect(screen.queryByRole("button", { name: "Traer documentos" })).toBeNull();
    fireEvent.change(screen.getByLabelText("Dirección de la intranet"), { target: { value: "intranet.ejemplo.co/admin/index.php" } });
    fireEvent.change(screen.getByLabelText("Usuario"), { target: { value: "medicina" } });
    fireEvent.change(screen.getByLabelText("Clave"), { target: { value: "prueba" } });
    fireEvent.click(screen.getByRole("button", { name: "Conectar" }));
    await waitFor(() =>
      expect(guardar).toHaveBeenCalledWith("b1", {
        baseUrl: "https://intranet.ejemplo.co", usuario: "medicina", clave: "prueba", macroProceso: "3", subdocumento: "14", habilitada: true,
      }),
    );
  });

  it("conectada y vacía: el paso siguiente es traer los documentos", async () => {
    traer.mockResolvedValue({ ok: false, message: "La intranet no respondió." });
    abrir([], conectada);
    expect(screen.queryByLabelText("Clave")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Traer documentos" }));
    expect(await screen.findByText("La intranet no respondió.")).toBeTruthy();
  });

  it("lee por tandas hasta que no queda ninguno", async () => {
    leer.mockResolvedValueOnce({ ok: true, valor: 2 }).mockResolvedValueOnce({ ok: true, valor: 1 }).mockResolvedValue({ ok: true, valor: 0 });
    abrir([doc("a", "PROCESSING"), doc("b", "PROCESSING"), doc("c", "PROCESSING")], conectada);
    fireEvent.click(screen.getByRole("button", { name: "Leer los 3" }));
    expect(await screen.findByText(/Se leyeron 3/)).toBeTruthy();
    expect(leer).toHaveBeenCalledTimes(3);
  });

  it("si una tanda falla se detiene y dice cuántos van", async () => {
    leer.mockResolvedValueOnce({ ok: true, valor: 2 }).mockResolvedValue({ ok: false, message: "No se pudo" });
    abrir([doc("a", "PROCESSING")], conectada);
    fireEvent.click(screen.getByRole("button", { name: "Leer el que falta" }));
    expect(await screen.findByText(/Ya se leyeron 2/)).toBeTruthy();
    expect(leer).toHaveBeenCalledTimes(2);
  });

  it("con uno validado abre en Consultar; la lista pone primero lo que hay que revisar", () => {
    abrir([doc("a", "VALIDATED_ACTIVE"), doc("b", "REVIEW_REQUIRED")], conectada);
    expect(screen.getByRole("button", { name: "Consultar profesiograma" })).toBeTruthy();
    fireEvent.click(screen.getByRole("tab", { name: "Documentos" }));
    expect(screen.getAllByRole("link").map((l) => l.getAttribute("href"))).toEqual([
      "/profesiogramas/versiones/vb", "/profesiogramas/versiones/va",
    ]);
  });

  it("la auxiliar sin nada validado ve por qué no puede consultar, sin pasos que no le tocan", () => {
    abrir([], null, false);
    expect(screen.getByText("Todavía no hay nada para consultar")).toBeTruthy();
    expect(screen.queryByText("Conecta la intranet")).toBeNull();
  });

  it("la dirección se limpia", () => {
    expect(direccion(" https://a.co/admin/index.php ")).toBe("https://a.co");
    expect(direccion("a.co")).toBe("https://a.co");
    expect(direccion("")).toBe("");
  });
});
