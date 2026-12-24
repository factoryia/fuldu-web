import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const preguntar = vi.fn();
const leerFoto = vi.fn();
vi.mock("@/lib/actions/propuestas", () => ({ proponerRespuestaAction: vi.fn(), enviarPropuestaAction: vi.fn() }));
vi.mock("@/lib/actions/aprendizajes", () => ({ aprobar: vi.fn(), descartar: vi.fn() }));
vi.mock("@/lib/actions/asistente", () => ({
  preguntarAlAsistente: (...a: unknown[]) => preguntar(...a),
  leerFotoParaElAsistente: (...a: unknown[]) => leerFoto(...a),
  renovarImagenDelAsistente: vi.fn(),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));

const { AsistenteWorkspace } = await import("./asistente-workspace");

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn();
  preguntar.mockReset().mockResolvedValue({ respuesta: "Lleva optometría.", imagenes: [] });
  leerFoto.mockReset();
});
afterEach(cleanup);

function abrir() {
  render(
    <AsistenteWorkspace
      businessId="b1"
      instalados={[]}
      modelo={null}
      portada={{
        saludo: "Hola",
        recado: "",
        puedePreguntar: true,
        estadoDeChats: "",
        porAprobar: {
          businessId: "b1",
          puedeResponder: true,
          totalChats: 0,
          chats: [],
          puedeAprender: true,
          totalAprendizajes: 0,
          aprendizajes: [],
        },
        agentes: [],
        verAgentes: false,
      }}
    />,
  );
  fireEvent.change(screen.getByLabelText("Foto para el asistente"), {
    target: { files: [new File(["x"], "orden.jpg", { type: "image/jpeg" })] },
  });
}

it("la foto se lee y lo que dice le llega al asistente, a la vista de quien pregunta", async () => {
  leerFoto.mockResolvedValue({ lectura: "Empresa: UNO\nCargo: Operario" });
  abrir();
  await screen.findByText("Lleva optometría.", {}, { timeout: 4000 });
  expect(preguntar.mock.calls[0][1]).toContain("Empresa: UNO\nCargo: Operario");
  expect(screen.getByText(/Cargo: Operario/)).toBeTruthy();
});

it("si no se pudo leer, lo dice y no pregunta nada", async () => {
  leerFoto.mockResolvedValue({ error: "Tómala de nuevo" });
  abrir();
  await waitFor(() => expect(screen.getByText("Tómala de nuevo")).toBeTruthy());
  expect(preguntar).not.toHaveBeenCalled();
});
