import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import type { SiteFragment, SiteMessage, SiteModel, SiteProject, SiteUsage } from "@/types";

const enviar = vi.fn();
const usoAction = vi.fn();
vi.mock("@/lib/actions/sitios", () => ({
  sendSiteMessageAction: (...args: unknown[]) => enviar(...args),
  loadSiteUsageAction: (...args: unknown[]) => usoAction(...args),
  createSiteProjectAction: vi.fn(),
  deleteSiteProjectAction: vi.fn(),
}));

// Lo que el navegador pide a /api/sitios: aqui, dobles.
const cargarProyecto = vi.fn();
const cargarFragmento = vi.fn();
const revivirSandbox = vi.fn();
vi.mock("@/lib/sitios-cliente", () => ({
  cargarProyecto: (...args: unknown[]) => cargarProyecto(...args),
  cargarFragmento: (...args: unknown[]) => cargarFragmento(...args),
  revivirSandbox: (...args: unknown[]) => revivirSandbox(...args),
}));

const toastError = vi.fn();
vi.mock("sonner", () => ({
  toast: { error: (...a: unknown[]) => toastError(...a), success: vi.fn() },
  Toaster: () => null,
}));

const { ProjectView } = await import("./nextly/projects/views/project-view");
const { limpiarCacheDeSandbox } = await import("./nextly/projects/components/fragment-web");

const NEGOCIO = "b0000000-0000-0000-0000-000000000001";
const URL_SANDBOX = "https://3000-abc123.e2b.app";

const MODELOS: SiteModel[] = [
  { key: "gpt-5-mini", label: "GPT-5 mini", description: "Rápido.", available: true },
];
const USO: SiteUsage = { used: 1, limit: 100, remaining: 99, resetsAt: "2026-11-01T05:00:00Z" };

const FRAGMENTO = { id: "f1", title: "Landing de la panadería", sandboxUrl: URL_SANDBOX };

function mensaje(id: string, extra: Partial<SiteMessage>): SiteMessage {
  return {
    id,
    role: "USER",
    type: "RESULT",
    content: id,
    model: "gpt-5-mini",
    createdAt: "2026-10-10T10:00:00Z",
    fragment: null,
    ...extra,
  };
}

const CHAT: SiteMessage[] = [
  mensaje("m1", { content: "Una landing para mi panadería" }),
  mensaje("m2", { role: "ASSISTANT", content: "Listo: portada, menú y horario.", fragment: FRAGMENTO }),
  mensaje("m3", { content: "Ponle un botón de WhatsApp" }),
  mensaje("m4", { role: "ASSISTANT", type: "ERROR", content: "No pude terminar esta versión." }),
];

const PROYECTO: SiteProject = {
  id: "p1",
  name: "Panadería",
  createdAt: "2026-10-10T10:00:00Z",
  updatedAt: "2026-10-10T10:05:00Z",
  working: false,
};

function pintar(extra: Partial<Parameters<typeof ProjectView>[0]> = {}) {
  return render(
    <ProjectView
      businessId={NEGOCIO}
      project={PROYECTO}
      messages={CHAT}
      models={MODELOS}
      usage={USO}
      puedeEditar
      {...extra}
    />,
  );
}

const enviarBoton = () => screen.getByRole("button", { name: "Enviar" }) as HTMLButtonElement;

beforeAll(() => {
  // jsdom no trae ResizeObserver (paneles redimensionables y tooltips de Radix).
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
});

