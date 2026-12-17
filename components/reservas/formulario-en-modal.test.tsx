import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { FormularioDeReservas } from "@/lib/api";

const guardar = vi.fn();
const importar = vi.fn();
vi.mock("@/lib/actions/reservas", () => ({
  guardarFormularioDeReservasAction: (...a: unknown[]) => guardar(...a),
  importarFormularioDeReservasAction: (...a: unknown[]) => importar(...a),
}));

const { FormularioEnModal } = await import("./formulario-en-modal");

const HOJA = "https://docs.google.com/spreadsheets/d/13jh14hxAKjeaw_4Ocz2wOKirESGvFHSQryGz9hk371M/edit";
// Con la maquina cargada (la suite entera, el push) la transicion tarda mas
// que el segundo que espera waitFor por defecto.
const ESPERA = { timeout: 5000 };
const vacio: FormularioDeReservas = { url: "", activa: false, ultimaLectura: null, ultimoError: null, filas: [] };

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("Formulario de Google de reservas (Pachamama, 29-oct-2026)", () => {
  it("se conecta con el enlace de la hoja, se lee ya y muestra lo que entro y lo que hay que revisar", async () => {
    const conectado = { ...vacio, url: HOJA, activa: true };
    guardar.mockResolvedValueOnce({ ok: true, formulario: conectado });
    importar.mockResolvedValueOnce({
      ok: true,
      resumen: { nuevas: 1, yaEstaban: 0, noEntraron: 1, error: null },
      formulario: {
        ...conectado,
        ultimaLectura: new Date().toISOString(),
        filas: [
          { nombre: "Ana Prueba", telefono: "573100000001", inicio: "2026-10-31T23:40:00Z", personas: 6, resultado: "NUEVA", detalle: null, reservationId: "r1", importadaEn: new Date().toISOString() },
          { nombre: "Beto", telefono: "573100000002", inicio: null, personas: 4, resultado: "NO_ENTRO", detalle: "Falta la hora.", reservationId: null, importadaEn: new Date().toISOString() },
        ],
      },
    });
    render(<FormularioEnModal businessId="b" formulario={vacio} puedeEditar />);

    fireEvent.click(screen.getByRole("button", { name: /Formulario de Google/ }));
    fireEvent.change(screen.getByLabelText("Enlace de la hoja de respuestas"), { target: { value: HOJA } });
    fireEvent.click(screen.getByRole("button", { name: "Conectar" }));
    await waitFor(() => expect(screen.getByText(/lee esta hoja cada 5 minutos/)).toBeTruthy(), ESPERA);
    expect(guardar).toHaveBeenCalledWith("b", HOJA, true);

    // El boton sigue apagado mientras termina el guardado: pulsarlo antes no hace nada
    // (con la maquina cargada pasaba) y la prueba siguiente heredaba su respuesta.
    const leer = screen.getByRole("button", { name: "Leer ahora" }) as HTMLButtonElement;
    await waitFor(() => expect(leer.disabled).toBe(false), ESPERA);
    fireEvent.click(leer);
    await waitFor(() => expect(screen.getByText(/1 nuevas · 0 ya estaban · 1 para revisar/)).toBeTruthy(), ESPERA);
    expect(screen.getByText("Ana Prueba")).toBeTruthy();
    expect(screen.getByText("Entró")).toBeTruthy();
    expect(screen.getByText("Falta la hora.")).toBeTruthy();
    expect(screen.getByText("Revisar")).toBeTruthy();
  });

  it("si la hoja no esta compartida lo dice", async () => {
    importar.mockResolvedValueOnce({
      ok: true,
      resumen: { nuevas: 0, yaEstaban: 0, noEntraron: 0, error: "compartela como «Cualquier persona con el enlace»" },
      formulario: { ...vacio, url: HOJA, activa: true },
    });
    // Sin cambiar la hoja (PUT_AJUSTES_RESERVAS) pero con traer reservas (IMPORT_RESERVAS, permisos v2).
    render(
      <FormularioEnModal businessId="b" formulario={{ ...vacio, url: HOJA, activa: true }} puedeEditar={false} puedeImportar />,
    );
    fireEvent.click(screen.getByRole("button", { name: /Formulario de Google/ }));
    expect(screen.queryByRole("button", { name: "Guardar" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Leer ahora" }));
    await waitFor(() => expect(screen.getByText(/Cualquier persona con el enlace»$/)).toBeTruthy(), ESPERA);
  });
});
