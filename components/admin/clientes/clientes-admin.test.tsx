import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Customer, CustomerAgentOption, CustomerPage, CustomerType } from "@/types";

const push = vi.fn();
const refresh = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, refresh }),
  usePathname: () => "/admin/clientes",
}));

// Las acciones son de servidor (importan lib/api, que es "server-only").
const acciones = vi.hoisted(() => ({
  crearClienteAction: vi.fn(),
  editarClienteAction: vi.fn(),
  borrarClienteAction: vi.fn(),
  crearTipoAction: vi.fn(),
  renombrarTipoAction: vi.fn(),
  actualizarTipoAction: vi.fn(),
  historialDeTipoAction: vi.fn(),
  listarSugerenciasAction: vi.fn(),
  detalleDeSugerenciaAction: vi.fn(),
  aprobarSugerenciaAction: vi.fn(),
  rechazarSugerenciaAction: vi.fn(),
  borrarTipoAction: vi.fn(),
  revisarImportacionAction: vi.fn(),
  importarClientesAction: vi.fn(),
  listaParaPlantillaAction: vi.fn(),
  registrarDesdeChatsAction: vi.fn(),
  asignarAgenteAction: vi.fn(),
}));
vi.mock("@/lib/actions/clientes", () => acciones);

const { ClientesAdmin } = await import("./clientes-admin");

const NEGOCIO = "b0000000-0000-0000-0000-000000000001";
const MAYORISTA: CustomerType = { id: "t-1", name: "Mayorista", customers: 3, createdAt: "2026-11-01T00:00:00Z" };
const TODO = { crear: true, editar: true, borrar: true, importar: true, enviar: true, asignar: true };
const ANA: CustomerAgentOption = {
  agent: { id: "a-1", name: "Ana Maria", active: true, handlesWhatsapp: true },
  customers: 4,
};
const JUANA: CustomerAgentOption = {
  agent: { id: "a-2", name: "Juana", active: false, handlesWhatsapp: true },
  customers: 0,
};

function cliente(i: number, extra: Partial<Customer> = {}): Customer {
  return {
    id: `c-${i}`,
    name: `Cliente ${i}`,
    phone: `57300000${String(1000 + i)}`,
    email: null,
    document: null,
    address: null,
    city: "Cali",
    type: null,
    source: "MANUAL",
    createdAt: "2026-11-01T00:00:00Z",
    updatedAt: "2026-11-01T00:00:00Z",
    orders: null,
    conversationId: null,
    agent: null,
    ...extra,
  };
}

function pagina(total: number, items = 24): CustomerPage {
  return { items: Array.from({ length: Math.min(items, total) }, (_, i) => cliente(i)), total, page: 1, size: 24 };
}

function pintar(props: Partial<Parameters<typeof ClientesAdmin>[0]> = {}) {
  return render(
    <ClientesAdmin
      businessId={NEGOCIO}
      pagina={pagina(60)}
      filtros={{}}
      tipos={[MAYORISTA]}
      ciudades={[{ name: "Cali", key: "cali", customers: 60 }]}
      canales={[{ id: "ch-1", number: "+573212341289" }]}
      sugerencias={[]}
      agentes={[ANA, JUANA]}
      permisos={TODO}
      {...props}
    />,
  );
}

beforeEach(() => {
  // jsdom no implementa <dialog>.showModal.
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  push.mockReset();
  refresh.mockReset();
  for (const f of Object.values(acciones)) f.mockReset();
});
afterEach(cleanup);