beforeEach(() => {
  limpiarCacheDeSandbox();
  enviar.mockReset();
  toastError.mockReset();
  usoAction.mockReset().mockResolvedValue({ ok: true, usage: { ...USO, used: 2, remaining: 98 } });
  cargarProyecto.mockReset().mockResolvedValue({ ok: true, project: PROYECTO, messages: CHAT });
  revivirSandbox.mockReset().mockResolvedValue({ ok: true, sandboxUrl: URL_SANDBOX, restored: false });
  cargarFragmento.mockReset();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("el chat del sitio", () => {
  it("separa lo que pidio el negocio de lo que contesto la IA, con la tarjeta de la version", () => {
    pintar();

    const chat = screen.getByRole("list", { name: "Conversación" });
    const items = within(chat).getAllByRole("listitem");
    expect(items.map((li) => li.dataset.rol)).toEqual(["USER", "ASSISTANT", "USER", "ASSISTANT"]);
    expect(within(items[0]).getByText("Una landing para mi panadería")).toBeTruthy();

    // La version de la ultima respuesta se abre sola y su tarjeta lo dice.
    const tarjeta = within(items[1]).getByRole("button", { name: /Versión: Landing de la panadería/ });
    expect(tarjeta.getAttribute("aria-pressed")).toBe("true");
    expect(tarjeta.textContent).toContain("Viéndola ahora");

    // El error se marca como tal y no trae tarjeta.
    expect(within(items[3]).getByText("No pude terminar esta versión.")).toBeTruthy();
    expect(within(items[3]).getByText("No se pudo:")).toBeTruthy();
    expect(within(items[3]).queryByRole("button")).toBeNull();

    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.getByRole("heading", { name: "Panadería" })).toBeTruthy();
  });

  it("con el proyecto trabajando muestra el aviso de generando y no deja pedir otro cambio", async () => {
    pintar({ project: { ...PROYECTO, working: true }, messages: CHAT.slice(0, 2) });

    expect(screen.getByRole("status").textContent).toContain("Generando tu sitio");
    fireEvent.change(screen.getByLabelText("Pide un cambio"), { target: { value: "Más grande el logo" } });
    await new Promise((r) => setTimeout(r, 0));
    expect(enviarBoton().disabled).toBe(true);
    expect(enviarBoton().title).toBe("Espera a que termine la versión que se está generando");

    // La ultima version se abre sola en la vista previa.
    expect(await screen.findByTitle("Vista previa: Landing de la panadería")).toBeTruthy();
  });

  it("al pedir un cambio lo agrega al chat, pasa a generando y descuenta un credito", async () => {
    enviar.mockResolvedValue({ ok: true, message: mensaje("m9", { content: "Cambia los colores a verde" }) });
    pintar({ messages: CHAT.slice(0, 2) });
    expect(screen.getByText("Te quedan 99 créditos de 100 este mes.")).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Pide un cambio"), { target: { value: "Cambia los colores a verde" } });
    await waitFor(() => expect(enviarBoton().disabled).toBe(false));
    fireEvent.click(enviarBoton());

    await waitFor(() => expect(screen.getByRole("status").textContent).toContain("Generando tu sitio"));
    // Sale de la version que se esta viendo (la ultima, que se abrio sola).
    expect(enviar).toHaveBeenCalledWith(NEGOCIO, "p1", "Cambia los colores a verde", "gpt-5-mini", "f1");
    expect(screen.getByText("Cambia los colores a verde")).toBeTruthy();
    await waitFor(() => expect(screen.getByText("Te quedan 98 créditos de 100 este mes.")).toBeTruthy());
  });

  it("SIT-22 el cambio sale de la version abierta: si es una anterior lo dice y manda su id", async () => {
    const v2 = { id: "f2", title: "Con botón de WhatsApp", sandboxUrl: "https://3000-zzz.e2b.app", parentId: "f1" };
    const chat = [...CHAT.slice(0, 3), mensaje("m5", { role: "ASSISTANT", content: "Hecho.", fragment: v2 })];
    enviar.mockResolvedValue({ ok: true, message: mensaje("m9", { content: "Otro color" }) });
    pintar({ messages: chat });

    // Abierta la ultima: es la base y no hay aviso de "anterior".
    const aviso = () => screen.getByText(/Pides cambios sobre/).textContent;
    await waitFor(() => expect(aviso()).toBe("Pides cambios sobre «Con botón de WhatsApp»"));

    // Abre la primera version: el cambio saldra de ella.
    fireEvent.click(screen.getByRole("button", { name: /Versión: Landing de la panadería/ }));
    await waitFor(() => expect(aviso()).toBe("Pides cambios sobre «Landing de la panadería» (una anterior)"));

    fireEvent.change(screen.getByLabelText("Pide un cambio"), { target: { value: "Otro color" } });
    await waitFor(() => expect(enviarBoton().disabled).toBe(false));
    fireEvent.click(enviarBoton());
    await waitFor(() => expect(enviar).toHaveBeenCalledWith(NEGOCIO, "p1", "Otro color", "gpt-5-mini", "f1"));
  });

  it("SIT-22 una version pedida desde una vieja dice de cual salio; la que sigue a la anterior no", () => {
    const v2 = { id: "f2", title: "Con botón de WhatsApp", sandboxUrl: null, parentId: "f1" };
    const v3 = { id: "f3", title: "Colores verdes", sandboxUrl: null, parentId: "f1" };
    pintar({
      messages: [
        ...CHAT.slice(0, 3),
        mensaje("m5", { role: "ASSISTANT", content: "Hecho.", fragment: v2 }),
        mensaje("m6", { content: "Desde la primera, colores verdes" }),
        mensaje("m7", { role: "ASSISTANT", content: "Hecho.", fragment: v3 }),
      ],
    });

    expect(screen.getByRole("button", { name: /Versión: Con botón de WhatsApp/ }).textContent).not.toContain("Sobre");
    expect(screen.getByRole("button", { name: /Versión: Colores verdes/ }).textContent).toContain(
      "Sobre «Landing de la panadería»",
    );
  });

  it("SIT-22 una version de antes de la continuidad se marca: puede estar incompleta", async () => {
    // De antes de V258: la segunda version no dice de cual salio.
    const vieja = { id: "f2", title: "Con botón de WhatsApp", sandboxUrl: null };
    pintar({
      messages: [...CHAT.slice(0, 3), mensaje("m5", { role: "ASSISTANT", content: "Hecho.", fragment: vieja })],
    });

    expect(screen.getByRole("button", { name: /Versión: Con botón de WhatsApp/ }).textContent).toContain(
      "Puede estar incompleta",
    );
    expect(screen.getByRole("button", { name: /Versión: Landing de la panadería/ }).textContent).not.toContain(
      "incompleta",
    );
    await waitFor(() =>
      expect(screen.getByText(/Pides cambios sobre/).textContent).toBe(
        "Pides cambios sobre «Con botón de WhatsApp» · puede estar incompleta",
      ),
    );
  });

  it("si ya hay una version en curso (409) lo explica", async () => {
    enviar.mockResolvedValue({ ok: false, message: "Espera a que termine la versión que se está generando" });
    pintar({ messages: CHAT.slice(0, 2) });

    fireEvent.change(screen.getByLabelText("Pide un cambio"), { target: { value: "Otro cambio" } });
    await waitFor(() => expect(enviarBoton().disabled).toBe(false));
    fireEvent.click(enviarBoton());

    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith("Espera a que termine la versión que se está generando"),
    );
  });

  it("SIT-15 si pega el codigo de una pagina dice por que no deja enviar y que pegue el enlace", async () => {
    pintar({ messages: CHAT.slice(0, 2) });
    const html = `<html lang="es"><head><title>Urbrands</title></head><body>${"<div>x</div>".repeat(500)}</body></html>`;

    fireEvent.change(screen.getByLabelText("Pide un cambio"), { target: { value: `quiero que sea asi ${html}` } });
    const aviso = await screen.findByRole("alert");
    expect(aviso.textContent).toContain("Eso es el código de una página");
    expect(aviso.textContent).toContain("Pega mejor su enlace");
    expect(enviarBoton().disabled).toBe(true);

    fireEvent.change(screen.getByLabelText("Pide un cambio"), {
      target: { value: "que se vea como https://urbrandsclothing.com con pagina de cada producto" },
    });
    await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
    await waitFor(() => expect(enviarBoton().disabled).toBe(false));
  });

  it("sin creditos (402) lo dice en la barra y no deja enviar", async () => {
    pintar({ usage: { ...USO, used: 100, remaining: 0 } });

    expect(screen.getByText("Se acabaron los créditos de este mes.")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Pide un cambio"), { target: { value: "Otro cambio" } });
    await new Promise((r) => setTimeout(r, 0));
    expect(enviarBoton().disabled).toBe(true);
  });

  it("pregunta por el chat cada 5 s y abre la version nueva cuando llega", async () => {
    vi.useFakeTimers();
    const nueva = { id: "f2", title: "Con botón de WhatsApp", sandboxUrl: "https://3000-zzz.e2b.app" };
    cargarProyecto.mockResolvedValue({
      ok: true,
      project: { ...PROYECTO, working: false },
      messages: [...CHAT.slice(0, 3), mensaje("m5", { role: "ASSISTANT", content: "Hecho.", fragment: nueva })],
    });
    pintar({ project: { ...PROYECTO, working: true }, messages: CHAT.slice(0, 3) });
    expect(cargarProyecto).not.toHaveBeenCalled();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });

    expect(cargarProyecto).toHaveBeenCalledWith("p1");
    expect(screen.queryByRole("status")).toBeNull();
    expect(
      screen.getByRole("button", { name: /Versión: Con botón de WhatsApp/ }).getAttribute("aria-pressed"),
    ).toBe("true");
    expect(revivirSandbox).toHaveBeenLastCalledWith("f2");
  });

  it("SIT-29 al terminar sin version trae el uso real: el credito devuelto vuelve a la barra", async () => {
    vi.useFakeTimers();
    usoAction.mockResolvedValue({ ok: true, usage: USO });
    cargarProyecto.mockResolvedValue({
      ok: true,
      project: { ...PROYECTO, working: false },
      messages: [
        ...CHAT.slice(0, 3),
        mensaje("m5", {
          role: "ASSISTANT",
          type: "ERROR",
          content: "No pude terminar. No se te cobro este pedido: el credito se devuelve.",
        }),
      ],
    });
    pintar({ project: { ...PROYECTO, working: true }, messages: CHAT.slice(0, 3), usage: { ...USO, used: 2, remaining: 98 } });
    expect(screen.getByText("Te quedan 98 créditos de 100 este mes.")).toBeTruthy();
    expect(usoAction).not.toHaveBeenCalled();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });

    expect(usoAction).toHaveBeenCalledWith(NEGOCIO);
    expect(screen.getByText("Te quedan 99 créditos de 100 este mes.")).toBeTruthy();
  });

  it("sin permiso de administrar se ve todo pero no se piden cambios", () => {
    pintar({ usage: null, puedeEditar: false });

    const cuadro = screen.getByLabelText("Pide un cambio") as HTMLTextAreaElement;
    expect(cuadro.disabled).toBe(true);
    expect(cuadro.placeholder).toBe("Solo quien administra el negocio puede pedir cambios.");
    expect(screen.queryByRole("progressbar")).toBeNull();
  });
});

