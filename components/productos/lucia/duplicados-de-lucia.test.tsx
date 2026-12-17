import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { DuplicadosLucia, ProductoDuplicadoLucia, RevisionUnionLucia } from "@/lib/catalogo-lucia";

const duplicados = vi.fn();
const revisar = vi.fn();
const unir = vi.fn();
const noEs = vi.fn();
vi.mock("@/lib/actions/catalogo-lucia", () => ({
  duplicadosLuciaAction: (...a: unknown[]) => duplicados(...a),
  revisarUnionLuciaAction: (...a: unknown[]) => revisar(...a),
  unirDuplicadoLuciaAction: (...a: unknown[]) => unir(...a),
  noEsDuplicadoLuciaAction: (...a: unknown[]) => noEs(...a),
}));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const { DuplicadosDeLucia } = await import("./duplicados-de-lucia");

const producto = (id: string, titulo: string, publicado: boolean, conFoto: boolean): ProductoDuplicadoLucia => ({
  id,
  sku: id.toUpperCase(),
  titulo,
  marca: "MILAGROS",
  categoria: "CAPILAR",
  precioCentavos: 3_990_000,
  publicado,
  conFoto,
});

const creado = producto("creado-1", "MILAGROS SHAMPOO PROFESSIONAL REPARACION INTENSIVA", false, false);
const shampoo = producto("shampoo", "Shampoo Profesional Reparacion Intensiva Milagros", true, true);
const acondicionador = producto("acondicionador", "Acondicionador Profesional Reparacion Intensiva Milagros", true, true);

const con = (puedeUnir = true, elementos = [
  { creado, luciaId: 900, luciaCodigo: "MIL-1", parecidos: [
    { producto: shampoo, similitud: 0.94 },
    { producto: acondicionador, similitud: 0.71 },
  ] },
]): DuplicadosLucia => ({
  sugerencias: { elementos, pagina: 0, tamano: 24, total: elementos.length },
  muyParecidos: elementos.length,
  parecidos: 0,
  creadosSinRevisar: 2814,
  puedeUnir,
});

const vacio = con(true, []);

const lado = (id: string, titulo: string) => ({
  id, sku: id, titulo, marca: "MILAGROS", stock: null, unidades: 0, existencias: [], movimientos: 3,
  filasDeImportacion: 1, lineasDePedido: 0,
});