describe("Clientes: seleccion y envio de plantilla", () => {
  it("elegir la pagina, luego todos los que coinciden, desmarcar uno y llevarlo a una lista sin enviar nada", async () => {
    acciones.listaParaPlantillaAction.mockResolvedValue({
      ok: true,
      valor: {
        listId: "tag-9",
        name: "VIP",
        tag: "Lista: VIP",
        channelId: "ch-1",
        selected: 59,
        contacts: 57,
        newChats: 10,
        withoutPhone: 2,
        withoutWhatsapp: 0,
        unavailable: 0,
      },
    });
    pintar({ filtros: { city: "Cali" } });

    fireEvent.click(screen.getByRole("checkbox", { name: "Elegir todos los de esta pagina" }));
    expect(screen.getByText("24 clientes elegidos")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Elegir los 60 que coinciden con los filtros" }));
    expect(screen.getByText("60 elegidos de los 60 que coinciden con los filtros")).toBeTruthy();
    fireEvent.click(screen.getByRole("checkbox", { name: "Elegir a Cliente 3" }));
    expect(screen.getByText("59 elegidos de los 60 que coinciden con los filtros")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Enviar plantilla/ }));
    const dialogo = screen.getByRole("dialog", { hidden: true });
    fireEvent.change(within(dialogo).getByLabelText("Nombre de la lista"), { target: { value: "VIP" } });
    await act(async () => {
      fireEvent.click(within(dialogo).getByRole("button", { name: "Preparar la lista", hidden: true }));
    });

    expect(acciones.listaParaPlantillaAction).toHaveBeenCalledWith(
      NEGOCIO,
      { allMatching: true, filters: { city: "Cali" }, excludedIds: ["c-3"] },
      "VIP",
      "ch-1",
    );
    expect(within(dialogo).getByText("2 no van a recibirla")).toBeTruthy();
    expect(push).not.toHaveBeenCalled();
    await act(async () => {
      fireEvent.click(within(dialogo).getByRole("button", { name: /Continuar en Plantillas/, hidden: true }));
    });
    expect(push).toHaveBeenCalledWith(
      "/plantillas?vista=segmentacion&etiqueta=tag-9&canal=ch-1&desde=2000-01-01&elegir=todos&origen=clientes",
    );
  });

  it("cambiar los filtros empieza una seleccion nueva y lo dice", () => {
    const { rerender } = pintar();
    fireEvent.click(screen.getByRole("checkbox", { name: "Elegir a Cliente 1" }));
    expect(screen.getByText("1 cliente elegido")).toBeTruthy();
    rerender(
      <ClientesAdmin
        businessId={NEGOCIO}
        pagina={pagina(5)}
        filtros={{ type: "t-1" }}
        tipos={[MAYORISTA]}
        ciudades={[]}
        canales={[{ id: "ch-1", number: "+573212341289" }]}
        sugerencias={[]}
        permisos={TODO}
      />,
    );
    expect(screen.getByText(/Cambiaron los filtros: se quito la seleccion anterior \(1\)/)).toBeTruthy();
    expect(screen.getByText("Elige clientes para enviarles una plantilla o asignarles un agente")).toBeTruthy();
  });

  it("sin permiso de listas de difusion ni de editar clientes no hay casillas ni botones", () => {
    pintar({ permisos: { ...TODO, enviar: false, asignar: false } });
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(screen.queryByRole("button", { name: /Enviar plantilla/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /Asignar agente/ })).toBeNull();
  });

  it("solo con permiso de asignar hay casillas y el boton de asignar, no el de enviar", () => {
    pintar({ permisos: { ...TODO, enviar: false } });
    expect(screen.getByText("Elige clientes para asignarles un agente")).toBeTruthy();
    expect(screen.getAllByRole("checkbox").length).toBeGreaterThan(0);
    expect(screen.queryByRole("button", { name: /Enviar plantilla/ })).toBeNull();
    expect((screen.getByRole("button", { name: /Asignar agente/ }) as HTMLButtonElement).disabled).toBe(true);
  });
});

