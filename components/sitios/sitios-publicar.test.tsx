import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { FuenteSitiosProvider, FUENTE_REAL, type FuenteSitios } from "./nextly/fuente";
import type { SitePublication, SitePublishState } from "@/types";

vi.mock("@/lib/actions/sitios", () => ({}));
vi.mock("@/lib/sitios-cliente", () => ({}));
const toastError = vi.fn();
const toastOk = vi.fn();
vi.mock("sonner", () => ({
  toast: { error: (...a: unknown[]) => toastError(...a), success: (...a: unknown[]) => toastOk(...a) },
}));

const { PublicarPanel, pedidoDeArreglo } = await import("./nextly/projects/components/publicar-panel");

const NEGOCIO = "b1";
const PROYECTO = "p1";

const pub = (status: SitePublication["status"], extra: Partial<SitePublication> = {}): SitePublication => ({
  id: `pub-${status}`,
  projectId: PROYECTO,
  status,
  error: null,
  files: 45,
  createdAt: "2026-10-12T20:00:00Z",
  finishedAt: "2026-10-12T20:01:00Z",
  ...extra,
});

const ESTADO: SitePublishState = {
  live: null,
  latest: null,
  url: "https://zyntek-sas.mezzi.app",
  domains: [],
  dnsTarget: "sitios.mezzi.app",
};

