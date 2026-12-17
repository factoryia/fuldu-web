import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AiPerformance } from "./ai-performance";
import { OpsMetrics } from "./ops-metrics";

vi.mock("next/link", () => ({
  default: ({ children, href, ...resto }: { children: React.ReactNode; href: string }) => (
    <a href={href} {...resto}>
      {children}
    </a>
  ),
}));

afterEach(cleanup);

describe("contadores del inicio", () => {
  it("rotulan lo que se cuenta: esperando, derivadas, respondidas; nada de 'escaladas' ni 'atendidas'", () => {
    render(<OpsMetrics esperando={12} esperandoMas15={7} derivadas={2} respondidasHoy={30} />);

    expect(screen.getByText("Esperando respuesta")).toBeTruthy();
    expect(screen.getByText("Esperan hace +15 min")).toBeTruthy();
    expect(screen.getByText("Derivadas sin atender")).toBeTruthy();
    expect(screen.getByText("Respondidas hoy")).toBeTruthy();
    expect(screen.getByText("12")).toBeTruthy();
    expect(screen.queryByText(/Escaladas/)).toBeNull();
    expect(screen.queryByText(/Atendidas/)).toBeNull();
  });

  it("sin datos del servidor dicen 'sin datos' en vez de pintar un cero", () => {
    render(<OpsMetrics esperando={null} esperandoMas15={null} derivadas={null} respondidasHoy={null} />);

    expect(screen.getAllByText("—")).toHaveLength(4);
    expect(screen.getAllByText("Sin datos por ahora")).toHaveLength(4);
    expect(screen.queryByText("0")).toBeNull();
  });
});

describe("tarjeta de IA y equipo", () => {
  const mensajes = { total: 100, ia: 30, equipo: 70, pctIa: 30 };

  it("habla de mensajes, no de casos resueltos, y no inventa motivos de escalamiento", () => {
    render(<AiPerformance mensajes={mensajes} derivadas={2} agenteListo />);

    expect(screen.getByText("30%")).toBeTruthy();
    expect(screen.getByText("de los mensajes a clientes los escribio la IA")).toBeTruthy();
    expect(screen.queryByText(/Resuelto autom/i)).toBeNull();
    // Los tres motivos que estaban escritos a mano en el codigo.
    expect(screen.queryByText(/solicit/i)).toBeNull();
    expect(screen.queryByText(/no encontrada/i)).toBeNull();
    expect(screen.queryByText(/Solicitud comercial/i)).toBeNull();
    expect(screen.getByText("Derivadas a una persona sin atender")).toBeTruthy();
    expect(screen.getByText("2")).toBeTruthy();
  });

  it("sin mensajes en el periodo no pinta un 0% como si fuera un resultado", () => {
    render(<AiPerformance mensajes={{ total: 0, ia: 0, equipo: 0, pctIa: null }} derivadas={0} agenteListo />);

    expect(screen.queryByText("0%")).toBeNull();
    expect(screen.getByText(/ningun mensaje a clientes/i)).toBeTruthy();
  });

  it("sin datos de analitica lo dice", () => {
    render(<AiPerformance mensajes={null} derivadas={null} agenteListo />);

    expect(screen.getByText("Sin datos de mensajes por ahora.")).toBeTruthy();
    expect(screen.getByText("—")).toBeTruthy();
  });
});
