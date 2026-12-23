import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";

import { ConectaWhatsapp } from "./conecta-whatsapp";

afterEach(cleanup);

it("un solo boton, que abre la ventana de conexion", () => {
  render(<ConectaWhatsapp />);
  expect(screen.getByRole("heading", { name: "Conecta tu WhatsApp para empezar" })).toBeTruthy();
  expect(screen.getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual([
    "/ajustes/cuentas/whatsapp?conectar=1",
  ]);
});
