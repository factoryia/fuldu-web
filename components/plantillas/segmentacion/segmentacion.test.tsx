import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { Resultado } from "@/lib/actions/segmentacion";
import type {
  SegmentationOptions,
  SegmentContactSearch,
  SegmentConversation,
  SegmentSearchResult,
  Tag,
} from "@/types";

// Las acciones son de servidor (importan lib/api, que es "server-only"). La
// pantalla las recibe inyectadas; esto solo evita cargar el modulo real.
vi.mock("@/lib/actions/segmentacion", () => ({
  buscarSegmentoAction: vi.fn(),
  cargarFilasAction: vi.fn(),
  ultimosMensajesAction: vi.fn(),
  buscarContactosAction: vi.fn(),
}));
vi.mock("@/lib/actions/campanas-de-plantillas", () => ({
  ajustesDeCampanasAction: vi.fn(),
  plantillasDeCampanaAction: vi.fn(),
  prepararCampanaAction: vi.fn(),
  confirmarCampanaAction: vi.fn(),
}));

const { Segmentacion } = await import("./segmentacion");

const NEGOCIO = "b0000000-0000-0000-0000-000000000001";
const AHORA = new Date("2026-10-22T15:00:00Z");

const LEAD: Tag = { id: "t-lead", name: "Lead", color: "#ff0000" };
const VIP: Tag = { id: "t-vip", name: "VIP", color: "#00ff00" };

const OPCIONES: SegmentationOptions = {
  timeZone: "America/Bogota",
  maxResults: 2000,
  pageSize: 25,
  channels: [{ id: "ch-1", number: "+573212341289" }],
};

function fila(i: number, extra: Partial<SegmentConversation> = {}): SegmentConversation {
  return {
    id: `c-${i}`,
    name: `Cliente ${i}`,
    phone: `+57 *** *** ${String(1000 + i)}`,
    status: "OPEN",
    lastInboundAt: "2026-10-10T15:00:00Z",
    channel: OPCIONES.channels[0],
    tags: [{ id: LEAD.id, name: LEAD.name, color: LEAD.color }],
    ...extra,
  };
}

function resultado(n: number, extra: Partial<SegmentSearchResult> = {}): SegmentSearchResult {
  const todas = Array.from({ length: n }, (_, i) => fila(i));
  return {
    total: n,
    exceedsLimit: false,
    ids: todas.map((f) => f.id),
    items: todas.slice(0, 25),
    from: "2026-09-23T05:00:00Z",
    to: "2026-10-23T05:00:00Z",
    ...extra,
  };
}

/** Nury: no tiene la etiqueta Lead y escribio por ultima vez en julio. Ningun filtro la trae. */
const NURY = fila(900, {
  id: "n-1",
  name: "Nury Zapata",
  phone: "+57 *** *** 4567",
  lastInboundAt: "2026-07-01T15:00:00Z",
  tags: [{ id: VIP.id, name: VIP.name, color: VIP.color }],
});

function acciones(respuesta: SegmentSearchResult | { error: string }, encontrados: SegmentConversation[] = [NURY]) {
  return {
    buscar: vi.fn(async () =>
      "error" in respuesta ? { ok: false as const, mensaje: respuesta.error } : { ok: true as const, valor: respuesta },
    ),
    contactos: vi.fn(
      async (): Promise<Resultado<SegmentContactSearch>> => ({
        ok: true,
        valor: { items: encontrados, hasMore: false },
      }),
    ),
    filas: vi.fn(async (_b: string, ids: string[]) => ({
      ok: true as const,
      valor: ids.map((id) => fila(Number(id.slice(2)))),
    })),
    mensajes: vi.fn(async () => ({
      ok: true as const,
      valor: [
        {
          id: "m1",
          direction: "INBOUND" as const,
          authorType: "CONTACT" as const,
          authorId: null,
          content: "Hola, quiero informacion",
          subject: null,
          transcript: null,
          attachment: null,
          internal: false,
          createdAt: "2026-10-10T15:00:00Z",
        },
      ],
    })),
  };
}

function pintar(a: ReturnType<typeof acciones>, opciones = OPCIONES) {
  return render(
    <Segmentacion businessId={NEGOCIO} opciones={opciones} etiquetas={[LEAD, VIP]} acciones={a} ahora={AHORA} />,
  );
}

