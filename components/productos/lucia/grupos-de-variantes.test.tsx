import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { ProductoDeMezzi } from "@/lib/conciliacion-lucia";
import type {
  CandidataDelGrupo,
  GrupoConEstado,
  MiembroConEstado,
  RevisionDeAgregado,
  RevisionDeReparto,
} from "@/lib/variantes-lucia";

const grupos = vi.fn();
const revisar = vi.fn();
const repartir = vi.fn();
const candidatas = vi.fn();
const revisarAgregado = vi.fn();
const agregar = vi.fn();
vi.mock("@/lib/actions/catalogo-lucia", () => ({
  gruposDeVariantesLuciaAction: (...a: unknown[]) => grupos(...a),
  revisarRepartoLuciaAction: (...a: unknown[]) => revisar(...a),
  repartirVariantesLuciaAction: (...a: unknown[]) => repartir(...a),
  candidatasDelGrupoLuciaAction: (...a: unknown[]) => candidatas(...a),
  revisarAgregadoLuciaAction: (...a: unknown[]) => revisarAgregado(...a),
  agregarVarianteLuciaAction: (...a: unknown[]) => agregar(...a),
}));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const { GruposDeVariantes } = await import("./grupos-de-variantes");

const HUELLA = "e".repeat(64);

const producto = (id: string, titulo: string, publicado = true): ProductoDeMezzi => ({
  id,
  sku: id.toUpperCase(),
  titulo,
  marca: "Anyeluz",
  categoria: "Maquillaje",
  precioCentavos: 5_990_000,
  publicado,
  disponible: true,
  fotos: 1,
  stock: 0,
  enUbicaciones: 0,
  historico: false,
});

const variante = (id: string, tono: string, codigo: string | null): MiembroConEstado => ({
  producto: producto(id, `Base Anyeluz Tono ${tono}`),
  atributos: [{ nombre: "Tono", valor: tono }],
  vinculo: { id: `v-${id}`, empresa: "4", luciaId: 100 + Number(tono), productId: id, metodo: "CREADO", codigo,
    codigoUnico: true, nombre: null, marca: null, ausente: false },
  estado: codigo ? "VALIDA" : "SIN_CODIGO",
  existencias: [],
  unidades: 0,
  seOfrece: true,
});

const conGenerico = (): GrupoConEstado => ({
  grupo: "base-anyeluz",
  variantes: [variante("t01", "01", "AN-01"), variante("t02", "02", null)],
  genericos: [
    {
      producto: producto("gen", "Base Anyeluz", false),
      atributos: [],
      vinculo: null,
      estado: "SIN_VINCULO",
      existencias: [
        { ubicacion: "u1", nombre: "Principal", unidades: 5 },
        { ubicacion: "u2", nombre: "Bodega", unidades: 2 },
      ],
      unidades: 7,
      seOfrece: false,
    },
  ],
  sinIdentificacion: 1,
  unidadesPendientes: 7,
});

const revision = (): RevisionDeReparto => ({
  generico: producto("gen", "Base Anyeluz", false),
  grupo: "base-anyeluz",
  repartos: [{ ubicacion: "u1", variante: "t01", unidades: 3 }],
  quedanEnElGenerico: [
    { ubicacion: "u1", nombre: "Principal", unidades: 2 },
    { ubicacion: "u2", nombre: "Bodega", unidades: 2 },
  ],
  pasan: 3,
  bloqueos: [],
  avisos: ["4 unidades se quedan en el generico, pendientes de revision."],
  huella: HUELLA,
});

const tono03 = (): CandidataDelGrupo => ({
  referencia: {
    empresa: "4",
    luciaId: 103,
    codigo: null,
    codigoDeBarras: null,
    codigoUnico: true,
    nombre: "BASE ANYELUZ TONO 03",
    marca: "ANYELUZ",
    categoria: "MAQUILLAJE",
    unidad: "UND",
    precioCentavos: 5_990_000,
    importacion: "imp",
    fila: 3,
    importadaEn: "2026-11-23T00:00:00Z",
    clase: "REVISION",
    resultado: "PENDIENTE_REVISION",
    motivos: [],
  },
  tipo: "TONO",
  valor: "03",
  distingue: ["03"],
  estado: "PENDIENTE",
  asociable: null,
});

