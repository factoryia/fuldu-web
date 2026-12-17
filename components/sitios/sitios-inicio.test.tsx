import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { SiteModel, SiteProject, SiteUsage } from "@/types";

// Las acciones son de servidor: se prueba lo que la pantalla les manda y como
// muestra lo que devuelven, no el viaje al backend.
const crear = vi.fn();
const borrar = vi.fn();
vi.mock("@/lib/actions/sitios", () => ({
  createSiteProjectAction: (...args: unknown[]) => crear(...args),
  deleteSiteProjectAction: (...args: unknown[]) => borrar(...args),
  sendSiteMessageAction: vi.fn(),
  loadSiteUsageAction: vi.fn(),
}));
vi.mock("@/lib/sitios-cliente", () => ({
  cargarProyecto: vi.fn(),
  cargarFragmento: vi.fn(),
  revivirSandbox: vi.fn(),
}));

const push = vi.fn();
const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, refresh }) }));

// Los avisos van por sonner (como en Nextly).
const toastError = vi.fn();
vi.mock("sonner", () => ({
  toast: { error: (...a: unknown[]) => toastError(...a), success: vi.fn() },
  Toaster: () => null,
}));

const { HomePage } = await import("./nextly/home/home-page");

const NEGOCIO = "b0000000-0000-0000-0000-000000000001";

const MODELOS: SiteModel[] = [
  { key: "claude-sonnet", label: "Claude Sonnet", description: "El que mejor diseña.", available: false },
  { key: "gpt-5-mini", label: "GPT-5 mini", description: "Rápido y barato.", available: true },
  { key: "kimi", label: "Kimi K2", description: "Bueno con código.", available: true },
];

const USO: SiteUsage = { used: 3, limit: 100, remaining: 97, resetsAt: "2026-11-01T05:00:00Z" };

const p = (id: string, name: string, updatedAt: string): SiteProject => ({
  id,
  name,
  createdAt: "2026-09-01T10:00:00Z",
  updatedAt,
});
const PROYECTOS = [
  p("1", "Panadería", "2026-10-01T10:00:00Z"),
  p("2", "Tienda de ropa", "2026-10-09T10:00:00Z"),
  p("3", "Landing Al Carbón", "2026-10-05T10:00:00Z"),
];

function pintar(extra: Partial<Parameters<typeof HomePage>[0]> = {}) {
  return render(
    <HomePage businessId={NEGOCIO} projects={PROYECTOS} models={MODELOS} usage={USO} puedeEditar {...extra} />,
  );
}

const cuadro = () => screen.getByLabelText("Describe tu sitio") as HTMLTextAreaElement;
const crearBoton = () => screen.getByRole("button", { name: "Crear sitio" }) as HTMLButtonElement;

beforeEach(() => {
  crear.mockReset().mockResolvedValue({ ok: true, id: "p-nuevo" });
  borrar.mockReset().mockResolvedValue({ ok: true });
  push.mockReset();
  refresh.mockReset();
  toastError.mockReset();
});

afterEach(() => cleanup());