describe("Clientes: agente asignado", () => {
  it("asigna a todos los que coinciden menos los desmarcados, con confirmacion, y limpia la seleccion", async () => {
    acciones.asignarAgenteAction.mockResolvedValue({
      ok: true,
      valor: { customers: 59, agent: ANA.agent },
    });
    pintar({ filtros: { city: "Cali" } });

    fireEvent.click(screen.getByRole("checkbox", { name: "Elegir todos los de esta pagina" }));
    fireEvent.click(screen.getByRole("button", { name: "Elegir los 60 que coinciden con los filtros" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Elegir a Cliente 3" }));
    fireEvent.click(screen.getByRole("button", { name: /Asignar agente/ }));

    const dialogo = screen.getByRole("dialog", { hidden: true });
    expect(within(dialogo).getByText("59 clientes elegidos.")).toBeTruthy();
    // El apagado se ofrece, pero avisa que no atendera.
    expect(within(dialogo).getByText(/no atendera hasta encenderlo/)).toBeTruthy();
    const continuar = within(dialogo).getByRole("button", { name: "Continuar", hidden: true }) as HTMLButtonElement;
    expect(continuar.disabled).toBe(true);
    fireEvent.click(within(dialogo).getByRole("radio", { name: /Ana Maria/, hidden: true }));
    fireEvent.click(within(dialogo).getByRole("button", { name: "Continuar", hidden: true }));
    expect(within(dialogo).getByText(/desde su siguiente atencion/)).toBeTruthy();
    expect(acciones.asignarAgenteAction).not.toHaveBeenCalled();

    await act(async () => {
      fireEvent.click(within(dialogo).getByRole("button", { name: "Asignar a 59 clientes", hidden: true }));
    });
    expect(acciones.asignarAgenteAction).toHaveBeenCalledWith(
      NEGOCIO,
      { allMatching: true, filters: { city: "Cali" }, excludedIds: ["c-3"] },
      "a-1",
    );
    expect(refresh).toHaveBeenCalled();
    expect(screen.queryByRole("dialog", { hidden: true })).toBeNull();
    expect(screen.getByText("Elige clientes para enviarles una plantilla o asignarles un agente")).toBeTruthy();
  });

  it("quitar el agente a los elegidos manda el agente vacio", async () => {
    acciones.asignarAgenteAction.mockResolvedValue({ ok: true, valor: { customers: 1, agent: null } });
    pintar();
    fireEvent.click(screen.getByRole("checkbox", { name: "Elegir a Cliente 1" }));
    fireEvent.click(screen.getByRole("button", { name: /Asignar agente/ }));
    const dialogo = screen.getByRole("dialog", { hidden: true });
    fireEvent.click(within(dialogo).getByRole("radio", { name: /Quitar el agente asignado/, hidden: true }));
    fireEvent.click(within(dialogo).getByRole("button", { name: "Continuar", hidden: true }));
    await act(async () => {
      fireEvent.click(within(dialogo).getByRole("button", { name: "Quitar a 1 cliente", hidden: true }));
    });
    expect(acciones.asignarAgenteAction).toHaveBeenCalledWith(NEGOCIO, { customerIds: ["c-1"] }, null);
  });

  it("si el backend lo rechaza se ensena el motivo y no se cierra", async () => {
    acciones.asignarAgenteAction.mockResolvedValue({ ok: false, mensaje: "Ese agente no existe en tu negocio." });
    pintar();
    fireEvent.click(screen.getByRole("checkbox", { name: "Elegir a Cliente 1" }));
    fireEvent.click(screen.getByRole("button", { name: /Asignar agente/ }));
    const dialogo = screen.getByRole("dialog", { hidden: true });
    fireEvent.click(within(dialogo).getByRole("radio", { name: /Ana Maria/, hidden: true }));
    fireEvent.click(within(dialogo).getByRole("button", { name: "Continuar", hidden: true }));
    await act(async () => {
      fireEvent.click(within(dialogo).getByRole("button", { name: "Asignar a 1 cliente", hidden: true }));
    });
    expect(within(dialogo).getByText("Ese agente no existe en tu negocio.")).toBeTruthy();
    expect(refresh).not.toHaveBeenCalled();
  });

  it("la tabla dice el agente de cada uno y si hoy no atiende", () => {
    pintar({
      pagina: {
        items: [
          cliente(1, { agent: ANA.agent }),
          cliente(2, { agent: JUANA.agent }),
          cliente(3, { agent: { id: "a-3", name: "Ventas IG", active: true, handlesWhatsapp: false } }),
          cliente(4),
        ],
        total: 4,
        page: 1,
        size: 24,
      },
    });
    const fila = (n: number) => screen.getByRole("checkbox", { name: `Elegir a Cliente ${n}` }).closest("tr")!;
    expect(within(fila(1)).getAllByText("Ana Maria").length).toBeGreaterThan(0);
    expect(within(fila(2)).getAllByText("(apagado)").length).toBeGreaterThan(0);
    expect(within(fila(3)).getAllByText("(no atiende WhatsApp)").length).toBeGreaterThan(0);
    expect(within(fila(4)).getByText("Sin agente")).toBeTruthy();
  });

  it("filtra por agente o por los que no tienen", () => {
    pintar();
    fireEvent.click(screen.getByRole("button", { name: /Filtros/ }));
    const filtro = screen.getByLabelText("Agente asignado") as HTMLSelectElement;
    expect([...filtro.options].map((o) => o.textContent)).toEqual([
      "Todos",
      "Sin agente asignado",
      "Ana Maria (4)",
      "Juana (0)",
    ]);
    fireEvent.change(filtro, { target: { value: "none" } });
    fireEvent.click(screen.getByRole("button", { name: "Aplicar filtros" }));
    expect(push).toHaveBeenLastCalledWith("/admin/clientes?agent=none", { scroll: false });
    fireEvent.change(filtro, { target: { value: "a-1" } });
    fireEvent.click(screen.getByRole("button", { name: "Aplicar filtros" }));
    expect(push).toHaveBeenLastCalledWith("/admin/clientes?agent=a-1", { scroll: false });
  });
});

describe("Clientes: filtros", () => {
  it("el panel combina filtros y los manda a la URL; limpiar los quita", () => {
    pintar();
    fireEvent.click(screen.getByRole("button", { name: /Filtros/ }));
    fireEvent.change(screen.getByLabelText("Tipo de cliente"), { target: { value: "t-1" } });
    fireEvent.change(screen.getByLabelText("Ciudad"), { target: { value: "Cali" } });
    fireEvent.change(screen.getByLabelText("NIT o cedula"), { target: { value: "900" } });
    fireEvent.click(screen.getByRole("button", { name: "Aplicar filtros" }));
    expect(push).toHaveBeenLastCalledWith("/admin/clientes?document=900&city=Cali&type=t-1", { scroll: false });
  });

  it("con filtros y sin resultados lo dice y ofrece limpiarlos", () => {
    pintar({ pagina: { items: [], total: 0, page: 1, size: 24 }, filtros: { name: "zzz" } });
    expect(screen.getByText("Ningun cliente coincide con los filtros.")).toBeTruthy();
    fireEvent.click(screen.getAllByRole("button", { name: "Limpiar filtros" })[0]!);
    expect(push).toHaveBeenLastCalledWith("/admin/clientes", { scroll: false });
  });

  it("sin clientes y sin filtros ofrece crear e importar", () => {
    pintar({ pagina: { items: [], total: 0, page: 1, size: 24 } });
    expect(screen.getByText("Todavia no hay clientes registrados")).toBeTruthy();
    expect(screen.getAllByRole("button", { name: /Importar clientes/ }).length).toBeGreaterThan(0);
  });
});

describe("Clientes: importar", () => {
  it("revisa, avisa de los tipos que faltan y solo los crea si se marca", async () => {
    acciones.revisarImportacionAction.mockResolvedValue({
      ok: true,
      valor: {
        rows: 3,
        toCreate: 2,
        duplicates: 1,
        repeated: 0,
        errors: 0,
        unknownTypes: ["Distribuidor"],
        details: [
          { row: 2, name: "Ana", phone: "573001234567", email: null, document: null, address: null, city: null,
            type: "Distribuidor", status: "NEW", reason: null, warnings: ["El tipo \"Distribuidor\" no existe en tu negocio"] },
          { row: 3, name: "Luis", phone: "573109876543", email: null, document: null, address: null, city: null,
            type: null, status: "NEW", reason: null, warnings: [] },
          { row: 4, name: "Ya", phone: "573150000000", email: null, document: null, address: null, city: null,
            type: null, status: "DUPLICATE", reason: "Ya hay un cliente con ese telefono", warnings: [] },
        ],
      },
    });
    acciones.importarClientesAction.mockResolvedValue({
      ok: true,
      valor: { created: 2, skipped: 1, errors: [], skippedRows: [], createdTypes: ["Distribuidor"] },
    });
    pintar();
    fireEvent.click(screen.getAllByRole("button", { name: /Importar clientes/ })[0]!);
    const dialogo = screen.getByRole("dialog", { hidden: true });
    const archivo = new File(["x"], "clientes.xlsx");
    fireEvent.change(within(dialogo).getByLabelText("Excel de clientes"), { target: { files: [archivo] } });
    await act(async () => {
      fireEvent.click(within(dialogo).getByRole("button", { name: "Revisar", hidden: true }));
    });
    expect(within(dialogo).getByText("Tipos que tu negocio no tiene")).toBeTruthy();
    fireEvent.click(within(dialogo).getByRole("checkbox", { hidden: true }));
    await act(async () => {
      fireEvent.click(within(dialogo).getByRole("button", { name: "Importar 2 clientes", hidden: true }));
    });
    const datos = acciones.importarClientesAction.mock.calls[0]![1] as FormData;
    expect(datos.get("createTypes")).toBe("true");
    expect(within(dialogo).getByText("Clientes importados")).toBeTruthy();
    expect(refresh).toHaveBeenCalled();
  });
});

describe("Clientes: sugerencias de clasificacion", () => {
  it("con la clasificacion apagada por la plataforma y nada pendiente, no se ofrece el boton", () => {
    pintar({ permisos: { ...TODO, historial: true }, clasificacionHabilitada: false, sugerenciasDeTipoPendientes: 0 });
    expect(screen.queryByRole("button", { name: /Sugerencias de clasificacion/ })).toBeNull();
  });

  it("apagada pero con pendientes, el boton sigue para revisarlas; encendida, siempre", () => {
    pintar({ permisos: { ...TODO, historial: true }, clasificacionHabilitada: false, sugerenciasDeTipoPendientes: 2 });
    expect(screen.getByRole("button", { name: /Sugerencias de clasificacion/ })).toBeTruthy();
    cleanup();
    pintar({ permisos: { ...TODO, historial: true }, clasificacionHabilitada: true, sugerenciasDeTipoPendientes: 0 });
    expect(screen.getByRole("button", { name: /Sugerencias de clasificacion/ })).toBeTruthy();
  });
});
