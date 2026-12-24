import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const acciones = vi.hoisted(() => ({ proponerRespuestaAction: vi.fn(), enviarPropuestaAction: vi.fn() }));
vi.mock("@/lib/actions/propuestas", () => acciones);

import { RespuestaPropuesta } from "./respuesta-propuesta";

beforeEach(() => {
  vi.clearAllMocks();
  acciones.proponerRespuestaAction.mockResolvedValue({ propuesta: { texto: "Son $30.000", hasta: "t0" } });
  acciones.enviarPropuestaAction.mockResolvedValue({ ok: true });
});
afterEach(cleanup);

it("al enviar se quita, y vuelve cuando el cliente escribe otra vez", async () => {
  const { rerender } = render(<RespuestaPropuesta conversationId="c1" ultimoMensaje="t0" />);
  fireEvent.click(screen.getByRole("button", { name: "Proponer respuesta" }));
  fireEvent.click(await screen.findByRole("button", { name: "Enviar respuesta" }));
  await waitFor(() => expect(screen.queryByRole("button")).toBeNull());
  rerender(<RespuestaPropuesta conversationId="c1" ultimoMensaje="t1" />);
  expect(screen.getByRole("button", { name: "Proponer respuesta" })).toBeTruthy();
});

it("si llega otro mensaje avisa sin borrar lo propuesto", async () => {
  const { rerender } = render(<RespuestaPropuesta conversationId="c1" ultimoMensaje="t0" />);
  fireEvent.click(screen.getByRole("button", { name: "Proponer respuesta" }));
  await screen.findByText("Son $30.000");
  rerender(<RespuestaPropuesta conversationId="c1" ultimoMensaje="t1" />);
  expect(screen.getByRole("alert").textContent).toMatch(/mensaje nuevo/);
  expect(screen.getByText("Son $30.000")).toBeTruthy();
});
