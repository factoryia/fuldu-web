import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { InboxEstado } from "@/lib/inbox-nav";
import { CANAL_A, conteos, etiqueta, hilo, NEGOCIO } from "@/lib/pruebas/bandeja";
import type { Conversation } from "@/types";

/**
 * El filtro por etiqueta dentro de Archivados.
 *
 * Es la regresion del fallo: desde Archivados, elegir una etiqueta devolvia
 * conversaciones de la bandeja. El estado y la etiqueta compartian `?filtro=`,
 * asi que el id de la etiqueta borraba el `archivadas` y la lista se pintaba
 * con los hilos abiertos.
 *
 * Se mira desde la pantalla y de punta a punta: que URL produce que lista, que
 * se le pide al servidor y que enlaces quedan para seguir navegando.
 */

const LEAD = etiqueta("t-lead", "Lead caliente");
const OTRA = etiqueta("t-otra", "Cotizacion");

/** Lo que "hay en el negocio": abiertas y archivadas, con etiqueta y sin ella. */
const abiertaConLead = hilo(CANAL_A, "+573001", { id: "abierta-lead", displayName: "Ana" });
const archivadaConLead = hilo(CANAL_A, "+573002", {
  id: "archivada-lead",
  displayName: "Beto",
  status: "RESOLVED",
});
const abiertaSinNada = hilo(CANAL_A, "+573003", { id: "abierta-sola", displayName: "Carla" });
const archivadaSinNada = hilo(CANAL_A, "+573004", {
  id: "archivada-sola",
  displayName: "Dario",
  status: "RESOLVED",
});
abiertaConLead.tags = [LEAD];
archivadaConLead.tags = [LEAD];

const TODO = [abiertaConLead, archivadaConLead, abiertaSinNada, archivadaSinNada];

/** Lo que la pantalla le pide al servidor. */
type Pedido = { tagId?: string; estado?: InboxEstado; beforeId?: string };

/** Lo que "hay en la base" en cada prueba, del hilo mas reciente al mas viejo. */
let BASE: Conversation[] = TODO;
/** Hilos por pagina. La bandeja real pide 10. */
let POR_PAGINA = 50;

/**
 * El servidor, con las reglas de la consulta real: filtra por etiqueta y por
 * estado -sin estado, abiertas y archivadas mezcladas-, pagina con el cursor
 * y dice si queda mas. Es lo que hace que una prueba pueda fallar si la
 * pantalla vuelve a filtrar el estado sobre una pagina que no se pidio para
 * el.
 */
const pedidos: Pedido[] = [];
const cargarPagina = vi.fn(async (_negocio: string, opts: Pedido) => {
  pedidos.push({ tagId: opts.tagId, estado: opts.estado, beforeId: opts.beforeId });
  const filtrados = BASE.filter(
    (c) =>
      (!opts.tagId || c.tags.some((t) => t.id === opts.tagId)) &&
      (!opts.estado || c.status === (opts.estado === "archivadas" ? "RESOLVED" : "OPEN")),
  );
  const desde = opts.beforeId ? filtrados.findIndex((c) => c.id === opts.beforeId) + 1 : 0;
  const items = filtrados.slice(desde, desde + POR_PAGINA);
  return {
    ok: true as const,
    items,
    hasMore: desde + POR_PAGINA < filtrados.length,
    counts: conteos(2),
  };
});

vi.mock("@/lib/actions/inbox", () => ({
  deleteConversationsAction: vi.fn(),
  markReadManyAction: vi.fn(),
  loadInboxPageAction: (negocio: string, opts: Pedido) => cargarPagina(negocio, opts),
  // La busqueda en el servidor (con un termino escrito) no es de esta prueba.
  buscarEnLaBandejaAction: vi.fn(async () => ({ ok: true, items: [] })),
}));

let PARAMS = new URLSearchParams();
vi.mock("next/navigation", () => ({
  usePathname: () => "/inbox",
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => PARAMS,
}));

const { InboxPanel } = await import("./inbox-panel");

beforeEach(() => {
  pedidos.length = 0;
  cargarPagina.mockClear();
  BASE = TODO;
  POR_PAGINA = 50;
  // jsdom no trae IntersectionObserver y el panel lo usa para el "Cargar
  // mas". Este no dispara solo: las pruebas pulsan el boton.
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return [];
      }
    },
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

