import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type {
  CandidatoEvaluado,
  DetalleDePendiente,
  InformeDeStock,
  PaginaDePendientes,
  ReferenciaDeLucia,
  RevisionDeVinculo,
} from "@/lib/conciliacion-lucia";

const pendientes = vi.fn();
const detalle = vi.fn();
const revisarVinculo = vi.fn();
const vincular = vi.fn();
const revisarCreacion = vi.fn();
const crear = vi.fn();
const decidir = vi.fn();
vi.mock("@/lib/actions/catalogo-lucia", () => ({
  pendientesConciliacionLuciaAction: (...a: unknown[]) => pendientes(...a),
  detalleConciliacionLuciaAction: (...a: unknown[]) => detalle(...a),
  revisarVinculoConciliacionLuciaAction: (...a: unknown[]) => revisarVinculo(...a),
  vincularConciliacionLuciaAction: (...a: unknown[]) => vincular(...a),
  revisarCreacionConciliacionLuciaAction: (...a: unknown[]) => revisarCreacion(...a),
  crearConciliacionLuciaAction: (...a: unknown[]) => crear(...a),
  decidirConciliacionLuciaAction: (...a: unknown[]) => decidir(...a),
  revisarTrasladoConciliacionLuciaAction: vi.fn(),
  trasladarConciliacionLuciaAction: vi.fn(),
}));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const { ConciliacionDeLucia } = await import("./conciliacion-de-lucia");

const HUELLA = "f".repeat(64);

const referencia = (cambios: Partial<ReferenciaDeLucia> = {}): ReferenciaDeLucia => ({
  empresa: "4",
  luciaId: 900,
  codigo: "K-1",
  codigoDeBarras: null,
  codigoUnico: true,
  nombre: "Crema Corporal Karite 200 ml",
  marca: "TBS",
  categoria: "CUERPO",
  unidad: "UND",
  precioCentavos: 8_990_000,
  importacion: "imp-1",
  fila: 12,
  importadaEn: "2026-11-10T15:00:00Z",
  clase: "REVISION",
  resultado: "PENDIENTE_REVISION",
  motivos: ["El codigo de Lucia no coincide con ningun SKU."],
  ...cambios,
});

const candidato = (id: string, titulo: string, coincidencia: CandidatoEvaluado["coincidencia"]): CandidatoEvaluado => ({
  candidato: {
    productId: id,
    sku: id.toUpperCase(),
    titulo,
    marca: "TBS",
    categoria: "CUERPO",
    precioCentavos: 8_990_000,
    disponible: true,
    publicado: true,
    vinculado: false,
    coincide: [],
    difiere: [],
  },
  coincidencia,
  razones: [`Razon de ${titulo}`],
  diferencias: [],
});

const karite = candidato("karite", "Crema Corporal Karite 200ml", "PROBABLE");
const tono = candidato("labial", "Labial Mate", "POSIBLE_VARIANTE");

const pagina = (cambios: Partial<PaginaDePendientes> = {}): PaginaDePendientes => ({
  pendientes: [
    { referencia: referencia(), estado: "PENDIENTE", conflicto: null, nota: null, decididaEn: null, candidatos: [karite, tono] },
    {
      referencia: referencia({ luciaId: 901, codigo: null, nombre: "Gel sin codigo" }),
      estado: "CONFLICTO_LUCIA",
      conflicto: "CODIGO_VACIO",
      nota: "Pedido a Lucia",
      decididaEn: "2026-11-11T10:00:00Z",
      candidatos: [],
    },
  ],
  total: 2,
  pagina: 0,
  tamano: 25,
  conteo: { PENDIENTE: 1, CONFLICTO_LUCIA: 1 },
  empresaDelNegocio: "4",
  origenDeLaEmpresa: "CATALOGO",
  ...cambios,
});

const elDetalle = (cambios: Partial<DetalleDePendiente> = {}): DetalleDePendiente => ({
  referencia: referencia(),
  estado: "PENDIENTE",
  conflicto: null,
  nota: null,
  vinculo: null,
  productoVinculado: null,
  candidatos: [karite, tono],
  historial: [],
  filasDeStock: [{ fila: 33, codigo: "K-1", nombre: "Karite", ubicacion: "Andino", estado: "RECHAZADA", motivo: "no existe" }],
  usuarios: {},
  ...cambios,
});

const revision = (cambios: Partial<RevisionDeVinculo> = {}): RevisionDeVinculo => ({
  operacion: "VINCULAR",
  referencia: referencia(),
  producto: null,
  evaluacion: karite,
  bloqueos: [],
  avisos: ["Las unidades de inventario no se mueven."],
  intacto: ["Fotos y descripcion de mezzi"],
  estadoResultante: "VALIDA",
  huella: HUELLA,
  ...cambios,
});

const stock: InformeDeStock = {
  importacion: "inv-1",
  archivo: "stock-noviembre.xlsx",
  aplicadaEn: "2026-11-19T12:00:00Z",
  filasRechazadas: 50,
  celdasRechazadas: 3,
  conteo: { RECUPERABLE_AL_VINCULAR: 12, IDENTIFICABLE_HOY: 2, DESCONOCIDO: 30, CODIGO_REPETIDO_EN_LUCIA: 6 },
  filas: [],
};