/** La revision del backend: sin bloqueos y sin unidades, salvo que se diga otra cosa. */
const revision = (cambios: Partial<RevisionUnionLucia> = {}): RevisionUnionLucia => ({
  caso: "SIN_UNIDADES",
  modoDeInventario: "ACTIVAS",
  sePuedeUnir: true,
  bloqueos: [],
  avisos: [],
  traslado: [],
  unidadesQuePasan: 0,
  fotos: { delExistente: [], delCreado: [], resultado: [], seAgregan: 0 },
  variantesEnLucia: [],
  huella: "h".repeat(64),
  creado: lado("creado-1", creado.titulo),
  existente: lado("shampoo", shampoo.titulo),
  puedeMoverInventario: true,
  ...cambios,
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("DuplicadosDeLucia", () => {
  it("muestra el creado y los que ya estaban, con cuanto se parecen", () => {
    render(<DuplicadosDeLucia businessId="b1" inicial={con()} />);
    expect(screen.getByText("MILAGROS SHAMPOO PROFESSIONAL REPARACION INTENSIVA")).toBeTruthy();
    expect(screen.getByText("Shampoo Profesional Reparacion Intensiva Milagros")).toBeTruthy();
    expect(screen.getByText("94 %")).toBeTruthy();
    expect(screen.getByText("71 %")).toBeTruthy();
    expect(screen.getByText(/Creado desde Lucia · id 900 · codigo MIL-1/)).toBeTruthy();
  });

  it("Es este revisa la union en el backend, pide confirmar y une con la huella de esa revision", async () => {
    revisar.mockResolvedValue({ ok: true, valor: revision() });
    unir.mockResolvedValue({ ok: true, valor: { repetida: false, unidadesQuePasaron: 0, fotosAgregadas: 0 } });
    duplicados.mockResolvedValue({ ok: true, valor: vacio });
    render(<DuplicadosDeLucia businessId="b1" inicial={con()} />);

    fireEvent.click(screen.getAllByRole("button", { name: "Es este" })[0]);
    await waitFor(() => expect(revisar).toHaveBeenCalledWith("b1", "creado-1", "shampoo"));
    expect(unir).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.getByText(/No se deshace/)).toBeTruthy());
    // Mientras termina la revision el boton dice "Uniendo...": se espera a que vuelva a decir "Unir".
    fireEvent.click(await screen.findByRole("button", { name: "Unir" }));

    await waitFor(() => expect(unir).toHaveBeenCalledWith("b1", "creado-1", "shampoo", "h".repeat(64)));
    await waitFor(() => expect(duplicados).toHaveBeenCalledWith("b1", 0, 24));
    await waitFor(() => expect(screen.getByText(/queda vinculado con Lucia \(id 900\)/)).toBeTruthy());
  });

  it("Si pasan unidades lo dice antes de unir, por ubicacion, y despues confirma cuantas pasaron", async () => {
    const conUnidades = revision({
      caso: "PASAN_UNIDADES",
      traslado: [
        { ubicacionId: "u1", ubicacion: "Principal", unidades: 6, enLinea: true },
        { ubicacionId: "u2", ubicacion: "Bodega", unidades: 4, enLinea: false },
      ],
      unidadesQuePasan: 10,
      avisos: ["'Shampoo' empieza a llevar inventario: en linea se podran vender 6 unidades."],
    });
    revisar.mockResolvedValue({ ok: true, valor: conUnidades });
    unir.mockResolvedValue({ ok: true, valor: { repetida: false, unidadesQuePasaron: 10, fotosAgregadas: 0 } });
    duplicados.mockResolvedValue({ ok: true, valor: vacio });
    render(<DuplicadosDeLucia businessId="b1" inicial={con()} />);

    fireEvent.click(screen.getAllByRole("button", { name: "Es este" })[0]);
    await waitFor(() => expect(screen.getByText(/Pasan 10 unidades de inventario/)).toBeTruthy());
    expect(screen.getByText(/Principal 6, Bodega 4/)).toBeTruthy();
    expect(screen.getByText(/empieza a llevar inventario/)).toBeTruthy();
    fireEvent.click(await screen.findByRole("button", { name: "Unir y pasar 10 unidades" }));

    await waitFor(() => expect(screen.getByText(/Pasaron 10 unidades de inventario/)).toBeTruthy());
  });

  it("Antes de unir dice que se queda, que queda como registro historico y que pasa con las fotos", async () => {
    revisar.mockResolvedValue({
      ok: true,
      valor: revision({
        fotos: {
          delExistente: [{ clave: "b1/suya.webp", url: "https://ejemplo/suya.webp" }],
          delCreado: [
            { clave: "b1/copia.jpg", url: "https://ejemplo/copia.jpg", destino: "REPETIDA", igualA: "b1/suya.webp" },
            { clave: "b1/nueva.jpg", url: "https://ejemplo/nueva.jpg", destino: "SE_AGREGA", igualA: null },
          ],
          resultado: [
            { clave: "b1/suya.webp", url: "https://ejemplo/suya.webp" },
            { clave: "b1/nueva.jpg", url: "https://ejemplo/nueva.jpg" },
          ],
          seAgregan: 1,
        },
        variantesEnLucia: ["02", "03"],
      }),
    });
    unir.mockResolvedValue({ ok: true, valor: { repetida: false, unidadesQuePasaron: 0, fotosAgregadas: 1 } });
    duplicados.mockResolvedValue({ ok: true, valor: vacio });
    render(<DuplicadosDeLucia businessId="b1" inicial={con()} />);

    fireEvent.click(screen.getAllByRole("button", { name: "Es este" })[0]);
    await waitFor(() => expect(screen.getByText(/queda como registro historico de la union/)).toBeTruthy());
    expect(screen.getByText(/3 movimientos de inventario, 1 fila de importacion de Lucia/)).toBeTruthy();
    expect(screen.getByText("principal")).toBeTruthy();
    expect(screen.getByText("repetida")).toBeTruthy();
    expect(screen.getByText("se agrega")).toBeTruthy();
    expect(screen.getByText(/Compara las fotos antes de confirmar/)).toBeTruthy();
    expect(screen.getByText(/Lucia tiene 2 variantes mas de este producto/)).toBeTruthy();
    fireEvent.click(await screen.findByRole("button", { name: "Unir" }));
    await waitFor(() => expect(screen.getByText(/Se agrego 1 foto\./)).toBeTruthy());
    expect(screen.getByText(/quedo como registro historico/)).toBeTruthy();
  });

  it("Si no se puede unir, dice por que y no ofrece unir", async () => {
    revisar.mockResolvedValue({
      ok: true,
      valor: revision({
        caso: "LOS_DOS_CON_UNIDADES",
        sePuedeUnir: false,
        bloqueos: [{ motivo: "LOS_DOS_CON_UNIDADES", mensaje: "Los dos tienen unidades: Principal 10 y Principal 10." }],
      }),
    });
    render(<DuplicadosDeLucia businessId="b1" inicial={con()} />);

    fireEvent.click(screen.getAllByRole("button", { name: "Es este" })[0]);
    await waitFor(() => expect(screen.getByText(/Los dos tienen unidades/)).toBeTruthy());
    expect(screen.queryByRole("button", { name: /^Unir/ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Cerrar" }));
    expect(screen.queryByText(/Los dos tienen unidades/)).toBeNull();
    expect(unir).not.toHaveBeenCalled();
  });

  it("Cancelar no une nada", async () => {
    revisar.mockResolvedValue({ ok: true, valor: revision() });
    render(<DuplicadosDeLucia businessId="b1" inicial={con()} />);
    fireEvent.click(screen.getAllByRole("button", { name: "Es este" })[1]);
    // Mientras termina la revision, Cancelar esta deshabilitado: se espera a que se pueda pulsar.
    await waitFor(() =>
      expect((screen.getByRole("button", { name: "Cancelar" }) as HTMLButtonElement).disabled).toBe(false),
    );
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(unir).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByText(/No se deshace/)).toBeNull());
  });

  it("Es otro producto lo deja y recarga", async () => {
    noEs.mockResolvedValue({ ok: true, valor: null });
    duplicados.mockResolvedValue({ ok: true, valor: vacio });
    render(<DuplicadosDeLucia businessId="b1" inicial={con()} />);

    fireEvent.click(screen.getByRole("button", { name: "Es otro producto" }));

    await waitFor(() => expect(noEs).toHaveBeenCalledWith("b1", "creado-1"));
    await waitFor(() => expect(duplicados).toHaveBeenCalled());
  });

  it("Sin permiso para borrar productos no se puede unir", () => {
    render(<DuplicadosDeLucia businessId="b1" inicial={con(false)} />);
    for (const b of screen.getAllByRole("button", { name: "Es este" })) {
      expect((b as HTMLButtonElement).disabled).toBe(true);
    }
    expect(screen.getByText(/necesitas el permiso de eliminar productos/)).toBeTruthy();
    expect((screen.getByRole("button", { name: "Es otro producto" }) as HTMLButtonElement).disabled).toBe(false);
  });

  it("Un rechazo del servidor al unir se muestra, sin aviso de exito, y nada cambia", async () => {
    revisar.mockResolvedValue({ ok: true, valor: revision() });
    unir.mockResolvedValue({
      ok: false,
      message: "El inventario o los datos de estos productos cambiaron desde que los revisaste. No se unio nada.",
    });
    render(<DuplicadosDeLucia businessId="b1" inicial={con()} />);
    fireEvent.click(screen.getAllByRole("button", { name: "Es este" })[0]);
    await waitFor(() => expect(screen.getByRole("button", { name: "Unir" })).toBeTruthy());
    fireEvent.click(screen.getByRole("button", { name: "Unir" }));
    await waitFor(() => expect(screen.getByText(/cambiaron desde que los revisaste/)).toBeTruthy());
    expect(screen.queryByText(/queda vinculado con Lucia \(id/)).toBeNull();
    expect(duplicados).not.toHaveBeenCalled();
    expect(screen.getByText("MILAGROS SHAMPOO PROFESSIONAL REPARACION INTENSIVA")).toBeTruthy();
  });

  it("Un error al revisar se muestra y no ofrece unir", async () => {
    revisar.mockResolvedValue({ ok: false, message: "El producto creado desde Lucia ya no existe." });
    render(<DuplicadosDeLucia businessId="b1" inicial={con()} />);
    fireEvent.click(screen.getAllByRole("button", { name: "Es este" })[0]);
    await waitFor(() => expect(screen.getByText(/ya no existe/)).toBeTruthy());
    expect(screen.queryByRole("button", { name: "Unir" })).toBeNull();
  });

  it("Con varias paginas, el selector de cuantas por pagina vuelve a pedir desde la primera", async () => {
    duplicados.mockResolvedValue({ ok: true, valor: con() });
    const muchas = con();
    muchas.sugerencias.total = 60;
    render(<DuplicadosDeLucia businessId="b1" inicial={muchas} />);
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "12" } });
    await waitFor(() => expect(duplicados).toHaveBeenCalledWith("b1", 0, 12));
  });

  it("Sin sugerencias no ocupa espacio", () => {
    const { container } = render(<DuplicadosDeLucia businessId="b1" inicial={vacio} />);
    expect(container.innerHTML).toBe("");
  });
});
