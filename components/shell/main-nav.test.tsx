import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { NavLinks } from "@/components/layout/nav-links";
import { MainNav } from "./main-nav";

/**
 * La entrada "Pruebas" de Mensajes, en el menu de escritorio y en el del
 * celular: solo para quien puede probar el agente (PUT_AGENTES).
 */
let PARAMS = new URLSearchParams();
vi.mock("next/navigation", () => ({
  usePathname: () => "/inbox",
  useSearchParams: () => PARAMS,
}));

afterEach(() => {
  cleanup();
  PARAMS = new URLSearchParams();
});

type Quien = { role: "AGENT" | "BUSINESS_OWNER"; permissions: string[] };

const MENUS = [
  ["escritorio", (q: Quien) => render(<MainNav {...q} sinLeer={3} archivadas={0} />)],
  ["celular", (q: Quien) => render(<NavLinks {...q} sinLeer={3} />)],
] as const;

const pruebas = () => screen.queryByRole("link", { name: "Pruebas" });
const chats = () => screen.getByRole("link", { name: /^Chats/ });

describe.each(MENUS)("Pruebas en el menu de %s", (_nombre, pintar) => {
  it("un vendedor sin el permiso no la ve", () => {
    pintar({ role: "AGENT", permissions: ["GET_CHATS", "GET_AGENTES"] });
    expect(pruebas()).toBeNull();
  });

  it("quien puede probar el agente y el dueno, si", () => {
    pintar({ role: "AGENT", permissions: ["GET_CHATS", "PUT_AGENTES"] });
    expect(pruebas()?.getAttribute("href")).toBe("/inbox?pruebas=1");
    cleanup();
    pintar({ role: "BUSINESS_OWNER", permissions: [] });
    expect(pruebas()).not.toBeNull();
  });

  it("se marca ella y no Chats", () => {
    PARAMS = new URLSearchParams("pruebas=1");
    pintar({ role: "BUSINESS_OWNER", permissions: [] });
    expect(pruebas()?.getAttribute("aria-current")).toBe("page");
    expect(chats().getAttribute("aria-current")).toBeNull();

    cleanup();
    PARAMS = new URLSearchParams();
    pintar({ role: "BUSINESS_OWNER", permissions: [] });
    expect(pruebas()?.getAttribute("aria-current")).toBeNull();
    expect(chats().getAttribute("aria-current")).toBe("page");
  });
});

it("en el celular Canales sale una vez, y solo para quien los administra", () => {
  render(<NavLinks role="BUSINESS_OWNER" />);
  expect(screen.getAllByRole("link", { name: "Canales" }).map((a) => a.getAttribute("href"))).toEqual([
    "/ajustes/cuentas",
  ]);
  cleanup();
  render(<NavLinks role="AGENT" permissions={["GET_CHATS"]} />);
  expect(screen.queryByRole("link", { name: "Canales" })).toBeNull();
});