function pintar(
  fuente: Partial<FuenteSitios>,
  props: {
    hayVersion?: boolean;
    puedeEditar?: boolean;
    onPedirALaIA?: (t: string) => Promise<boolean>;
    version?: { id: string; title: string | null } | null;
  } = {},
) {
  return render(
    <FuenteSitiosProvider value={{ ...FUENTE_REAL, ...fuente }}>
      <PublicarPanel businessId={NEGOCIO} projectId={PROYECTO} hayVersion={props.hayVersion ?? true}
        puedeEditar={props.puedeEditar ?? true} onPedirALaIA={props.onPedirALaIA} version={props.version} />
    </FuenteSitiosProvider>,
  );
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("PUB-09 publicar el sitio desde el proyecto", () => {
  it("sin publicar: publica la version y muestra que esta en curso", async () => {
    const publicar = vi.fn().mockResolvedValue({ ok: true, publication: pub("PENDING", { finishedAt: null }) });
    pintar({ cargarPublicacion: async () => ({ ok: true, state: ESTADO }), publicar });

    const boton = await screen.findByRole("button", { name: /Publicar esta versión/ });
    fireEvent.click(boton);

    await waitFor(() => expect(publicar).toHaveBeenCalledWith(NEGOCIO, PROYECTO, undefined));
    expect((await screen.findByRole("status")).textContent).toContain("Publicando");
    expect((screen.getByRole("button", { name: /Publicar/ }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("publica la version que se esta viendo, no la ultima (The Body Shop, 21-oct-2026)", async () => {
    const publicar = vi.fn().mockResolvedValue({ ok: true, publication: pub("PENDING", { finishedAt: null }) });
    pintar(
      { cargarPublicacion: async () => ({ ok: true, state: { ...ESTADO, live: pub("LIVE"), latest: pub("LIVE") } }), publicar },
      { version: { id: "v-buena", title: "Tienda Online" } },
    );

    fireEvent.click(await screen.findByRole("button", { name: "Publicar «Tienda Online»" }));

    await waitFor(() => expect(publicar).toHaveBeenCalledWith(NEGOCIO, PROYECTO, "v-buena"));
  });

  it("publicado: muestra la direccion para abrir y copiar, y ofrece publicar de nuevo", async () => {
    pintar({ cargarPublicacion: async () => ({ ok: true, state: { ...ESTADO, live: pub("LIVE"), latest: pub("LIVE") } }) });

    expect((await screen.findByRole("link", { name: "Abrir el sitio publicado" })).getAttribute("href")).toBe(
      "https://zyntek-sas.mezzi.app",
    );
    expect(screen.getByText("https://zyntek-sas.mezzi.app")).toBeTruthy();
    expect(screen.getByRole("button", { name: /Publicar de nuevo/ })).toBeTruthy();
  });

  it("si fallo, dice por que (con la frase para la IA) y el sitio anterior sigue a la vista", async () => {
    const fallida = pub("FAILED", { error: "Pidele a la IA: \"cambia la pagina de cada producto a /producto?id=\"" });
    pintar({ cargarPublicacion: async () => ({ ok: true, state: { ...ESTADO, live: pub("LIVE"), latest: fallida } }) });

    expect((await screen.findByRole("alert")).textContent).toContain("/producto?id=");
    expect(screen.getByRole("link", { name: "Abrir el sitio publicado" })).toBeTruthy();
  });

  it("SIT-20 si fallo, un boton le pide el arreglo a la IA con la frase del error", async () => {
    const error = "Este sitio usa paginas con [id]. Pidele a la IA: \"borra la carpeta app/producto/[id] y haz la pagina de cada producto en app/producto/page.tsx con /producto?id=, para poder publicar\".\n\n./app/producto/[id]/page.tsx";
    const pedir = vi.fn().mockResolvedValue(true);
    pintar({ cargarPublicacion: async () => ({ ok: true, state: { ...ESTADO, latest: pub("FAILED", { error }) } }) },
      { onPedirALaIA: pedir });

    fireEvent.click(await screen.findByRole("button", { name: /Pedirle a la IA que lo arregle/ }));
    await waitFor(() => expect(pedir).toHaveBeenCalledWith(
      "Borra la carpeta app/producto/[id] y haz la pagina de cada producto en app/producto/page.tsx con /producto?id=, para poder publicar.",
    ));
    expect(pedidoDeArreglo("Module not found: x")).toContain("Module not found: x");
  });

  it("sin version o sin permiso no deja publicar, y lo explica", async () => {
    pintar({ cargarPublicacion: async () => ({ ok: true, state: ESTADO }) }, { hayVersion: false });
    expect(((await screen.findByRole("button", { name: /Publicar esta versión/ })) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText(/Cuando la IA termine la primera versión/)).toBeTruthy();
    cleanup();

    pintar({ cargarPublicacion: async () => ({ ok: true, state: ESTADO }) }, { puedeEditar: false });
    expect(((await screen.findByRole("button", { name: /Publicar esta versión/ })) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText(/no incluye publicar sitios/)).toBeTruthy();
  });

  it("dominio propio: explica el DNS, agrega, verifica y muestra por que no conecto", async () => {
    const agregarDominio = vi.fn().mockResolvedValue({
      ok: true,
      domain: { id: "d1", domain: "www.zyntek.co", verified: false, verifiedAt: null, checkError: null, url: "https://www.zyntek.co" },
    });
    const verificarDominio = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        domain: { id: "d1", domain: "www.zyntek.co", verified: false, verifiedAt: null,
          checkError: "Tu dominio todavia no apunta a ningun lado.", url: "https://www.zyntek.co" },
      })
      .mockResolvedValueOnce({
        ok: true,
        domain: { id: "d1", domain: "www.zyntek.co", verified: true, verifiedAt: "2026-10-12T21:00:00Z",
          checkError: null, url: "https://www.zyntek.co" },
      });
    pintar({ cargarPublicacion: async () => ({ ok: true, state: ESTADO }), agregarDominio, verificarDominio });

    expect((await screen.findAllByText("sitios.mezzi.app")).length).toBeGreaterThan(0);
    fireEvent.change(screen.getByLabelText("Tu dominio"), { target: { value: "www.zyntek.co" } });
    fireEvent.click(screen.getByRole("button", { name: "Agregar" }));
    await waitFor(() => expect(agregarDominio).toHaveBeenCalledWith(NEGOCIO, "www.zyntek.co"));
    expect(await screen.findByText("Sin verificar")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Verificar/ }));
    expect(await screen.findByText(/todavia no apunta/)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Verificar/ }));
    expect(await screen.findByText("Conectado")).toBeTruthy();
    expect(toastOk).toHaveBeenCalledWith("www.zyntek.co quedó conectado");
  });

  it("un error del backend al agregar sale en un aviso", async () => {
    pintar({
      cargarPublicacion: async () => ({ ok: true, state: ESTADO }),
      agregarDominio: async () => ({ ok: false, message: "Ese dominio ya esta conectado a otro negocio." }),
    });
    fireEvent.change(await screen.findByLabelText("Tu dominio"), { target: { value: "www.ajeno.co" } });
    fireEvent.click(screen.getByRole("button", { name: "Agregar" }));
    await waitFor(() => expect(toastError).toHaveBeenCalledWith("Ese dominio ya esta conectado a otro negocio."));
  });
});