function elegirEtiqueta(nombre: string) {
  // La lista se queda abierta tras elegir (como en /notas): solo se abre si no lo esta.
  if (!screen.queryByRole("menu")) fireEvent.click(screen.getByRole("button", { name: /Etiquetas/ }));
  fireEvent.click(screen.getByRole("menuitemcheckbox", { name: nombre }));
}

async function buscar() {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: /Buscar chats/ }));
  });
}

const total = () => screen.getByTestId("total").textContent;
const seleccionados = () => screen.getByTestId("seleccionados").textContent;
const casilla = (nombre: string) => screen.getByRole("checkbox", { name: new RegExp(`el chat de ${nombre}$`) });

afterEach(cleanup);

describe("Segmentacion: estados", () => {
  it("abre sin buscar, con los ultimos 30 dias y sin etiquetas", () => {
    const a = acciones(resultado(3));
    pintar(a);

    expect(screen.getByText("Todavia no has buscado")).toBeTruthy();
    expect((screen.getByLabelText("Desde") as HTMLInputElement).value).toBe("2026-09-23");
    expect((screen.getByLabelText("Hasta") as HTMLInputElement).value).toBe("2026-10-22");
    expect(a.buscar).not.toHaveBeenCalled();
  });

  it("cambiar los filtros no busca: solo el boton", () => {
    const a = acciones(resultado(3));
    pintar(a);

    elegirEtiqueta("Lead");
    fireEvent.change(screen.getByLabelText("Desde"), { target: { value: "2026-10-01" } });

    expect(a.buscar).not.toHaveBeenCalled();
  });

  it("sin etiquetas no busca y dice por que", async () => {
    const a = acciones(resultado(3));
    pintar(a);

    await buscar();

    expect(screen.getByRole("alert").textContent).toMatch(/al menos una etiqueta/);
    expect(a.buscar).not.toHaveBeenCalled();
  });

  it("busca con lo elegido y ensena el total real y la primera pagina", async () => {
    const a = acciones(resultado(30));
    pintar(a);

    elegirEtiqueta("Lead");
    await buscar();

    expect(a.buscar).toHaveBeenCalledWith(NEGOCIO, {
      desde: "2026-09-23",
      hasta: "2026-10-22",
      etiquetas: ["t-lead"],
      coincidencia: "any",
      canal: null,
    });
    expect(total()).toBe("30");
    expect(seleccionados()).toBe("0");
    expect(screen.getAllByRole("listitem").filter((li) => li.textContent?.includes("Cliente")).length).toBe(25);
    expect(screen.getByText(/Mostrando 1-25 de 30/)).toBeTruthy();
  });

  it("mientras busca no ensena el resultado anterior", async () => {
    let soltar: (v: { ok: true; valor: SegmentSearchResult }) => void = () => {};
    const a = acciones(resultado(3));
    pintar(a);
    elegirEtiqueta("Lead");
    await buscar();
    expect(screen.getByText("Cliente 0")).toBeTruthy();

    a.buscar.mockImplementationOnce(() => new Promise((r) => (soltar = r)));
    await buscar();

    expect(screen.queryByText("Cliente 0")).toBeNull();
    expect(screen.getByText("Buscando chats...")).toBeTruthy();
    await act(async () => soltar({ ok: true, valor: resultado(2) }));
    expect(total()).toBe("2");
  });

  it("sin resultados", async () => {
    pintar(acciones(resultado(0)));
    elegirEtiqueta("Lead");
    await buscar();

    expect(screen.getByText("Ningun chat cumple estos filtros")).toBeTruthy();
    expect(total()).toBe("0");
  });

  it("un error se dice y se puede reintentar", async () => {
    const a = acciones({ error: "Una de las etiquetas ya no existe" });
    pintar(a);
    elegirEtiqueta("Lead");
    await buscar();

    expect(screen.getByText("Una de las etiquetas ya no existe")).toBeTruthy();
    a.buscar.mockResolvedValueOnce({ ok: true, valor: resultado(1) });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    });
    expect(total()).toBe("1");
  });

  it("por encima del maximo pide acotar y no ensena ni selecciona nada", async () => {
    pintar(acciones(resultado(0, { total: 5123, exceedsLimit: true })));
    elegirEtiqueta("Lead");
    await buscar();

    expect(screen.getByText("Demasiados chats para revisar")).toBeTruthy();
    expect(total()).toBe("5.123");
    // Ninguna casilla de seleccion de chats (la de los filtros no cuenta).
    expect(screen.queryAllByRole("checkbox", { name: /^(?!Incluir contactos)/ })).toHaveLength(0);
  });

  it("sin numeros de WhatsApp no hay formulario", () => {
    pintar(acciones(resultado(1)), { ...OPCIONES, channels: [] });

    expect(screen.getByText("No hay numeros de WhatsApp conectados")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Buscar chats/ })).toBeNull();
  });

  it("sin chats elegidos no hay ningun boton para enviar, programar ni lanzar campanas", async () => {
    pintar(acciones(resultado(30)));
    elegirEtiqueta("Lead");
    await buscar();

    expect(screen.queryByRole("button", { name: /enviar|programar|campana|lanzar/i })).toBeNull();
  });
});

