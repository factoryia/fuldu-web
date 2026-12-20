import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/actions/asistente", () => ({ preguntarAlAsistente: vi.fn() }));

const { GuiaDeConexion } = await import("./guia-de-conexion");

afterEach(cleanup);

describe("GuiaDeConexion", () => {
  it("acompana la ventana de Meta: la trae al frente y deja avanzar de paso", () => {
    const onMostrarMeta = vi.fn();
    render(<GuiaDeConexion businessId="b" modo="api" onMostrarMeta={onMostrarMeta} onCerrar={vi.fn()} />);

    expect(screen.getByText("Paso 1 de 7")).toBeTruthy();
    fireEvent.click(screen.getByText("Mostrar la ventana de Meta"));
    expect(onMostrarMeta).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByText("Siguiente paso"));
    expect(screen.getByText("Paso 2 de 7")).toBeTruthy();
  });
});