const todos = { vincular: true, crear: true };

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

/** El boton, cuando ya se puede usar: mientras termina la vista previa sigue deshabilitado. */
async function habilitado(nombre: string) {
  const boton = (await screen.findByRole("button", { name: nombre }, { timeout: 4000 })) as HTMLButtonElement;
  await waitFor(() => expect(boton.disabled).toBe(false));
  return boton;
}

async function abrirLaPrimera() {
  detalle.mockResolvedValue({ ok: true, valor: elDetalle() });
  fireEvent.click(screen.getAllByRole("button", { name: "Revisar" })[0]);
  await waitFor(() => expect(detalle).toHaveBeenCalledWith("b1", "4", 900));
  await screen.findByText("Lucia (id 900)", undefined, { timeout: 4000 });
}

describe("ConciliacionDeLucia", () => {
  it("lista las pendientes con su estado, su mejor candidato y donde se corrige", () => {
    render(<ConciliacionDeLucia businessId="b1" inicial={pagina()} stock={stock} permisos={todos} />);
    expect(screen.getByText("Crema Corporal Karite 200 ml")).toBeTruthy();
    expect(screen.getByText(/1 pendientes · 1 para corregir en Lucia · empresa 4 de Lucia/)).toBeTruthy();
    expect(screen.getByText("Codigo vacio en Lucia")).toBeTruthy();
    expect(screen.getByText(/y 1 mas/)).toBeTruthy();
    expect(screen.getByText("Nota: Pedido a Lucia")).toBeTruthy();
    // El stock rechazado: lo que se recupera y lo que se corrige fuera, sin reimportar nada.
    expect(screen.getByText("Stock rechazado en la ultima carga")).toBeTruthy();
    expect(screen.getByText("14")).toBeTruthy();
    expect(screen.getByText("36")).toBeTruthy();
  });

  it("abre la comparacion con Lucia y los candidatos, con sus razones y el stock rechazado", async () => {
    render(<ConciliacionDeLucia businessId="b1" inicial={pagina()} stock={null} permisos={todos} />);
    await abrirLaPrimera();
    expect(screen.getByText("Codigo / SKU")).toBeTruthy();
    expect(screen.getAllByText("Razon de Crema Corporal Karite 200ml").length).toBeGreaterThan(0);
    expect(screen.getByText(/1 fila de la ultima carga de stock se rechazo/)).toBeTruthy();
    expect(screen.getByText("Se resuelve en fuldu")).toBeTruthy();
  });

  it("vincular pide la vista previa, confirma con su huella y tras un 409 vuelve a revisar con otra clave", async () => {
    revisarVinculo.mockResolvedValue({ ok: true, valor: revision() });
    vincular
      .mockResolvedValueOnce({ ok: false, message: "Algo cambio desde la vista previa: vuelve a revisarlo." })
      .mockResolvedValueOnce({ ok: true, valor: { escritura: "HECHA", evento: {} } });
    pendientes.mockResolvedValue({ ok: true, valor: pagina({ pendientes: [], total: 0 }) });
    render(<ConciliacionDeLucia businessId="b1" inicial={pagina()} stock={null} permisos={todos} />);
    await abrirLaPrimera();

    fireEvent.click(screen.getAllByRole("button", { name: "Revisar vinculo" })[0]);
    await waitFor(() => expect(revisarVinculo).toHaveBeenCalledWith("b1", "4", 900, "karite"));
    expect(vincular).not.toHaveBeenCalled();
    expect(await screen.findByText("Las unidades de inventario no se mueven.")).toBeTruthy();
    expect(screen.getByText("Fotos y descripcion de mezzi")).toBeTruthy();

    fireEvent.click(await habilitado("Confirmar vinculo"));
    await waitFor(() => expect(vincular).toHaveBeenCalledTimes(1));
    const primera = vincular.mock.calls[0][3];
    expect(primera.huella).toBe(HUELLA);
    expect(primera.producto).toBe("karite");
    // 409: nada cambio y se vuelve a revisar.
    expect(await screen.findByText(/Algo cambio desde la vista previa/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Confirmar vinculo" })).toBeNull();

    // Hasta que termine la confirmacion rechazada, los botones siguen deshabilitados.
    const otraVez = screen.getAllByRole("button", { name: "Revisar vinculo" })[0] as HTMLButtonElement;
    await waitFor(() => expect(otraVez.disabled).toBe(false));
    fireEvent.click(otraVez);
    fireEvent.click(await habilitado("Confirmar vinculo"));
    await waitFor(() => expect(vincular).toHaveBeenCalledTimes(2));
    expect(vincular.mock.calls[1][3].clave).not.toBe(primera.clave);
    expect(await screen.findByText(/quedo vinculada con "Crema Corporal Karite 200ml"/)).toBeTruthy();
    // Larga (dos vistas previas y dos confirmaciones): con la maquina cargada pasa de los 5 s por defecto.
  }, 20_000);

  it("con bloqueos no ofrece confirmar y dice por que", async () => {
    revisarVinculo.mockResolvedValue({
      ok: true,
      valor: revision({
        evaluacion: tono,
        bloqueos: [{ codigo: "VARIANTE", mensaje: "La referencia dice un tono (01) y el producto es el generico." }],
        estadoResultante: null,
      }),
    });
    render(<ConciliacionDeLucia businessId="b1" inicial={pagina()} stock={null} permisos={todos} />);
    await abrirLaPrimera();
    fireEvent.click(screen.getAllByRole("button", { name: "Revisar vinculo" })[1]);
    expect(await screen.findByText(/el producto es el generico/)).toBeTruthy();
    expect(screen.getByText(/No se puede hacer todavia. Nada cambio/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Confirmar vinculo" })).toBeNull();
    expect(vincular).not.toHaveBeenCalled();
  });

  it("sin permiso de editar o crear productos no ofrece vincular ni crear, pero si anotar decisiones", async () => {
    render(
      <ConciliacionDeLucia businessId="b1" inicial={pagina()} stock={null} permisos={{ vincular: false, crear: false }} />,
    );
    expect(screen.getByText(/vincular necesita el permiso de editar productos/)).toBeTruthy();
    await abrirLaPrimera();
    expect(screen.queryByRole("button", { name: "Revisar vinculo" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Crear producto desde Lucia" })).toBeNull();
    expect(screen.getByRole("button", { name: "Dejar pendiente" })).toBeTruthy();
    expect(screen.getAllByRole("button", { name: "Es otro producto" }).length).toBeGreaterThan(0);
  });

  it("crear muestra la vista previa (SKU, que quedaria) y no crea si hay un posible duplicado", async () => {
    revisarCreacion.mockResolvedValue({
      ok: true,
      valor: {
        referencia: referencia(),
        sku: "K-1",
        bloqueos: [{ codigo: "POSIBLE_DUPLICADO", mensaje: "KARITE (Crema Corporal Karite 200ml) podria ser este producto." }],
        avisos: [],
        estadoResultante: "VALIDA",
        huella: HUELLA,
      },
    });
    render(<ConciliacionDeLucia businessId="b1" inicial={pagina()} stock={null} permisos={todos} />);
    await abrirLaPrimera();
    fireEvent.click(screen.getByRole("button", { name: "Crear producto desde Lucia" }));
    await waitFor(() => expect(revisarCreacion).toHaveBeenCalledWith("b1", "4", 900));
    expect(await screen.findByText(/podria ser este producto/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Confirmar y crear" })).toBeNull();
    expect(crear).not.toHaveBeenCalled();
  });

  it("marcar un conflicto en Lucia pide que esta mal y el motivo", async () => {
    decidir.mockResolvedValue({ ok: true, valor: { escritura: "HECHA", evento: {} } });
    pendientes.mockResolvedValue({ ok: true, valor: pagina() });
    render(<ConciliacionDeLucia businessId="b1" inicial={pagina()} stock={null} permisos={todos} />);
    await abrirLaPrimera();
    fireEvent.click(screen.getByRole("button", { name: "Conflicto en Lucia" }));
    const marcar = await screen.findAllByRole("button", { name: "Conflicto en Lucia" });
    const confirmar = marcar[marcar.length - 1] as HTMLButtonElement;
    expect(confirmar.disabled).toBe(true);
    fireEvent.change(screen.getByRole("combobox", { name: /Que esta mal/ }), { target: { value: "CODIGO_REPETIDO" } });
    fireEvent.change(screen.getByRole("textbox", { name: /Motivo/ }), { target: { value: "Lucia repite K-1" } });
    expect(confirmar.disabled).toBe(false);
    fireEvent.click(confirmar);
    await waitFor(() =>
      expect(decidir).toHaveBeenCalledWith(
        "b1",
        "4",
        900,
        expect.objectContaining({ operacion: "CONFLICTO_LUCIA", conflicto: "CODIGO_REPETIDO", motivo: "Lucia repite K-1" }),
      ),
    );
    expect(await screen.findByText(/queda marcada para corregir en Lucia/)).toBeTruthy();
  });

  it("filtra por estado y busqueda en el backend", async () => {
    pendientes.mockResolvedValue({ ok: true, valor: pagina() });
    render(<ConciliacionDeLucia businessId="b1" inicial={pagina()} stock={null} permisos={todos} />);
    fireEvent.change(screen.getByRole("combobox", { name: "Estado" }), { target: { value: "CONFLICTO_LUCIA" } });
    await waitFor(() =>
      expect(pendientes).toHaveBeenCalledWith("b1", { estado: "CONFLICTO_LUCIA", q: "" }, 0, 25),
    );
    fireEvent.change(screen.getByRole("searchbox", { name: "Buscar referencia" }), { target: { value: "karite" } });
    fireEvent.submit(screen.getByRole("searchbox", { name: "Buscar referencia" }).closest("form")!);
    await waitFor(() =>
      expect(pendientes).toHaveBeenCalledWith("b1", { estado: "CONFLICTO_LUCIA", q: "karite" }, 0, 25),
    );
  });
});
