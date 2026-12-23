import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { DocumentoDeProfesiograma, EstadoDeVersion, FuenteDeProfesiogramas } from "@/types";

const guardar = vi.fn();
const traer = vi.fn();
const refrescar = vi.fn();
const router = { refresh: refrescar, push: vi.fn(), replace: vi.fn() };
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/lib/actions/profesiogramas", () => ({
  guardarFuenteAction: (...a: unknown[]) => guardar(...a),
  sincronizarAction: (...a: unknown[]) => traer(...a),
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

  it("la lectura sigue sola: muestra cuántos van y se actualiza mientras falten", () => {
    vi.useFakeTimers();
    try {
      abrir([doc("a", "REVIEW_REQUIRED"), doc("b", "PROCESSING"), doc("c", "PROCESSING")], conectada);
      expect(screen.getByText(/van 1 de 3.*puedes cerrar esta página/)).toBeTruthy();
      expect(screen.queryByRole("button", { name: /^Leer/ })).toBeNull();
      vi.advanceTimersByTime(20_000);
      expect(refrescar).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it("con todo leído no se queda preguntando", () => {
    vi.useFakeTimers();
    try {
      abrir([doc("a", "REVIEW_REQUIRED")], conectada);
      vi.advanceTimersByTime(60_000);
      expect(refrescar).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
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