describe("Segmentacion: seleccion", () => {
  async function conResultados(n = 30) {
    const a = acciones(resultado(n));
    pintar(a);
    elegirEtiqueta("Lead");
    await buscar();
    return a;
  }

  it("marca y desmarca de uno en uno, y el conteo lo sigue", async () => {
    await conResultados();

    fireEvent.click(casilla("Cliente 3"));
    fireEvent.click(casilla("Cliente 7"));
    expect(seleccionados()).toBe("2");
    expect((casilla("Cliente 3") as HTMLInputElement).checked).toBe(true);

    fireEvent.click(casilla("Cliente 3"));
    expect(seleccionados()).toBe("1");
  });

  it("la casilla de arriba es esta pagina; el boton es todo el resultado", async () => {
    await conResultados();

    fireEvent.click(screen.getByRole("checkbox", { name: /Seleccionar los 25 chats de esta pagina/ }));
    expect(seleccionados()).toBe("25");

    fireEvent.click(screen.getByRole("button", { name: "Seleccionar los 30 chats" }));
    expect(seleccionados()).toBe("30");
    expect(screen.queryByRole("button", { name: /Seleccionar los 30/ })).toBeNull();

    fireEvent.click(screen.getByRole("checkbox", { name: /Quitar los 25 chats de esta pagina/ }));
    expect(seleccionados()).toBe("5");

    fireEvent.click(screen.getByRole("button", { name: "Quitar toda la seleccion" }));
    expect(seleccionados()).toBe("0");
  });

  it("al pasar de pagina se piden solo esas filas y la seleccion se conserva", async () => {
    const a = await conResultados();
    fireEvent.click(casilla("Cliente 2"));

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Siguiente/ }));
    });

    expect(a.filas).toHaveBeenCalledWith(NEGOCIO, ["c-25", "c-26", "c-27", "c-28", "c-29"]);
    expect(screen.getByText("Cliente 29")).toBeTruthy();
    expect(seleccionados()).toBe("1");

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Anterior/ }));
    });
    expect((casilla("Cliente 2") as HTMLInputElement).checked).toBe(true);
    expect(a.filas).toHaveBeenCalledTimes(1);
  });

  it("cambiar un filtro sin buscar avisa y congela la seleccion", async () => {
    await conResultados();
    fireEvent.click(casilla("Cliente 1"));

    fireEvent.change(screen.getByLabelText("Desde"), { target: { value: "2026-10-05" } });

    expect(screen.getByText("Filtros cambiados sin buscar")).toBeTruthy();
    expect(screen.getByText(/Lo que ves es de la busqueda anterior/)).toBeTruthy();
    fireEvent.click(casilla("Cliente 4"));
    expect(seleccionados()).toBe("1");

    // Deshacer el cambio vuelve a dejar la busqueda al dia.
    fireEvent.change(screen.getByLabelText("Desde"), { target: { value: "2026-09-23" } });
    expect(screen.getByText("Busqueda al dia")).toBeTruthy();
  });

  it("una busqueda nueva empieza sin seleccion y lo dice", async () => {
    await conResultados();
    fireEvent.click(casilla("Cliente 1"));
    fireEvent.click(casilla("Cliente 2"));

    elegirEtiqueta("VIP");
    await buscar();

    expect(seleccionados()).toBe("0");
    expect(screen.getByText(/se quito la seleccion anterior \(2 chats\)/)).toBeTruthy();
  });

  it("revisar un chat no cambia la seleccion ni vuelve a buscar", async () => {
    const a = await conResultados();
    fireEvent.click(casilla("Cliente 1"));

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Revisar el chat de Cliente 5" }));
    });

    const panel = screen.getByRole("dialog");
    expect(panel.contains(document.activeElement)).toBe(true);
    expect(within(panel).getByText("Hola, quiero informacion")).toBeTruthy();
    expect(within(panel).getByText("Sin seleccionar")).toBeTruthy();
    expect(a.mensajes).toHaveBeenCalledWith("c-5");
    expect(seleccionados()).toBe("1");

    fireEvent.click(within(panel).getByRole("button", { name: "Incluir en la seleccion" }));
    expect(seleccionados()).toBe("2");

    fireEvent.click(within(panel).getByRole("button", { name: "Cerrar" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Revisar el chat de Cliente 5" }));
    expect(seleccionados()).toBe("2");
    expect((casilla("Cliente 5") as HTMLInputElement).checked).toBe(true);
    expect(a.buscar).toHaveBeenCalledTimes(1);
  });

  it("el enlace a la bandeja se abre aparte y avisa que lo marca como visto", async () => {
    await conResultados(3);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Revisar el chat de Cliente 0" }));
    });

    const enlace = within(screen.getByRole("dialog")).getByRole("link", { name: /Abrir en la bandeja/ });
    expect(enlace.getAttribute("href")).toBe("/inbox/c-0");
    expect(enlace.getAttribute("target")).toBe("_blank");
    expect(enlace.textContent).toMatch(/marca como visto/);
  });

  it("con un solo resultado el boton habla de un chat", async () => {
    await conResultados(1);
    expect(screen.getByRole("button", { name: "Seleccionar el chat" })).toBeTruthy();
  });
});

