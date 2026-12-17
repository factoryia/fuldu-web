import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  comoParametros,
  desdeParametros,
  FILTRO_INICIAL,
  porcentaje,
  type PaginaIdentificacion,
  type ProductoIdentificacion,
  type ResumenIdentificacion,
  type SombraIdentificacion,
} from "@/lib/identificacion-lucia";

const consultar = vi.fn();
const definir = vi.fn();
const quitar = vi.fn();
const refrescar = vi.fn();
const revisarTraslado = vi.fn();
vi.mock("@/lib/actions/catalogo-lucia", () => ({
  identificacionLuciaAction: (...a: unknown[]) => consultar(...a),
  definirEmpresaLuciaAction: (...a: unknown[]) => definir(...a),
  quitarEmpresaLuciaAction: (...a: unknown[]) => quitar(...a),
  revisarTrasladoConciliacionLuciaAction: (...a: unknown[]) => revisarTraslado(...a),
  trasladarConciliacionLuciaAction: vi.fn(),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: refrescar }) }));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const { IdentificacionEnLucia } = await import("./identificacion-en-lucia");

const resumen = (cambios: Partial<ResumenIdentificacion> = {}): ResumenIdentificacion => ({
  empresaDeReferencia: "4",
  origen: "CATALOGO",
  empresasDelCatalogo: ["4"],
  empresaDefinida: null,
  empresaDefinidaEn: null,
  usaLucia: true,
  ultimaExportacion: "2026-11-18T15:00:00Z",
  datosViejos: false,
  calculadoEn: "2026-11-19T15:00:00Z",
  comerciales: 3432,
  validas: 2192,
  sinVinculo: 618,
  sinCodigo: 499,
  codigoRepetido: 123,
  otraEmpresa: 0,
  ausentes: 0,
  empresaSinDefinir: 0,
  publicados: 859,
  publicadosSinIdentificacion: 639,
  vendibles: 818,
  vendiblesSinIdentificacion: 624,
  conInventario: 2169,
  conInventarioSinIdentificacion: 300,
  pendientesDeRevision: 700,
  historicos: 2,
  ...cambios,
});

const producto = (cambios: Partial<ProductoIdentificacion>): ProductoIdentificacion => ({
  productId: "p1",
  titulo: "Manteca Corporal Karite",
  sku: "BS-001",
  codigoLucia: "1E18",
  luciaId: 1234,
  empresaLucia: "4",
  nombreEnLucia: null,
  estado: "VALIDA",
  motivo: "Vinculado con el id 1234 de la empresa 4 de Lucia.",
  historico: false,
  seQuedaId: null,
  publicado: true,
  disponible: true,
  venta: "SE_PUEDE_PEDIR",
  inventario: "CON_UNIDADES",
  stock: 5,
  existencias: [
    { ubicacion: "Principal", cantidad: 3 },
    { ubicacion: "Bodega", cantidad: 4 },
  ],
  pideRevision: false,
  vinculadoEn: "2026-11-05T15:00:00Z",
  sincronizadoEn: "2026-11-18T15:00:00Z",
  actualizadoEn: null,
  ...cambios,
});

const pagina = (productos: ProductoIdentificacion[], total = productos.length): PaginaIdentificacion => ({
  productos,
  total,
  pagina: 0,
  tamano: 25,
});

const sombra: SombraIdentificacion = {
  encendida: true,
  desde: "2026-10-21",
  dias: [
    {
      businessId: "b1",
      dia: "2026-11-19",
      operacion: "COTIZACION",
      evaluadas: 10,
      seHabrianRechazado: 4,
      porElProducto: 1,
      ultimaVez: "2026-11-19T15:00:00Z",
    },
    {
      businessId: "b1",
      dia: "2026-11-19",
      operacion: "PEDIDO",
      evaluadas: 3,
      seHabrianRechazado: 1,
      porElProducto: 1,
      ultimaVez: "2026-11-19T15:00:00Z",
    },
  ],
  productos: [
    {
      productId: "p2",
      titulo: "Aceite de Almendras",
      sku: "532475E3",
      operacion: "PEDIDO",
      veces: 2,
      primeraVez: "2026-11-18T15:00:00Z",
      ultimaVez: "2026-11-19T15:00:00Z",
      estadoEntonces: "SIN_VINCULO",
      estadoHoy: "VALIDA",
    },
  ],
};

