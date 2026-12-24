import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Bot, Plus } from "lucide-react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { alPreguntarADuu, filtrarAcciones } from "@/lib/buscador";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

const { BuscadorDeAcciones } = await import("./buscador-de-acciones");

beforeAll(() => {
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.open = true;
  };
});

afterEach(() => {
  cleanup();
  push.mockClear();
});

const crear = [{ id: "c", label: "Crear agente", href: "/agentes/nuevo", icon: Plus }];
const pantallas = [
  { id: "a", label: "Agentes", href: "/agentes", icon: Bot },
  { id: "n", label: "Analítica", href: "/analitica", icon: Bot, alias: "reportes" },
];

function abrir(props?: Partial<Parameters<typeof BuscadorDeAcciones>[0]>) {
  render(<BuscadorDeAcciones crear={crear} pantallas={pantallas} puedePreguntar puedeBuscarChats {...props} />);
  fireEvent.keyDown(window, { key: "k", ctrlKey: true });
  return screen.getByRole("combobox");
}

describe("filtrarAcciones", () => {
  it("no distingue tildes y encuentra por alias", () => {
    expect(filtrarAcciones(pantallas, "analitica").map((a) => a.id)).toEqual(["n"]);
    expect(filtrarAcciones(pantallas, "REPOR").map((a) => a.id)).toEqual(["n"]);
  });
});

describe("BuscadorDeAcciones", () => {
  it("se abre con Ctrl+K, filtra y Enter lleva a la pantalla", () => {
    const caja = abrir();
    fireEvent.change(caja, { target: { value: "anali" } });
    fireEvent.keyDown(caja, { key: "Enter" });
    expect(push).toHaveBeenCalledWith("/analitica");
    expect(screen.queryByRole("combobox")).toBeNull();
  });

  it("las flechas cambian la fila elegida", () => {
    const caja = abrir();
    fireEvent.keyDown(caja, { key: "ArrowDown" });
    fireEvent.keyDown(caja, { key: "Enter" });
    expect(push).toHaveBeenCalledWith("/agentes");
  });

  it("lo que no es una pantalla se le puede pedir a Duu", () => {
    const oido = vi.fn();
    const dejar = alPreguntarADuu(oido);
    const caja = abrir();
    fireEvent.change(caja, { target: { value: "cuanto vendimos ayer" } });
    fireEvent.click(screen.getByText(/Pedirle a Duu/));
    expect(oido).toHaveBeenCalledWith("cuanto vendimos ayer");
    dejar();
  });

  it("sin permiso no ofrece a Duu", () => {
    const caja = abrir({ puedePreguntar: false });
    fireEvent.change(caja, { target: { value: "zzz" } });
    expect(screen.queryByText(/Pedirle a Duu/)).toBeNull();
  });
});