describe("Segmentacion: preparar el envio", () => {
  // jsdom no implementa <dialog>.showModal.
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };

  const PLANTILLA = { name: "novedades", language: "es_CO", category: "MARKETING", body: "Hola {{1}}", variables: 1 };

  function campana() {
    return {
      plantillas: vi.fn(async () => ({ ok: true as const, valor: [PLANTILLA] })),
      preparar: vi.fn(),
      confirmar: vi.fn(),
    };
  }

  it("con chats elegidos aparece Preparar envio, y abre el asistente con los elegidos en el orden del resultado", async () => {
    const c = campana();
    render(
      <Segmentacion
        businessId={NEGOCIO}
        opciones={OPCIONES}
        etiquetas={[LEAD, VIP]}
        acciones={acciones(resultado(30))}
        accionesDeCampana={c}
        ahora={AHORA}
      />,
    );
    elegirEtiqueta("Lead");
    await buscar();
    expect(screen.queryByRole("button", { name: /Preparar envio/ })).toBeNull();

    fireEvent.click(casilla("Cliente 7"));
    fireEvent.click(casilla("Cliente 2"));
    const boton = screen.getByRole("button", { name: /Preparar envio/ }) as HTMLButtonElement;
    expect(boton.disabled).toBe(false);

    await act(async () => {
      fireEvent.click(boton);
    });
    expect(screen.getByRole("dialog", { name: "Preparar envio" })).toBeTruthy();
    expect(c.plantillas).toHaveBeenCalledWith(NEGOCIO);
    expect(screen.getByText(/para 2 chats elegidos/)).toBeTruthy();
  });

  it("con varios numeros, hasta que la busqueda no sea de uno no deja preparar", async () => {
    const dos: SegmentationOptions = {
      ...OPCIONES,
      channels: [...OPCIONES.channels, { id: "ch-2", number: "+573188463958" }],
    };
    render(
      <Segmentacion
        businessId={NEGOCIO}
        opciones={dos}
        etiquetas={[LEAD, VIP]}
        acciones={acciones(resultado(5))}
        accionesDeCampana={campana()}
        ahora={AHORA}
      />,
    );
    elegirEtiqueta("Lead");
    await buscar();
    fireEvent.click(casilla("Cliente 1"));

    expect((screen.getByRole("button", { name: /Preparar envio/ }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText(/Cada envio sale por un numero/)).toBeTruthy();
  });

  it("con los filtros cambiados sin buscar no deja preparar: lo elegido es de otra busqueda", async () => {
    render(
      <Segmentacion
        businessId={NEGOCIO}
        opciones={OPCIONES}
        etiquetas={[LEAD, VIP]}
        acciones={acciones(resultado(5))}
        accionesDeCampana={campana()}
        ahora={AHORA}
      />,
    );
    elegirEtiqueta("Lead");
    await buscar();
    fireEvent.click(casilla("Cliente 1"));
    fireEvent.change(screen.getByLabelText("Desde"), { target: { value: "2026-10-05" } });

    expect((screen.getByRole("button", { name: /Preparar envio/ }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText(/busca de nuevo antes de preparar el envio/)).toBeTruthy();
  });
});

describe("Segmentacion: agregar chats a mano", () => {
  // jsdom no implementa <dialog>.showModal.
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };

  function campana() {
    return {
      plantillas: vi.fn(async () => ({
        ok: true as const,
        valor: [{ name: "novedades", language: "es_CO", category: "MARKETING", body: "Hola", variables: 0 }],
      })),
      preparar: vi.fn(),
      confirmar: vi.fn(),
    };
  }

  function pintarConCampana(a: ReturnType<typeof acciones>, c = campana(), opciones = OPCIONES) {
    render(
      <Segmentacion
        businessId={NEGOCIO}
        opciones={opciones}
        etiquetas={[LEAD, VIP]}
        acciones={a}
        accionesDeCampana={c}
        ahora={AHORA}
      />,
    );
    return c;
  }

  async function buscarContacto(texto: string) {
    fireEvent.change(screen.getByLabelText("Nombre o numero del contacto"), { target: { value: texto } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Buscar contacto/ }));
    });
  }

  const agregados = () => screen.queryByRole("list", { name: "Agregados a mano" });
  const paraEnviar = () => screen.getByTestId("para-enviar").textContent;
  const preparar = () => screen.getByRole("button", { name: /Preparar envio/ }) as HTMLButtonElement;

  it("busca por nombre y agrega a quien no cumple los filtros: se suma a lo elegido de la busqueda", async () => {
    const a = acciones(resultado(30));
    pintarConCampana(a);
    elegirEtiqueta("Lead");
    await buscar();
    fireEvent.click(casilla("Cliente 3"));

    await buscarContacto("  Nury ");
    expect(a.contactos).toHaveBeenCalledWith(NEGOCIO, "Nury");
    const encontrados = screen.getByRole("list", { name: "Chats que coinciden con Nury" });
    expect(within(encontrados).getByText("Nury Zapata")).toBeTruthy();
    expect(within(encontrados).getByText("+57 *** *** 4567")).toBeTruthy();

    fireEvent.click(within(encontrados).getByRole("button", { name: "Agregar a Nury Zapata" }));

    expect(within(agregados()!).getByText("Nury Zapata")).toBeTruthy();
    expect(within(agregados()!).getByText(/No cumple los filtros/)).toBeTruthy();
    expect(paraEnviar()).toBe("2 chats");
    expect(screen.getByText(/1 de la busqueda y 1 agregado a mano/)).toBeTruthy();
    expect(seleccionados()).toBe("1");
    expect(preparar().disabled).toBe(false);
  });

  it("ni cambiar los filtros, ni buscar de nuevo, ni limpiar el buscador quitan a los agregados", async () => {
    pintarConCampana(acciones(resultado(30)));
    elegirEtiqueta("Lead");
    await buscar();
    fireEvent.click(casilla("Cliente 1"));
    await buscarContacto("Nury");
    fireEvent.click(screen.getByRole("button", { name: "Agregar a Nury Zapata" }));

    // Filtros cambiados sin buscar: lo de la busqueda se congela y frena el envio; Nury sigue ahi.
    fireEvent.change(screen.getByLabelText("Desde"), { target: { value: "2026-10-05" } });
    expect(within(agregados()!).getByText("Nury Zapata")).toBeTruthy();
    expect(preparar().disabled).toBe(true);
    expect(screen.getByText(/busca de nuevo antes de preparar el envio/)).toBeTruthy();

    // Buscar de nuevo quita lo elegido de la busqueda, no a Nury, y lo dice.
    await buscar();
    expect(
      screen.getByText(/se quito la seleccion anterior \(1 chat\).*Los agregados a mano \(1\) se conservan/),
    ).toBeTruthy();
    expect(seleccionados()).toBe("0");
    expect(paraEnviar()).toBe("1 chat");
    expect(preparar().disabled).toBe(false);

    fireEvent.click(screen.getByRole("button", { name: "Limpiar" }));
    expect((screen.getByLabelText("Nombre o numero del contacto") as HTMLInputElement).value).toBe("");
    expect(within(agregados()!).getByText("Nury Zapata")).toBeTruthy();
  });

  it("agregar a uno que ya esta elegido en los resultados no lo cuenta dos veces", async () => {
    pintarConCampana(acciones(resultado(30), [fila(3)]));
    elegirEtiqueta("Lead");
    await buscar();
    fireEvent.click(casilla("Cliente 3"));
    await buscarContacto("Cliente 3");
    const encontrados = screen.getByRole("list", { name: "Chats que coinciden con Cliente 3" });
    expect(within(encontrados).getByText("Ya elegido en los resultados")).toBeTruthy();

    fireEvent.click(within(encontrados).getByRole("button", { name: "Agregar a Cliente 3" }));

    expect(paraEnviar()).toBe("1 chat");
    expect(seleccionados()).toBe("1");
    expect((casilla("Cliente 3") as HTMLInputElement).checked).toBe(true);
    expect(within(agregados()!).getByText(/Tambien cumple los filtros/)).toBeTruthy();

    // La casilla del resultado lo quita, venga de donde venga.
    fireEvent.click(casilla("Cliente 3"));
    expect(agregados()).toBeNull();
    expect(screen.queryByTestId("para-enviar")).toBeNull();
  });

  it("se puede quitar a un agregado antes de preparar el envio", async () => {
    pintarConCampana(acciones(resultado(3)));
    await buscarContacto("Nury");
    fireEvent.click(screen.getByRole("button", { name: "Agregar a Nury Zapata" }));
    expect(paraEnviar()).toBe("1 chat");

    fireEvent.click(within(agregados()!).getByRole("button", { name: "Quitar a Nury Zapata de los agregados" }));

    expect(agregados()).toBeNull();
    expect(screen.queryByRole("button", { name: /Preparar envio/ })).toBeNull();
  });

  it("solo con agregados, sin buscar chats, se prepara el envio sin filtros por el mismo asistente", async () => {
    const c = pintarConCampana(acciones(resultado(3)));
    await buscarContacto("Nury");
    fireEvent.click(screen.getByRole("button", { name: "Agregar a Nury Zapata" }));

    await act(async () => {
      fireEvent.click(preparar());
    });
    const dialogo = screen.getByRole("dialog", { name: "Preparar envio" });
    expect(within(dialogo).getByText(/para 1 chat elegido/)).toBeTruthy();
    fireEvent.click(within(dialogo).getByRole("radio", { name: /novedades/ }));
    await act(async () => {
      fireEvent.click(within(dialogo).getByRole("button", { name: "Revisar" }));
    });

    expect(c.preparar).toHaveBeenCalledWith(NEGOCIO, {
      segment: null,
      conversationIds: [],
      addedConversationIds: ["n-1"],
      templateName: "novedades",
      language: "es_CO",
      variables: [],
      startAt: null,
    });
  });

  it("con elegidos de la busqueda y agregados, van los dos al envio sin repetirse", async () => {
    const c = pintarConCampana(acciones(resultado(30)));
    elegirEtiqueta("Lead");
    await buscar();
    fireEvent.click(casilla("Cliente 7"));
    fireEvent.click(casilla("Cliente 2"));
    await buscarContacto("Nury");
    fireEvent.click(screen.getByRole("button", { name: "Agregar a Nury Zapata" }));

    await act(async () => {
      fireEvent.click(preparar());
    });
    const dialogo = screen.getByRole("dialog", { name: "Preparar envio" });
    expect(within(dialogo).getByText(/para 3 chats elegidos/)).toBeTruthy();
    fireEvent.click(within(dialogo).getByRole("radio", { name: /novedades/ }));
    await act(async () => {
      fireEvent.click(within(dialogo).getByRole("button", { name: "Revisar" }));
    });

    expect(c.preparar).toHaveBeenCalledWith(
      NEGOCIO,
      expect.objectContaining({
        segment: { from: "2026-09-23", to: "2026-10-22", tagIds: ["t-lead"], match: "any", channelId: null },
        // En el orden del resultado, no en el que se marcaron.
        conversationIds: ["c-2", "c-7"],
        addedConversationIds: ["n-1"],
      }),
    );
  });

  it("con varios numeros, agregados de numeros distintos no dejan preparar y se dice por que", async () => {
    const dos: SegmentationOptions = {
      ...OPCIONES,
      channels: [...OPCIONES.channels, { id: "ch-2", number: "+573188463958" }],
    };
    const otro = fila(901, { id: "n-2", name: "Olga Rey", channel: dos.channels[1] });
    pintarConCampana(acciones(resultado(3), [NURY, otro]), campana(), dos);
    await buscarContacto("zz");
    fireEvent.click(screen.getByRole("button", { name: "Agregar a Nury Zapata" }));
    fireEvent.click(screen.getByRole("button", { name: "Agregar a Olga Rey" }));

    expect(preparar().disabled).toBe(true);
    expect(screen.getByText(/Los agregados a mano son de varios numeros/)).toBeTruthy();
    expect(within(agregados()!).getByText("+573188463958")).toBeTruthy();
  });

  it("muy poco texto no busca y lo dice; un error se dice y se puede reintentar", async () => {
    const a = acciones(resultado(3));
    pintarConCampana(a);

    await buscarContacto("a");
    expect(screen.getByRole("alert").textContent).toMatch(/al menos 2 letras del nombre o 3 cifras del numero/);
    expect(a.contactos).not.toHaveBeenCalled();

    a.contactos.mockResolvedValueOnce({ ok: false, mensaje: "La busqueda tardo demasiado" });
    await buscarContacto("3001234567");
    expect(screen.getByText("La busqueda tardo demasiado")).toBeTruthy();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    });
    expect(a.contactos).toHaveBeenLastCalledWith(NEGOCIO, "3001234567");
    expect(screen.getByText("Nury Zapata")).toBeTruthy();
  });

  it("sin coincidencias lo dice, y si hay mas de las que se ven pide afinar", async () => {
    const a = acciones(resultado(3), []);
    pintarConCampana(a);
    await buscarContacto("Zoila");
    expect(screen.getByText(/Ningun chat coincide con "Zoila"/)).toBeTruthy();

    a.contactos.mockResolvedValueOnce({ ok: true, valor: { items: [NURY], hasMore: true } });
    await buscarContacto("Nu");
    expect(screen.getByText(/Hay mas coincidencias que las 1 que se ven/)).toBeTruthy();
  });

  it("revisar un chat encontrado abre el panel sin el rango y deja agregarlo desde ahi", async () => {
    const a = acciones(resultado(3));
    pintarConCampana(a);
    await buscarContacto("Nury");

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Revisar el chat de Nury Zapata" }));
    });
    const panel = screen.getByRole("dialog");
    expect(within(panel).getByText("Buscado por nombre o numero")).toBeTruthy();
    expect(within(panel).getByText(/aunque no cumpla las fechas ni las etiquetas/)).toBeTruthy();
    expect(a.mensajes).toHaveBeenCalledWith("n-1");

    fireEvent.click(within(panel).getByRole("button", { name: "Incluir en la seleccion" }));
    expect(within(agregados()!).getByText("Nury Zapata")).toBeTruthy();
    expect(a.buscar).not.toHaveBeenCalled();
  });
});

describe("Segmentacion: llegando desde Clientes", () => {
  it("busca sola la lista, con los que no han escrito y desde antes de cualquier chat, y los deja elegidos", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    try {
      const a = acciones(resultado(30));
      render(
        <Segmentacion
          businessId={NEGOCIO}
          opciones={OPCIONES}
          etiquetas={[LEAD, VIP]}
          acciones={a}
          ahora={AHORA}
          entrada={{ etiqueta: VIP.id, canal: "ch-1", desde: "2000-01-01", elegirTodos: true, origen: "clientes" }}
        />,
      );
      expect(screen.getByText("Vienes de Clientes")).toBeTruthy();
      await act(async () => {
        await vi.runOnlyPendingTimersAsync();
      });
      expect(a.buscar).toHaveBeenCalledTimes(1);
      expect(a.buscar).toHaveBeenCalledWith(
        NEGOCIO,
        expect.objectContaining({
          desde: "2000-01-01",
          hasta: "2026-10-22",
          etiquetas: [VIP.id],
          canal: "ch-1",
          sinEntrante: true,
        }),
      );
      expect(total()).toBe("30");
      expect(seleccionados()).toBe("30");
    } finally {
      vi.useRealTimers();
    }
  });
});
