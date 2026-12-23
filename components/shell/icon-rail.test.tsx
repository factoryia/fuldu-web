import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { COOKIE_SIDEBAR_PRINCIPAL, railContraido } from "@/lib/shell-sidebar";

let RUTA = "/inicio";
vi.mock("next/navigation", () => ({
  usePathname: () => RUTA,
}));

const { IconRail } = await import("./icon-rail");

afterEach(() => {
  cleanup();
  RUTA = "/inicio";
  document.cookie = `${COOKIE_SIDEBAR_PRINCIPAL}=; path=/; max-age=0`;
});

function renderRail(props?: Partial<Parameters<typeof IconRail>[0]>) {
  return render(
    <IconRail
      brandName="Punto Hogar"
      role="BUSINESS_OWNER"
      modules={["CATALOG", "AGENDA"]}
      userName="Gabriel Lopez"
      userEmail="gabriel@puntohogar.co"
      {...props}
    />,
  );
}

describe("railContraido", () => {
  it("arranca abierto por defecto cuando no hay cookie o dice abierto", () => {
    expect(railContraido(undefined)).toBe(false);
    expect(railContraido(null)).toBe(false);
    expect(railContraido("abierto")).toBe(false);
  });

  it("solo se contrae cuando la cookie dice contraido", () => {
    expect(railContraido("contraido")).toBe(true);
  });
});

describe("IconRail", () => {
  it("arranca abierto por defecto y muestra la marca y los nombres", () => {
    renderRail();

    const nav = screen.getByRole("navigation", { name: "Navegacion principal" });
    expect(nav.hasAttribute("data-contraido")).toBe(false);

    const toggle = screen.getByRole("button", { name: "Contraer menú" });
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByText("Punto Hogar")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Bandeja" })).toBeTruthy();
    expect(screen.queryByRole("tooltip", { name: "Bandeja" })).toBeNull();
  });

  it("se contrae y se vuelve a abrir al pulsar el boton y guarda la cookie", () => {
    renderRail();

    const nav = screen.getByRole("navigation", { name: "Navegacion principal" });
    fireEvent.click(screen.getByRole("button", { name: "Contraer menú" }));

    expect(nav.hasAttribute("data-contraido")).toBe(true);
    expect(screen.getByRole("button", { name: "Expandir menú" }).getAttribute("aria-expanded")).toBe("false");
    expect(screen.getByRole("tooltip", { name: "Bandeja" })).toBeTruthy();
    expect(document.cookie).toContain(`${COOKIE_SIDEBAR_PRINCIPAL}=contraido`);

    fireEvent.click(screen.getByRole("button", { name: "Expandir menú" }));

    expect(nav.hasAttribute("data-contraido")).toBe(false);
    expect(document.cookie).toContain(`${COOKIE_SIDEBAR_PRINCIPAL}=abierto`);
  });

  it("alterna con Ctrl+B y Cmd+B", () => {
    renderRail();

    const nav = screen.getByRole("navigation", { name: "Navegacion principal" });
    const ctrlB = new KeyboardEvent("keydown", { key: "b", ctrlKey: true, bubbles: true, cancelable: true });
    fireEvent(window, ctrlB);

    expect(ctrlB.defaultPrevented).toBe(true);
    expect(nav.hasAttribute("data-contraido")).toBe(true);
    expect(document.cookie).toContain(`${COOKIE_SIDEBAR_PRINCIPAL}=contraido`);

    const cmdB = new KeyboardEvent("keydown", { key: "B", metaKey: true, bubbles: true, cancelable: true });
    fireEvent(window, cmdB);

    expect(cmdB.defaultPrevented).toBe(true);
    expect(nav.hasAttribute("data-contraido")).toBe(false);
    expect(document.cookie).toContain(`${COOKIE_SIDEBAR_PRINCIPAL}=abierto`);
  });

  it("no intercepta Ctrl+B dentro de un editor contentEditable", () => {
    renderRail();

    const editor = document.createElement("div");
    editor.contentEditable = "true";
    // En jsdom isContentEditable no siempre refleja contentEditable="true" sin definirlo.
    Object.defineProperty(editor, "isContentEditable", { value: true });
    document.body.appendChild(editor);

    const nav = screen.getByRole("navigation", { name: "Navegacion principal" });
    const ctrlB = new KeyboardEvent("keydown", { key: "b", ctrlKey: true, bubbles: true, cancelable: true });
    fireEvent(editor, ctrlB);

    expect(ctrlB.defaultPrevented).toBe(false);
    expect(nav.hasAttribute("data-contraido")).toBe(false);
    editor.remove();
  });

  it("respeta contraidoInicial cuando llega desde la cookie del servidor", () => {
    renderRail({ contraidoInicial: true });

    const nav = screen.getByRole("navigation", { name: "Navegacion principal" });
    expect(nav.hasAttribute("data-contraido")).toBe(true);
    expect(screen.getByRole("button", { name: "Expandir menú" })).toBeTruthy();
  });
});

describe("Canales en el menu principal", () => {
  it("la ve quien administra canales y no un asesor", () => {
    renderRail();
    expect(screen.getByRole("link", { name: "Canales" }).getAttribute("href")).toBe("/ajustes/cuentas");
    cleanup();
    renderRail({ role: "AGENT", permissions: ["GET_CHATS"] });
    expect(screen.queryByRole("link", { name: "Canales" })).toBeNull();
  });

  it("dentro de un canal se marca ella y no Bandeja", () => {
    RUTA = "/ajustes/cuentas/whatsapp";
    renderRail();
    expect(screen.getByRole("link", { name: "Canales" }).getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("link", { name: "Bandeja" }).getAttribute("aria-current")).toBeNull();
  });
});
