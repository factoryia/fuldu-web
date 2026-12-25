import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

const loginAction = vi.hoisted(() => vi.fn());
vi.mock("@/lib/actions/auth", () => ({ loginAction }));

import { LoginForm } from "./login-form";

afterEach(cleanup);

it("si se corta la conexion al entrar, el formulario sigue ahi con el correo y el motivo", async () => {
  loginAction.mockRejectedValue(new TypeError("Failed to fetch"));
  render(<LoginForm />);
  fireEvent.change(screen.getByLabelText("Correo electronico"), { target: { value: "ana@example.com" } });
  fireEvent.change(screen.getByLabelText("Contrasena"), { target: { value: "x" } });
  fireEvent.click(screen.getByRole("button", { name: "Entrar" }));
  expect(await screen.findByText(/No se pudo conectar con el servidor/)).toBeTruthy();
  expect(screen.getByLabelText<HTMLInputElement>("Correo electronico").value).toBe("ana@example.com");
});