/**
 * La bandeja tal como la pinta la URL que se le pase.
 *
 * Por defecto con lo que manda el layout: la primera pagina de ABIERTAS.
 */
function pintar(
  query: string,
  items: Conversation[] = TODO.filter((c) => c.status === "OPEN"),
  hasMore = false,
) {
  PARAMS = new URLSearchParams(query);
  return render(
    <InboxPanel
      conversations={items}
      hasMore={hasMore}
      counts={conteos(2)}
      businessId={NEGOCIO}
      currentUserId="u1"
      canDelete={false}
      teamNames={{}}
      etiquetas={[LEAD, OTRA]}
    />,
  );
}

/** Los nombres de las conversaciones que se estan viendo. */
async function filas() {
  await waitFor(() => expect(screen.queryByText(/Cargando/)).toBeNull());
  return screen
    .queryAllByRole("listitem")
    .map((li) => li.textContent ?? "")
    .map((t) => ["Ana", "Beto", "Carla", "Dario"].find((n) => t.includes(n)) ?? t);
}

describe("la etiqueta filtra dentro del contexto", () => {
  it("la bandeja sin filtro son las abiertas", async () => {
    pintar("");

    expect(await filas()).toEqual(["Ana", "Carla"]);
  });

  it("Archivados sin filtro son las resueltas", async () => {
    pintar("estado=archivadas");

    expect(await filas()).toEqual(["Beto", "Dario"]);
  });

  it("bandeja + etiqueta: solo las ABIERTAS con esa etiqueta", async () => {
    pintar(`filtro=${LEAD.id}`);

    expect(await filas()).toEqual(["Ana"]);
    // Y la pagina se la pidio al servidor con la etiqueta y el estado, no se
    // recorto aqui.
    expect(pedidos).toEqual([{ tagId: LEAD.id, estado: "abiertas" }]);
  });

  it("Archivados + etiqueta: solo las ARCHIVADAS con esa etiqueta", async () => {
    pintar(`estado=archivadas&filtro=${LEAD.id}`);

    expect(await filas()).toEqual(["Beto"]);
    // Al servidor se le pide la pagina de la etiqueta DENTRO de Archivados.
    expect(pedidos).toEqual([{ tagId: LEAD.id, estado: "archivadas" }]);
  });

  it("el ?filtro=archivadas de antes sigue abriendo Archivados", async () => {
    pintar("filtro=archivadas");

    expect(await filas()).toEqual(["Beto", "Dario"]);
  });

  it("una etiqueta sin archivadas da cero, y no las abiertas de esa etiqueta", async () => {
    pintar(`estado=archivadas&filtro=${OTRA.id}`);

    expect(await filas()).toEqual([]);
    expect(screen.getByText("Sin Cotizacion archivadas")).toBeTruthy();
  });

  it("desde Archivados, los enlaces de la barra no sueltan el estado", async () => {
    pintar(`estado=archivadas&filtro=${LEAD.id}`);
    await filas();

    // El nombre de la etiqueta tambien aparece en la insignia de la fila; el
    // de la barra es el que enlaza a una lista.
    const lead = screen
      .getAllByRole("link", { name: /Lead caliente/ })
      .find((a) => a.getAttribute("href")?.startsWith("/inbox?"))!;
    const url = new URL(lead.getAttribute("href")!, "http://local");
    expect(url.searchParams.get("estado")).toBe("archivadas");
    expect(url.searchParams.get("filtro")).toBe(LEAD.id);
  });

  it("y el hilo que se abre desde ahi conserva el contexto entero", async () => {
    pintar(`estado=archivadas&filtro=${LEAD.id}`);
    await filas();

    const fila = screen.getByRole("link", { name: /Beto/ });
    expect(fila.getAttribute("href")).toBe(
      `/inbox/archivada-lead?estado=archivadas&filtro=${LEAD.id}`,
    );
  });
});