const revisionDelAgregado = (): RevisionDeAgregado => ({
  grupo: "base-anyeluz",
  modelo: producto("t01", "Base Anyeluz Tono 01"),
  publicar: true,
  variante: {
    luciaId: 103,
    codigo: null,
    accion: "CREAR",
    productId: null,
    sku: "lucia-103",
    titulo: "Base Anyeluz Tono 03",
    precioCentavos: 5_990_000,
    atributo: { nombre: "Tono", valor: "03" },
    estado: "SIN_CODIGO",
    publicada: false,
    avisos: ["Queda sin publicar: sin identificacion valida en Lucia no sale a la venta al crearla."],
  },
  nombres: ["Tono"],
  miembros: 2,
  bloqueos: [],
  avisos: ["Queda sin publicar: su identificacion en Lucia no es valida."],
  intacto: ["Las 2 variantes que ya estan en el grupo: nombre, atributos, fotos, precio, publicacion, unidades."],
  huella: HUELLA,
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("GruposDeVariantes", () => {
  it("muestra cada variante con su codigo, su identificacion y las unidades pendientes del generico", () => {
    render(<GruposDeVariantes businessId="b1" inicial={[conGenerico()]} puedeRepartir={false} />);
    expect(screen.getByText("base-anyeluz")).toBeTruthy();
    expect(screen.getByText("1 sin identificacion valida en Lucia")).toBeTruthy();
    expect(screen.getByText(/AN-01 · 101/)).toBeTruthy();
    expect(screen.getByText("Identificado")).toBeTruthy();
    expect(screen.getByText("Sin codigo")).toBeTruthy();
    expect(screen.getByText(/7 unidades pendientes \(Principal 5 · Bodega 2\)/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Repartir unidades" })).toBeNull();
  });

  it("reparte con la vista previa del backend: solo lo que se escribio, con su huella", async () => {
    revisar.mockResolvedValue({ ok: true, valor: revision() });
    repartir.mockResolvedValue({ ok: true, valor: { escritura: "HECHA", operacion: { resumen: ["3 unidades repartidas."] } } });
    grupos.mockResolvedValue({ ok: true, valor: [conGenerico()] });
    render(<GruposDeVariantes businessId="b1" inicial={[conGenerico()]} puedeRepartir />);

    fireEvent.click(screen.getByRole("button", { name: "Repartir unidades" }));
    fireEvent.change(screen.getByRole("spinbutton", { name: "Principal: unidades para 01" }), { target: { value: "3" } });
    fireEvent.click(screen.getByRole("button", { name: "Revisar el reparto" }));
    await waitFor(() => expect(revisar).toHaveBeenCalledWith("b1", "gen", [{ ubicacion: "u1", variante: "t01", unidades: 3 }]));
    expect(await screen.findByText(/Pasan 3 unidades; se quedan en el generico: Principal 2 · Bodega 2/)).toBeTruthy();
    expect(repartir).not.toHaveBeenCalled();

    const boton = (await screen.findByRole("button", { name: "Repartir unidades" }, { timeout: 4000 })) as HTMLButtonElement;
    await waitFor(() => expect(boton.disabled).toBe(false));
    fireEvent.click(boton);
    await waitFor(() =>
      expect(repartir).toHaveBeenCalledWith("b1", expect.objectContaining({
        generico: "gen",
        repartos: [{ ubicacion: "u1", variante: "t01", unidades: 3 }],
        huella: HUELLA,
      })),
    );
    expect(await screen.findByText("3 unidades repartidas.")).toBeTruthy();
    await waitFor(() => expect(grupos).toHaveBeenCalledWith("b1"));
  });

  it("cierre 3.1: agrega el tono 03 con la vista previa del backend; sin codigo valido queda sin publicar", async () => {
    candidatas.mockResolvedValue({ ok: true, valor: [tono03()] });
    revisarAgregado.mockResolvedValue({ ok: true, valor: revisionDelAgregado() });
    agregar.mockResolvedValue({
      ok: true,
      valor: { escritura: "HECHA", operacion: { resumen: ["Grupo base-anyeluz: nueva Tono 03."] } },
    });
    grupos.mockResolvedValue({ ok: true, valor: [conGenerico()] });
    render(<GruposDeVariantes businessId="b1" inicial={[conGenerico()]} puedeRepartir={false} puedeAgregar puedeCrear />);

    fireEvent.click(screen.getByRole("button", { name: "Agregar variante" }));
    await waitFor(() => expect(candidatas).toHaveBeenCalledWith("b1", "base-anyeluz"));
    expect(await screen.findByText("BASE ANYELUZ TONO 03")).toBeTruthy();
    expect((screen.getByRole("textbox", { name: "Valor de la variante" }) as HTMLInputElement).value).toBe("03");

    const revisarBoton = screen.getByRole("button", { name: "Revisar la variante" }) as HTMLButtonElement;
    await waitFor(() => expect(revisarBoton.disabled).toBe(false));
    fireEvent.click(revisarBoton);
    await waitFor(() =>
      expect(revisarAgregado).toHaveBeenCalledWith("b1", {
        grupo: "base-anyeluz",
        variante: { empresa: "4", luciaId: 103, accion: "CREAR", producto: null, tipo: "TONO", nombre: null, valor: "03" },
        publicar: true,
      }),
    );
    expect(await screen.findByText("Queda sin publicar")).toBeTruthy();
    expect(agregar).not.toHaveBeenCalled();

    const boton = (await screen.findByRole("button", { name: "Agregar al grupo" }, { timeout: 4000 })) as HTMLButtonElement;
    await waitFor(() => expect(boton.disabled).toBe(false));
    fireEvent.click(boton);
    await waitFor(() =>
      expect(agregar).toHaveBeenCalledWith("b1", expect.objectContaining({ huella: HUELLA, motivo: "" })),
    );
    expect(await screen.findByText("Grupo base-anyeluz: nueva Tono 03.")).toBeTruthy();
    await waitFor(() => expect(grupos).toHaveBeenCalledWith("b1"));
  });

  it("cierre 3.1: sin permiso no se agrega; sin crear productos solo se asocia", async () => {
    render(<GruposDeVariantes businessId="b1" inicial={[conGenerico()]} puedeRepartir={false} />);
    expect(screen.queryByRole("button", { name: "Agregar variante" })).toBeNull();
    cleanup();

    candidatas.mockResolvedValue({ ok: true, valor: [] });
    render(<GruposDeVariantes businessId="b1" inicial={[conGenerico()]} puedeRepartir={false} puedeAgregar />);
    fireEvent.click(screen.getByRole("button", { name: "Agregar variante" }));
    expect(await screen.findByText(/No hay referencias sin vincular/)).toBeTruthy();
    const accion = screen.getByRole("combobox", { name: "Crear o asociar" }) as HTMLSelectElement;
    expect(accion.value).toBe("ASOCIAR");
    expect((screen.getByRole("option", { name: "Crear la variante" }) as HTMLOptionElement).disabled).toBe(true);
    expect((screen.getByRole("textbox", { name: "Empresa de Lucia" }) as HTMLInputElement).value).toBe("4");
  });
});
