import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { LoginForm } from "./login-form";

/**
 * La pantalla de entrar, cuando la cuenta pide el codigo del telefono.
 *
 * Lo que se comprueba es lo que no puede fallar: que con el reto puesto NO se
 * vuelve a pedir la contrasena -ya paso- y que el reto viaja en el formulario.
 * Sin el reto, el segundo paso no tiene forma de saber de quien es, y el
 * unico camino seria volver a empezar.
 */
// La accion es de servidor y arrastra `server-only`: aqui se prueba la
// pantalla, no el viaje al backend.
vi.mock("@/lib/actions/auth", () => ({
  loginAction: vi.fn(async () => ({})),
}));

vi.mock("next/navigation", () => ({
  unstable_rethrow: vi.fn(),
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "/login",
}));

afterEach(cleanup);

describe("el segundo paso al entrar", () => {
  it("con reto pide el codigo y no la contrasena", () => {
    render(<LoginForm reto={{ challengeId: "reto-1", nombre: "Santiago" }} />);

    expect(screen.getByLabelText(/Digito 1 de 6/i)).toBeTruthy();
    expect(screen.getByText(/Codigo de verificacion/i)).toBeTruthy();
    expect(screen.queryByLabelText(/Contrasena/i)).toBeNull();
    expect(screen.queryByLabelText(/Correo/i)).toBeNull();
  });

  it("saluda por su nombre: ya se sabe quien es, solo falta el codigo", () => {
    render(<LoginForm reto={{ challengeId: "reto-1", nombre: "Santiago" }} />);
    expect(screen.getByText(/Hola, Santiago/)).toBeTruthy();
  });

  it("el reto viaja en el formulario", () => {
    const { container } = render(<LoginForm reto={{ challengeId: "reto-1" }} />);
    const oculto = container.querySelector('input[name="challengeId"]');
    expect(oculto?.getAttribute("value")).toBe("reto-1");
  });

  it("puede pasar a un codigo de respaldo: el telefono se pierde", () => {
    render(<LoginForm reto={{ challengeId: "reto-1" }} />);
    fireEvent.click(screen.getByRole("button", { name: /codigo de respaldo/i }));

    expect(screen.getByLabelText(/Codigo de respaldo/i)).toBeTruthy();
    expect(screen.queryByLabelText(/Digito 1 de 6/i)).toBeNull();
  });

  it("formatea el codigo de respaldo con el guion a la mitad", () => {
    render(<LoginForm reto={{ challengeId: "reto-1" }} />);
    fireEvent.click(screen.getByRole("button", { name: /codigo de respaldo/i }));

    const campo = screen.getByLabelText(/Codigo de respaldo/i);
    fireEvent.change(campo, { target: { value: "ab3dk9m2" } });
    expect((campo as HTMLInputElement).value).toBe("ab3d-k9m2");
  });

  it("sin reto, la pantalla de siempre: correo y contrasena", () => {
    render(<LoginForm />);

    expect(screen.getByLabelText(/Correo/i)).toBeTruthy();
    expect(screen.queryByLabelText(/Codigo de verificacion/i)).toBeNull();
    expect(screen.queryByLabelText(/Digito 1 de 6/i)).toBeNull();
  });
});
