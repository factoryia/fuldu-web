import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { CandidatoEvaluado, ProductoDeMezzi, ReferenciaDeLucia } from "@/lib/conciliacion-lucia";
import type { PropuestaDeSeparacion, RevisionDeSeparacion } from "@/lib/variantes-lucia";

const revisar = vi.fn();
const separar = vi.fn();
vi.mock("@/lib/actions/catalogo-lucia", () => ({
  revisarSeparacionLuciaAction: (...a: unknown[]) => revisar(...a),
  separarVariantesLuciaAction: (...a: unknown[]) => separar(...a),
}));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const { SepararEnVariantes } = await import("./separar-en-variantes");

const HUELLA = "d".repeat(64);
const todos = { separar: true, crear: true, repartir: true };

const generico: ProductoDeMezzi = {
  id: "gen-1",
  sku: "AN-BASE",
  titulo: "Base Extra Cobertura Anyeluz",
  marca: "Anyeluz",
  categoria: "Maquillaje",
  precioCentavos: 5_490_000,
  publicado: true,
  disponible: true,
  fotos: 2,
  stock: 7,
  enUbicaciones: 7,
  historico: false,
};

const referencia = (luciaId: number, codigo: string, nombre: string): ReferenciaDeLucia => ({
  empresa: "4",
  luciaId,
  codigo,
  codigoDeBarras: null,
  codigoUnico: true,
  nombre,
  marca: "ANYELUZ",
  categoria: "MAQUILLAJE",
  unidad: "UND",
  precioCentavos: 5_990_000,
  importacion: "imp",
  fila: luciaId,
  importadaEn: null,
  clase: "REVISION",
  resultado: "PENDIENTE_REVISION",
  motivos: [],
});

const tono02: CandidatoEvaluado = {
  candidato: {
    productId: "prod-02",
    sku: "BASE-02",
    titulo: "Base Extra Cobertura Anyeluz Tono 02",
    marca: "Anyeluz",
    categoria: "Maquillaje",
    precioCentavos: 5_490_000,
    disponible: true,
    publicado: true,
    vinculado: false,
    coincide: [],
    difiere: [],
  },
  coincidencia: "PROBABLE",
  razones: [],
  diferencias: [],
};

const propuesta = (unidades = 7): PropuestaDeSeparacion => ({
  generico,
  grupo: null,
  vinculo: null,
  existencias: unidades > 0 ? [{ ubicacion: "u1", nombre: "Principal", unidades }] : [],
  variantes: [
    {
      referencia: referencia(104, "AN-01", "BASE EXTRA COBERTURA ANYELUZ TONO 01"),
      tipo: "TONO",
      valor: "01",
      distingue: ["01", "tono"],
      estado: "PENDIENTE",
      filasDeStock: 2,
      asociable: null,
    },
    {
      referencia: referencia(105, "AN-02", "BASE EXTRA COBERTURA ANYELUZ TONO 02"),
      tipo: "TONO",
      valor: "02",
      distingue: ["02", "tono"],
      estado: "PENDIENTE",
      filasDeStock: 0,
      asociable: tono02,
    },
  ],
});