describe("la busqueda sigue respetando el contexto", () => {
  it("en la bandeja busca entre las abiertas", async () => {
    pintar("q=Beto");

    // Beto esta archivada: buscarla desde la bandeja no la saca.
    expect(await filas()).toEqual([]);
  });

  it("en Archivados busca entre las archivadas", async () => {
    pintar("estado=archivadas&q=Beto");

    expect(await filas()).toEqual(["Beto"]);
  });

  it("y en Archivados + etiqueta, entre las archivadas de esa etiqueta", async () => {
    pintar(`estado=archivadas&filtro=${LEAD.id}&q=Dario`);

    // Dario esta archivada pero no lleva la etiqueta.
    expect(await filas()).toEqual([]);
  });
});

/**
 * Tantos hilos en ese estado, del mas reciente al mas viejo y mas viejos que
 * todos los creados antes. Los nombres van con dos cifras para que ninguno
 * contenga a otro ("Archivada 01" no esta dentro de "Archivada 10").
 */
function muchos(cuantos: number, status: Conversation["status"], nombre: string) {
  return Array.from({ length: cuantos }, (_, i) => {
    const n = String(i + 1).padStart(2, "0");
    return hilo(CANAL_A, `+57311${nombre.length}${n}`, {
      id: `${nombre}-${n}`,
      displayName: `${nombre} ${n}`,
      status,
    });
  });
}

/** Cuales de esos hilos se estan viendo, en el orden en que salen. */
function visibles(de: Conversation[]) {
  return screen
    .queryAllByRole("listitem")
    .map((li) => de.find((c) => (li.textContent ?? "").includes(c.displayName))?.displayName)
    .filter((n): n is string => n !== undefined);
}

describe("Archivados lo pide el servidor: el caso de MvL", () => {
  /*
    En MvL los 112 hilos mas recientes estaban abiertos y el primer archivado
    en la posicion 113. La pantalla filtraba el estado sobre la primera pagina
    del negocio -diez abiertas-, Archivados salia vacio y, con la lista vacia,
    sin "Cargar mas". Aqui la primera pagina general tampoco tiene archivados
    y hay mas paginas detras.
  */
  it("sin archivados en la primera pagina, Archivados pide estado=archivadas y pinta las resueltas", async () => {
    const abiertas = muchos(12, "OPEN", "Abierta");
    const archivadas = muchos(3, "RESOLVED", "Archivada");
    BASE = [...abiertas, ...archivadas];
    POR_PAGINA = 10;

    // Lo que trae el layout: las diez mas recientes -todas abiertas- y mas detras.
    pintar("estado=archivadas", abiertas.slice(0, 10), true);

    await waitFor(() =>
      expect(visibles(archivadas)).toEqual(archivadas.map((c) => c.displayName)),
    );
    // Una sola peticion, la primera pagina DE ARCHIVADAS: no se bajan antes
    // las abiertas para buscar debajo.
    expect(pedidos).toEqual([{ estado: "archivadas" }]);
    expect(visibles(abiertas)).toEqual([]);
    expect(screen.queryByText("Sin conversaciones archivadas")).toBeNull();
  });

  it("la pagina siguiente de Archivados conserva estado=archivadas", async () => {
    const abiertas = muchos(12, "OPEN", "Abierta");
    const archivadas = muchos(15, "RESOLVED", "Archivada");
    // Y abiertas tambien por debajo: si la pagina siguiente se pidiera sin
    // estado, las traeria mezcladas.
    const viejas = muchos(5, "OPEN", "Vieja");
    BASE = [...abiertas, ...archivadas, ...viejas];
    POR_PAGINA = 10;
    pintar("estado=archivadas", abiertas.slice(0, 10), true);

    await waitFor(() =>
      expect(visibles(archivadas)).toEqual(archivadas.slice(0, 10).map((c) => c.displayName)),
    );

    fireEvent.click(screen.getByRole("button", { name: /Cargar mas/ }));

    await waitFor(() =>
      expect(visibles(archivadas)).toEqual(archivadas.map((c) => c.displayName)),
    );
    expect(pedidos).toEqual([
      { estado: "archivadas" },
      { estado: "archivadas", beforeId: archivadas[9].id },
    ]);
    expect(visibles([...abiertas, ...viejas])).toEqual([]);
    expect(screen.queryByRole("button", { name: /Cargar mas/ })).toBeNull();
  });
});