describe("crear un sitio", () => {
  it("deshabilita los modelos no disponibles y elige el primero que si", () => {
    pintar();

    const chip = screen.getByRole("button", { name: "Modelo" });
    expect(chip.textContent).toContain("GPT-5 mini");
    fireEvent.click(chip);

    const opciones = within(screen.getByRole("listbox", { name: "Modelos" })).getAllByRole("option");
    expect(opciones.map((o) => [o.textContent?.includes("No disponible"), (o as HTMLButtonElement).disabled])).toEqual([
      [true, true],
      [false, false],
      [false, false],
    ]);
    expect(opciones[1].getAttribute("aria-selected")).toBe("true");
    expect(screen.getByText("Rápido y barato.")).toBeTruthy();
  });

  it("muestra los creditos que quedan en el aviso de arriba", () => {
    pintar();

    expect(screen.getByText("Te quedan 97 créditos de 100 este mes")).toBeTruthy();
  });

  it("manda el pedido con el modelo elegido y abre el proyecto", async () => {
    pintar();

    fireEvent.change(cuadro(), { target: { value: "  Landing para mi panadería  " } });
    fireEvent.click(screen.getByRole("button", { name: "Modelo" }));
    fireEvent.click(screen.getByRole("option", { name: /Kimi K2/ }));
    expect(screen.getByRole("button", { name: "Modelo" }).textContent).toContain("Kimi K2");

    await waitFor(() => expect(crearBoton().disabled).toBe(false));
    fireEvent.click(crearBoton());

    await waitFor(() => expect(push).toHaveBeenCalledWith("/admin/sitios/p-nuevo"));
    expect(crear).toHaveBeenCalledWith(NEGOCIO, "Landing para mi panadería", "kimi");
  });

  it("las sugerencias llenan el cuadro sin enviar", async () => {
    pintar();

    fireEvent.click(screen.getByRole("button", { name: "Tienda de ropa" }));
    expect(cuadro().value).toContain("tienda de ropa");
    await waitFor(() => expect(crearBoton().disabled).toBe(false));
    expect(crear).not.toHaveBeenCalled();
  });

  it("si se acabaron los creditos lo dice y no deja enviar", async () => {
    pintar({ usage: { ...USO, used: 100, remaining: 0 } });

    expect(screen.getByText("Se acabaron los créditos de este mes")).toBeTruthy();
    fireEvent.change(cuadro(), { target: { value: "Una tienda" } });
    // Con texto valido sigue apagado.
    await new Promise((r) => setTimeout(r, 0));
    expect(crearBoton().disabled).toBe(true);
  });

  it("muestra el aviso de creditos agotados que devuelve el servidor (402)", async () => {
    crear.mockResolvedValue({ ok: false, message: "Se acabaron los créditos de este mes" });
    pintar();

    fireEvent.change(cuadro(), { target: { value: "Una tienda" } });
    await waitFor(() => expect(crearBoton().disabled).toBe(false));
    fireEvent.click(crearBoton());

    await waitFor(() => expect(toastError).toHaveBeenCalledWith("Se acabaron los créditos de este mes"));
    expect(push).not.toHaveBeenCalled();
  });

  it("no envia un pedido vacio", async () => {
    pintar();

    expect(crearBoton().disabled).toBe(true);
    fireEvent.change(cuadro(), { target: { value: "   " } });
    fireEvent.submit(crearBoton().closest("form")!);
    await new Promise((r) => setTimeout(r, 0));
    expect(crear).not.toHaveBeenCalled();
    expect(crearBoton().disabled).toBe(true);
  });

  it("sin permiso de administrar se ve el cuadro pero no se crea", () => {
    pintar({ puedeEditar: false });

    expect(cuadro().disabled).toBe(true);
    expect(cuadro().placeholder).toBe("Solo quien administra el negocio puede crear sitios.");
    expect(screen.queryByRole("button", { name: "Tienda de ropa" })).toBeNull();
  });
});

describe("la lista de sitios", () => {
  it("pone el mas reciente primero y enlaza cada uno a su vista", () => {
    pintar({ puedeEditar: false });

    const lista = screen.getByRole("list");
    const enlaces = within(lista).getAllByRole("link");
    expect(enlaces.map((a) => a.textContent)).toEqual(["Tienda de ropa", "Landing Al Carbón", "Panadería"]);
    expect(enlaces[0].getAttribute("href")).toBe("/admin/sitios/2");
    // Sin permiso no hay menu para borrar.
    expect(screen.queryByRole("button", { name: /Opciones de/ })).toBeNull();
  });

  it("muestra seis y el resto con Ver todos", () => {
    const muchos = Array.from({ length: 8 }, (_, i) => p(`x${i}`, `Sitio ${i}`, `2026-10-0${i + 1}T10:00:00Z`));
    pintar({ projects: muchos });

    expect(within(screen.getByRole("list")).getAllByRole("listitem")).toHaveLength(6);
    fireEvent.click(screen.getByRole("button", { name: "Ver todos" }));
    expect(within(screen.getByRole("list")).getAllByRole("listitem")).toHaveLength(8);
  });

  it("sin sitios lo dice", () => {
    pintar({ projects: [] });

    expect(screen.getByText("Todavía no tienes sitios")).toBeTruthy();
  });

  it("borra uno despues de confirmar", async () => {
    const confirmar = vi.spyOn(window, "confirm").mockReturnValue(true);
    pintar();

    fireEvent.click(screen.getByRole("button", { name: "Opciones de Panadería" }));
    fireEvent.click(screen.getByRole("button", { name: "Borrar sitio" }));

    await waitFor(() => expect(borrar).toHaveBeenCalledWith(NEGOCIO, "1"));
    expect(confirmar).toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByText("Panadería")).toBeNull());
    confirmar.mockRestore();
  });

  it("no borra si se cancela", () => {
    const confirmar = vi.spyOn(window, "confirm").mockReturnValue(false);
    pintar();

    fireEvent.click(screen.getByRole("button", { name: "Opciones de Panadería" }));
    fireEvent.click(screen.getByRole("button", { name: "Borrar sitio" }));

    expect(borrar).not.toHaveBeenCalled();
    confirmar.mockRestore();
  });
});