const revision = (cambios: Partial<RevisionDeSeparacion> = {}): RevisionDeSeparacion => ({
  generico,
  destino: "RETIRAR",
  grupo: "base-extra-cobertura-anyeluz",
  publicar: true,
  variantes: [
    {
      luciaId: 104,
      codigo: "AN-01",
      accion: "CREAR",
      productId: null,
      sku: "AN-01",
      titulo: "BASE EXTRA COBERTURA ANYELUZ TONO 01",
      precioCentavos: 5_990_000,
      atributo: { nombre: "Tono", valor: "01" },
      estado: "VALIDA",
      publicada: true,
      avisos: [],
    },
    {
      luciaId: 105,
      codigo: "AN-02",
      accion: "ASOCIAR",
      productId: "prod-02",
      sku: "BASE-02",
      titulo: "Base Extra Cobertura Anyeluz Tono 02",
      precioCentavos: 5_490_000,
      atributo: { nombre: "Tono", valor: "02" },
      estado: "VALIDA",
      publicada: false,
      avisos: [],
    },
  ],
  bloqueos: [],
  avisos: ["7 unidades se quedan en el generico: no son de ningun tono o talla en particular."],
  intacto: ["El inventario: no se mueve ninguna unidad."],
  unidadesDelGenerico: 7,
  existenciasDelGenerico: [{ ubicacion: "u1", nombre: "Principal", unidades: 7 }],
  huella: HUELLA,
  ...cambios,
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

async function habilitado(nombre: string | RegExp) {
  const boton = (await screen.findByRole("button", { name: nombre }, { timeout: 4000 })) as HTMLButtonElement;
  await waitFor(() => expect(boton.disabled).toBe(false));
  return boton;
}

describe("SepararEnVariantes", () => {
  it("propone cada tono con su valor y asociar el producto que ya existe; avisa las unidades del generico", () => {
    render(
      <SepararEnVariantes businessId="b1" propuesta={propuesta()} permisos={todos} onHecho={() => {}} onCerrar={() => {}} />,
    );
    expect((screen.getByRole("textbox", { name: /Valor de BASE EXTRA COBERTURA ANYELUZ TONO 01/ }) as HTMLInputElement)
      .value).toBe("01");
    const como = screen.getByRole("combobox", { name: /Como queda BASE EXTRA COBERTURA ANYELUZ TONO 02/ }) as
      HTMLSelectElement;
    expect(como.value).toBe("ASOCIAR");
    expect(screen.getByText(/el generico tiene 7 unidades: Principal 7/)).toBeTruthy();
    // Con unidades, el generico no puede ser un tono.
    expect((screen.getAllByRole("radio")[1] as HTMLInputElement).disabled).toBe(true);
  });

  it("revisa en el backend, muestra la vista previa y separa con su huella y su clave", async () => {
    revisar.mockResolvedValue({ ok: true, valor: revision() });
    separar.mockResolvedValue({
      ok: true,
      valor: { escritura: "HECHA", operacion: { resumen: ["Grupo base-extra-cobertura-anyeluz: 2 variantes."] } },
    });
    const hecho = vi.fn();
    render(<SepararEnVariantes businessId="b1" propuesta={propuesta()} permisos={todos} onHecho={hecho} onCerrar={() => {}} />);

    fireEvent.click(screen.getByRole("button", { name: "Revisar la separacion" }));
    await waitFor(() => expect(revisar).toHaveBeenCalledTimes(1));
    const pedido = revisar.mock.calls[0][1];
    expect(pedido).toMatchObject({ generico: "gen-1", destino: "RETIRAR", publicar: true });
    expect(pedido.variantes).toEqual([
      { empresa: "4", luciaId: 104, accion: "CREAR", producto: null, tipo: "TONO", nombre: null, valor: "01" },
      { empresa: "4", luciaId: 105, accion: "ASOCIAR", producto: "prod-02", tipo: "TONO", nombre: null, valor: "02" },
    ]);
    expect(separar).not.toHaveBeenCalled();
    expect(await screen.findByText(/7 unidades se quedan en el generico/)).toBeTruthy();
    expect(screen.getByText("El inventario: no se mueve ninguna unidad.")).toBeTruthy();

    fireEvent.click(await habilitado("Separar en 2 variantes"));
    await waitFor(() => expect(separar).toHaveBeenCalledTimes(1));
    expect(separar.mock.calls[0][1]).toMatchObject({ separacion: pedido, huella: HUELLA });
    expect(separar.mock.calls[0][1].clave.length).toBeGreaterThan(8);
    await waitFor(() => expect(hecho).toHaveBeenCalledWith("Grupo base-extra-cobertura-anyeluz: 2 variantes."));
  });

  it("con bloqueos no ofrece separar", async () => {
    revisar.mockResolvedValue({
      ok: true,
      valor: revision({ bloqueos: [{ codigo: "MISMO_ARTICULO", mensaje: "La referencia 104 dice lo mismo que el generico." }] }),
    });
    render(
      <SepararEnVariantes businessId="b1" propuesta={propuesta()} permisos={todos} onHecho={() => {}} onCerrar={() => {}} />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Revisar la separacion" }));
    expect(await screen.findByText(/dice lo mismo que el generico/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Separar en/ })).toBeNull();
  });

  it("sin permiso de crear solo se asocian productos que ya existen", () => {
    render(
      <SepararEnVariantes
        businessId="b1"
        propuesta={propuesta()}
        permisos={{ separar: true, crear: false, repartir: false }}
        onHecho={() => {}}
        onCerrar={() => {}}
      />,
    );
    expect(screen.getByText(/Sin el permiso de crear productos/)).toBeTruthy();
    const incluir01 = screen.getByRole("checkbox", { name: /Incluir BASE EXTRA COBERTURA ANYELUZ TONO 01/ }) as
      HTMLInputElement;
    expect(incluir01.checked).toBe(false);
    // Con una sola referencia no hay grupo: no se puede revisar.
    expect((screen.getByRole("button", { name: "Revisar la separacion" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("sin unidades, el generico puede ser una de las variantes y esa referencia se le asocia", async () => {
    revisar.mockResolvedValue({ ok: true, valor: revision({ destino: "COMO_VARIANTE" }) });
    render(
      <SepararEnVariantes businessId="b1" propuesta={propuesta(0)} permisos={todos} onHecho={() => {}} onCerrar={() => {}} />,
    );
    fireEvent.click(screen.getAllByRole("radio")[1]);
    fireEvent.change(screen.getByRole("combobox", { name: "Que variante es el generico" }), { target: { value: "104" } });
    fireEvent.click(screen.getByRole("button", { name: "Revisar la separacion" }));
    await waitFor(() => expect(revisar).toHaveBeenCalledTimes(1));
    const pedido = revisar.mock.calls[0][1];
    expect(pedido).toMatchObject({ destino: "COMO_VARIANTE", varianteDelGenerico: 104 });
    expect(pedido.variantes[0]).toMatchObject({ luciaId: 104, accion: "ASOCIAR", producto: "gen-1" });
  });
});