describe("una version", () => {
  const ARCHIVOS: SiteFragment = {
    ...FRAGMENTO,
    files: {
      "app/page.tsx": 'export default function Page() {\n  return <h1>Panadería</h1>;\n}\n',
      "app/globals.css": "body { color: red; }",
      "components/hero.tsx": "export const Hero = () => null;",
    },
  };

  it("muestra la vista previa con la URL del sandbox, para copiar o abrir aparte", async () => {
    pintar();

    const iframe = (await screen.findByTitle("Vista previa: Landing de la panadería")) as HTMLIFrameElement;
    expect(iframe.getAttribute("src")).toBe(URL_SANDBOX);
    expect(revivirSandbox).toHaveBeenCalledWith("f1");

    expect(screen.getByRole("button", { name: new RegExp(URL_SANDBOX.replace(/\./g, "\\.")) })).toBeTruthy();
    const abrir = screen.getByRole("link", { name: "Abrir en una pestaña nueva" });
    expect(abrir.getAttribute("href")).toBe(URL_SANDBOX);
    expect(abrir.getAttribute("target")).toBe("_blank");
  });

  it("si el sandbox se revivio usa la URL nueva", async () => {
    revivirSandbox.mockResolvedValue({ ok: true, sandboxUrl: "https://3000-nuevo.e2b.app", restored: true });
    pintar();

    await waitFor(() =>
      expect(screen.getByTitle("Vista previa: Landing de la panadería").getAttribute("src")).toBe(
        "https://3000-nuevo.e2b.app",
      ),
    );
    // La barra de arriba tambien cambia (un render despues del iframe: con
    // toda la suite corriendo a veces llega tarde, asi que se espera).
    await waitFor(() =>
      expect(screen.getByRole("link", { name: "Abrir en una pestaña nueva" }).getAttribute("href")).toBe(
        "https://3000-nuevo.e2b.app",
      ),
    );
  });

  it("si no se puede revivir prueba con la URL guardada", async () => {
    revivirSandbox.mockResolvedValue({ ok: false, status: 502, message: "E2B caido" });
    pintar();

    const iframe = (await screen.findByTitle("Vista previa: Landing de la panadería")) as HTMLIFrameElement;
    expect(iframe.getAttribute("src")).toBe(URL_SANDBOX);
  });

  it("en Codigo pinta el arbol de los archivos y abre la pagina principal", async () => {
    cargarFragmento.mockResolvedValue({ ok: true, fragment: ARCHIVOS });
    pintar();

    fireEvent.mouseDown(screen.getByRole("tab", { name: "Código" }));

    const arbol = await screen.findByRole("navigation", { name: "Archivos" });
    expect(cargarFragmento).toHaveBeenCalledWith("f1");
    const nombres = within(arbol)
      .getAllByRole("button")
      .map((b) => b.textContent);
    expect(nombres).toEqual(["app", "globals.css", "page.tsx", "components", "hero.tsx"]);

    // La pagina principal abierta, con colores.
    expect(within(arbol).getByRole("button", { name: "page.tsx" }).getAttribute("aria-current")).toBe("true");
    const codigo = document.querySelector("pre.codigo-sitio") as HTMLElement;
    expect(codigo.dataset.lang).toBe("tsx");
    expect(codigo.textContent).toContain("return <h1>Panadería</h1>;");
    expect(codigo.querySelector(".token.keyword")).not.toBeNull();

    fireEvent.click(within(arbol).getByRole("button", { name: "globals.css" }));
    expect((document.querySelector("pre.codigo-sitio") as HTMLElement).dataset.lang).toBe("css");
    expect(screen.getByTitle("app/globals.css")).toBeTruthy();

    // Plegar una carpeta esconde sus archivos.
    fireEvent.click(within(arbol).getByRole("button", { name: "components" }));
    expect(within(arbol).queryByRole("button", { name: "hero.tsx" })).toBeNull();
  });

  it("sin version todavia lo dice", () => {
    pintar({ messages: CHAT.slice(0, 1) });

    expect(screen.getByText("Generando tu sitio…", { selector: "p" })).toBeTruthy();
    cleanup();
    pintar({ messages: [] });
    expect(screen.getByText("Todavía no hay una versión")).toBeTruthy();
    expect(revivirSandbox).not.toHaveBeenCalled();
  });
});