afterEach(() => {
  cleanup();
  consultar.mockReset();
  definir.mockReset();
  quitar.mockReset();
  refrescar.mockReset();
});

describe("IdentificacionEnLucia", () => {
  it("muestra las tarjetas con cantidades y porcentajes calculados, no fijos", () => {
    render(<IdentificacionEnLucia businessId="b1" resumen={resumen()} inicial={pagina([])} sombra={null} />);
    const indicadores = screen.getByRole("region", { name: "Indicadores" });
    const identificados = within(indicadores).getByText("Correctamente identificados").closest("button")!;
    expect(identificados.textContent).toContain("2.192");
    expect(identificados.textContent).toContain(`${porcentaje(2192, 3432)} de 3.432 productos`);
    const vendibles = within(indicadores).getByText("Vendibles sin identificacion valida").closest("button")!;
    expect(vendibles.textContent).toContain("624");
    expect(vendibles.textContent).toContain("de 818 que se pueden pedir hoy");
    expect(within(indicadores).getByText("Pendientes de revision")).toBeTruthy();
    expect(screen.getByText(/2 registros historicos de uniones, aparte \(no son pendientes\)/)).toBeTruthy();

    // Con otros numeros, otros porcentajes: nada viene escrito en la pantalla.
    cleanup();
    render(
      <IdentificacionEnLucia
        businessId="b1"
        resumen={resumen({ comerciales: 10, validas: 5 })}
        inicial={pagina([])}
        sombra={null}
      />,
    );
    expect(screen.getByText("Correctamente identificados").closest("button")!.textContent).toContain("50 % de 10");
  });

  it("explica cada inconsistencia, marca los historicos y enlaza la ficha", () => {
    render(
      <IdentificacionEnLucia
        businessId="b1"
        resumen={resumen()}
        inicial={pagina([
          producto({}),
          producto({
            productId: "p2",
            titulo: "Aceite de Almendras",
            sku: "532475E3",
            codigoLucia: null,
            luciaId: null,
            empresaLucia: null,
            estado: "SIN_VINCULO",
            motivo: "Este producto todavia no esta vinculado con Lucia. Su SKU (532475E3) no se toma como codigo de Lucia.",
            pideRevision: true,
            stock: null,
            inventario: "SIN_CONTROL",
            existencias: [],
          }),
          producto({
            productId: "p3",
            titulo: "MANTECA CORPORAL KARITE",
            sku: "UNIDO-1",
            estado: "SIN_VINCULO",
            luciaId: null,
            historico: true,
            motivo: "Registro historico de una union de duplicados.",
          }),
        ])}
        sombra={null}
      />,
    );
    expect(screen.getByText("1E18")).toBeTruthy();
    expect(screen.getByText(/Su SKU \(532475E3\) no se toma como codigo de Lucia/)).toBeTruthy();
    expect(screen.getByText("Revisar")).toBeTruthy();
    expect(screen.getAllByText("Registro historico").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Principal 3 · Bodega 4")).toHaveLength(2);
    expect(screen.getByRole("link", { name: "Aceite de Almendras" }).getAttribute("href")).toBe("/admin/productos/p2");
  });

  it("filtra en el servidor, combina filtros y la exportacion lleva los mismos", async () => {
    consultar.mockResolvedValue({ ok: true, valor: pagina([producto({ estado: "SIN_CODIGO", codigoLucia: null })], 499) });
    render(<IdentificacionEnLucia businessId="b1" resumen={resumen()} inicial={pagina([producto({})])} sombra={null} />);

    fireEvent.change(screen.getByLabelText("Estado de identificacion"), { target: { value: "SIN_CODIGO" } });
    await waitFor(() => expect(consultar).toHaveBeenCalledTimes(1));
    expect(consultar.mock.calls[0]).toEqual(["b1", { ...FILTRO_INICIAL, estado: "SIN_CODIGO" }, 0]);

    fireEvent.change(screen.getByLabelText("Publicacion"), { target: { value: "true" } });
    await waitFor(() => expect(consultar).toHaveBeenCalledTimes(2));
    expect(consultar.mock.calls[1][1]).toEqual({ ...FILTRO_INICIAL, estado: "SIN_CODIGO", publicado: "true" });

    fireEvent.change(screen.getByLabelText("Buscar por nombre, SKU o codigo de Lucia"), { target: { value: " 1E18 " } });
    fireEvent.submit(screen.getByRole("search"));
    await waitFor(() => expect(consultar).toHaveBeenCalledTimes(3));
    expect(consultar.mock.calls[2][1].q).toBe(" 1E18 ");

    await waitFor(() => expect(screen.getByText("499 productos con estos filtros")).toBeTruthy());
    const enlace = screen.getByRole("link", { name: /Exportar CSV/ }).getAttribute("href")!;
    const parametros = new URL(enlace, "https://mezzi.test").searchParams;
    expect(parametros.get("businessId")).toBe("b1");
    expect(parametros.get("estado")).toBe("SIN_CODIGO");
    expect(parametros.get("publicado")).toBe("true");
    expect(parametros.get("q")).toBe("1E18");
  });

  it("una tarjeta aplica su filtro; un error se muestra sin perder la tabla", async () => {
    consultar.mockResolvedValueOnce({ ok: false, message: "No se pudo cargar el diagnostico" });
    render(<IdentificacionEnLucia businessId="b1" resumen={resumen()} inicial={pagina([producto({})])} sombra={null} />);
    fireEvent.click(screen.getByText("Pendientes de revision").closest("button")!);
    await waitFor(() => expect(screen.getByText("No se pudo cargar el diagnostico")).toBeTruthy());
    expect(consultar.mock.calls[0][1]).toEqual({ ...FILTRO_INICIAL, pendientes: true });
    expect(screen.getByText("Manteca Corporal Karite")).toBeTruthy();
  });

  it("muestra la empresa del negocio sacada del catalogo, sin nada de facturacion, y avisa si los datos son viejos", () => {
    const { container } = render(
      <IdentificacionEnLucia businessId="b1" resumen={resumen({ datosViejos: true })} inicial={pagina([])} sombra={null} />,
    );
    expect(screen.getByText("Empresa de Lucia del negocio")).toBeTruthy();
    expect(screen.getByText(/es la de todas las exportaciones oficiales aplicadas/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Definir" })).toBeTruthy();
    expect(screen.getByText("Datos de Lucia posiblemente desactualizados")).toBeTruthy();
    expect(container.textContent!.toLowerCase()).not.toContain("conexion");
    expect(container.textContent!.toLowerCase()).not.toContain("factura en");
  });

  it("con varias empresas y ninguna definida no elige una y pide definirla", () => {
    render(
      <IdentificacionEnLucia
        businessId="b1"
        resumen={resumen({
          origen: "AMBIGUA",
          empresaDeReferencia: null,
          empresasDelCatalogo: ["4", "7"],
          validas: 0,
          empresaSinDefinir: 2192,
        })}
        inicial={pagina([])}
        sombra={null}
      />,
    );
    const aviso = screen.getByText(/No se elige una al azar/).textContent!;
    expect(aviso).toContain("empresas 4, 7");
    expect(aviso).toContain(`2.192 productos (${porcentaje(2192, 3432)})`);
    expect(aviso).toContain("no se cuentan como pendientes de revision");
  });

  it("definir y quitar la empresa recargan el resumen y la tabla", async () => {
    definir.mockResolvedValue({ ok: true });
    quitar.mockResolvedValue({ ok: true });
    consultar.mockResolvedValue({ ok: true, valor: pagina([]) });
    const { rerender } = render(
      <IdentificacionEnLucia businessId="b1" resumen={resumen()} inicial={pagina([])} sombra={null} />,
    );
    fireEvent.change(screen.getByLabelText("Empresa en Lucia"), { target: { value: "4" } });
    fireEvent.click(screen.getByRole("button", { name: "Definir" }));
    await waitFor(() => expect(definir).toHaveBeenCalledWith("b1", "4"));
    await waitFor(() => expect(refrescar).toHaveBeenCalled());
    await waitFor(() => expect(consultar).toHaveBeenCalled());

    rerender(
      <IdentificacionEnLucia
        businessId="b1"
        resumen={resumen({ origen: "DEFINIDA", empresaDefinida: "4", empresaDefinidaEn: "2026-11-20T15:00:00Z" })}
        inicial={pagina([])}
        sombra={null}
      />,
    );
    expect(screen.getByText(/definida por un administrador/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Quitar (usar la del catalogo)" }));
    await waitFor(() => expect(quitar).toHaveBeenCalledWith("b1"));
  });

  it("corregir un vinculo solo aparece con permiso de editar productos y abre la revision de esa fila", async () => {
    const { rerender } = render(
      <IdentificacionEnLucia businessId="b1" resumen={resumen()} inicial={pagina([producto({})])} sombra={null} />,
    );
    expect(screen.queryByRole("button", { name: "Corregir vinculo" })).toBeNull();
    rerender(
      <IdentificacionEnLucia
        businessId="b1"
        resumen={resumen()}
        inicial={pagina([producto({})])}
        sombra={null}
        puedeCorregir
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Corregir vinculo" }));
    revisarTraslado.mockResolvedValue({ ok: false, message: "Ningun producto de este negocio tiene ese SKU." });
    fireEvent.change(screen.getByRole("textbox", { name: /SKU del producto correcto/ }), { target: { value: "OTRO" } });
    fireEvent.click(screen.getByRole("button", { name: "Revisar" }));
    await waitFor(() => expect(revisarTraslado).toHaveBeenCalledWith("b1", "4", 1234, { sku: "OTRO" }, false));
    expect(await screen.findByText("Ningun producto de este negocio tiene ese SKU.")).toBeTruthy();
  });

  it("un error al definir la empresa se muestra", async () => {
    definir.mockResolvedValue({ ok: false, message: "La empresa de Lucia es un numero." });
    render(<IdentificacionEnLucia businessId="b1" resumen={resumen()} inicial={pagina([])} sombra={null} />);
    fireEvent.click(screen.getByRole("button", { name: "Definir" }));
    await waitFor(() => expect(screen.getByText("La empresa de Lucia es un numero.")).toBeTruthy());
  });

  it("muestra lo que vio el modo sombra y deja claro que no bloqueo nada", () => {
    render(<IdentificacionEnLucia businessId="b1" resumen={resumen()} inicial={pagina([])} sombra={sombra} />);
    expect(screen.getByText(/No se bloqueo ninguna venta/)).toBeTruthy();
    const linea = screen.getByText(/Cotizaciones: 4 de 10 se habrian rechazado/).textContent!;
    expect(linea).toContain("1 por un problema del producto");
    expect(linea).toContain("Pedidos: 1 de 3 se habrian rechazado");
    expect(screen.getByText(/con la empresa del negocio sin definir: se resuelven definiendola/)).toBeTruthy();
    expect(screen.getByText("Entonces: Sin vinculo")).toBeTruthy();
    expect(screen.getByText("Hoy: Identificado")).toBeTruthy();
  });
});

describe("filtros de identificacion", () => {
  it("solo los filtros que existen pasan a la descarga", () => {
    const p = new URLSearchParams("estado=INVENTADO&publicado=quiza&venta=AGOTADO&tipo=HISTORICOS&q=%20abc%20&x=1");
    const f = desdeParametros(p);
    expect(f).toEqual({ ...FILTRO_INICIAL, venta: "AGOTADO", tipo: "HISTORICOS", q: "abc" });
    expect(comoParametros(f).toString()).toBe("venta=AGOTADO&tipo=HISTORICOS&q=abc");
    expect(comoParametros(FILTRO_INICIAL).toString()).toBe("");
  });

  it("porcentajes legibles", () => {
    expect(porcentaje(0, 0)).toBe("-");
    expect(porcentaje(1, 3)).toBe("33,3 %");
    expect(porcentaje(1, 5000)).toBe("<0,1 %");
  });
});
