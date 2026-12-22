import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * La accion de guardar un producto: lo que entra por el formulario y lo que
 * sale hacia el backend. Aqui importa sobre todo la cantidad en inventario,
 * porque vacio y cero significan cosas distintas y confundirlos deja un
 * producto como agotado sin que nadie lo haya querido.
 */
const crearApi = vi.fn();
const actualizarApi = vi.fn();
const simularApi = vi.fn();
const simularNuevoApi = vi.fn();
const revalidar = vi.fn();
const fijarFotos = vi.fn();
const agregarFoto = vi.fn();
const subirFicha = vi.fn();
const quitarFicha = vi.fn();
const leerFicha = vi.fn();

vi.mock("next/cache", () => ({ revalidatePath: (...a: unknown[]) => revalidar(...a) }));
vi.mock("@/lib/api", () => {
  class BackendError extends Error {
    constructor(
      readonly status: number,
      readonly code: string,
      message: string,
    ) {
      super(message);
    }
  }
  return {
    BackendError,
    createProduct: (...a: unknown[]) => crearApi(...a),
    updateProduct: (...a: unknown[]) => actualizarApi(...a),
    simulateProduct: (...a: unknown[]) => simularApi(...a),
    simulateNewProduct: (...a: unknown[]) => simularNuevoApi(...a),
    deleteProduct: vi.fn(),
    importProducts: vi.fn(),
    publishProduct: vi.fn(),
    uploadProductImage: vi.fn(),
    setProductImages: (...a: unknown[]) => fijarFotos(...a),
    addProductImage: (...a: unknown[]) => agregarFoto(...a),
    setProductCollections: vi.fn(),
    uploadTechnicalSheetFile: (...a: unknown[]) => subirFicha(...a),
    deleteTechnicalSheetFile: (...a: unknown[]) => quitarFicha(...a),
    readTechnicalSheet: (...a: unknown[]) => leerFicha(...a),
  };
});

const { guardarProductoAction, leerFichaTecnicaAction, simularProductoAction } = await import("./productos");

afterEach(() => {
  crearApi.mockReset();
  actualizarApi.mockReset();
  simularApi.mockReset();
  simularNuevoApi.mockReset();
  revalidar.mockReset();
  subirFicha.mockReset();
  quitarFicha.mockReset();
  leerFicha.mockReset();
});

function formulario(campos: Record<string, string>): FormData {
  const datos = new FormData();
  for (const [k, v] of Object.entries(campos)) datos.set(k, v);
  return datos;
}

/** Un producto valido al que solo le cambia la cantidad. */
function conCantidad(stockQuantity: string): FormData {
  return formulario({ title: "Casa Space Luxury", priceCents: "50.000", stockQuantity });
}

describe("guardar un producto: peso para el envio", () => {
  const conPeso = (weightKg: string) => formulario({ title: "Cafe", priceCents: "50.000", weightKg });

  it("los kilos viajan en gramos enteros", async () => {
    crearApi.mockResolvedValue({ id: "p1" });
    await guardarProductoAction("b1", null, {}, conPeso("0,25"));
    expect(crearApi).toHaveBeenCalledWith("b1", expect.objectContaining({ weightGrams: 250 }));
  });

  it("vacio es sin peso y viaja como null", async () => {
    actualizarApi.mockResolvedValue({ id: "p1" });
    await guardarProductoAction("b1", "p1", {}, conPeso(""));
    expect(actualizarApi).toHaveBeenCalledWith("b1", "p1", expect.objectContaining({ weightGrams: null }));
  });

  it("un peso que no se entiende lo dice en el campo y no sale nada", async () => {
    const r = await guardarProductoAction("b1", null, {}, conPeso("medio kilo"));
    expect(r.fieldErrors?.weightKg).toBe("Escribe el peso en kilos, por ejemplo 0,25 o 2");
    expect(crearApi).not.toHaveBeenCalled();
  });
});

describe("guardar un producto: cantidad en inventario", () => {
  it("vacio es sin control de inventario y viaja como null", async () => {
    crearApi.mockResolvedValue({ id: "p1" });

    const r = await guardarProductoAction("b1", null, {}, conCantidad(""));

    expect(r.guardadoAt).toBeTruthy();
    expect(crearApi).toHaveBeenCalledWith("b1", expect.objectContaining({ stockQuantity: null }));
  });

  it("si el formulario ni trae el campo, tambien es null", async () => {
    crearApi.mockResolvedValue({ id: "p1" });

    await guardarProductoAction(
      "b1", null, {}, formulario({ title: "Casa", priceCents: "50.000" }));

    expect(crearApi).toHaveBeenCalledWith("b1", expect.objectContaining({ stockQuantity: null }));
  });

  it("un numero viaja como numero", async () => {
    crearApi.mockResolvedValue({ id: "p1" });

    await guardarProductoAction("b1", null, {}, conCantidad("12"));

    expect(crearApi).toHaveBeenCalledWith("b1", expect.objectContaining({ stockQuantity: 12 }));
  });

  it("cero es cero (agotado), no vacio", async () => {
    actualizarApi.mockResolvedValue({ id: "p1" });

    await guardarProductoAction("b1", "p1", {}, conCantidad("0"));

    expect(actualizarApi).toHaveBeenCalledWith(
      "b1", "p1", expect.objectContaining({ stockQuantity: 0 }));
  });

  it("un negativo no es una cantidad: lo dice en el campo y no sale nada", async () => {
    const r = await guardarProductoAction("b1", null, {}, conCantidad("-1"));

    expect(r.fieldErrors?.stockQuantity).toBe("Pon una cantidad valida");
    expect(crearApi).not.toHaveBeenCalled();
    expect(revalidar).not.toHaveBeenCalled();
  });

  it("letras tampoco", async () => {
    const r = await guardarProductoAction("b1", null, {}, conCantidad("abc"));

    expect(r.fieldErrors?.stockQuantity).toBe("Pon una cantidad valida");
    expect(crearApi).not.toHaveBeenCalled();
  });

  it("ni decimales: no se vende medio producto", async () => {
    const r = await guardarProductoAction("b1", null, {}, conCantidad("1.5"));

    expect(r.fieldErrors?.stockQuantity).toBe("Pon una cantidad valida");
    expect(crearApi).not.toHaveBeenCalled();
  });
});

describe("GAL-03 guardar la galeria: quita, sube las nuevas y deja el orden pedido", () => {
  it("una nueva marcada como principal queda primera", async () => {
    actualizarApi.mockResolvedValue({ id: "p1" });
    const fotos = (...keys: string[]) => ({ id: "p1", images: keys.map((key) => ({ key, url: null })) });
    fijarFotos.mockReset().mockResolvedValueOnce(fotos("viejaA", "viejaC")).mockResolvedValueOnce(fotos("nueva2", "viejaA", "viejaC", "nueva1"));
    agregarFoto.mockReset()
      .mockResolvedValueOnce(fotos("viejaA", "viejaC", "nueva2"))
      .mockResolvedValueOnce(fotos("viejaA", "viejaC", "nueva2", "nueva1"));

    const datos = formulario({ title: "Kit", priceCents: "45.000", fotosOrden: JSON.stringify(["n:0", "k:viejaA", "k:viejaC", "n:1"]) });
    datos.append("fotosNuevas", new File(["x"], "nueva2.png", { type: "image/png" }));
    datos.append("fotosNuevas", new File(["y"], "nueva1.png", { type: "image/png" }));

    const r = await guardarProductoAction("b1", "p1", {}, datos);

    expect(r.aviso).toBeUndefined();
    expect(fijarFotos.mock.calls[0][2]).toEqual(["viejaA", "viejaC"]);
    expect(agregarFoto).toHaveBeenCalledTimes(2);
    expect(fijarFotos.mock.calls[1][2]).toEqual(["nueva2", "viejaA", "viejaC", "nueva1"]);
  });
});


describe("guardar un producto: la descripcion con formato", () => {
  const conDescripcion = (description: string) =>
    formulario({ title: "Crema corporal", priceCents: "50.000", description });

  it("viaja con el formato del editor y sin lo que no se permite", async () => {
    crearApi.mockResolvedValue({ id: "p1" });

    await guardarProductoAction("b1", null, {}, conDescripcion(
      '<p style="text-align: center"><b>Hidrata</b> <i>24 h</i></p><ul><li>Sin parabenos</li></ul>' +
        '<img src="x" onerror="alert(1)"><script>alert(1)</script>'));

    expect(crearApi).toHaveBeenCalledWith("b1", expect.objectContaining({
      description: '<p style="text-align: center"><strong>Hidrata</strong> <em>24 h</em></p><ul><li>Sin parabenos</li></ul>',
    }));
  });

  it("al editar, la descripcion que ya tenia formato vuelve igual", async () => {
    actualizarApi.mockResolvedValue({ id: "p1" });
    const guardada = '<p><strong><em>Oferta</em></strong></p><ol><li>Uno</li></ol><blockquote>Lo mejor</blockquote>';

    await guardarProductoAction("b1", "p1", {}, conDescripcion(guardada));

    expect(actualizarApi).toHaveBeenCalledWith("b1", "p1", expect.objectContaining({ description: guardada }));
  });

  it("el editor vacio viaja como null: sin descripcion", async () => {
    crearApi.mockResolvedValue({ id: "p1" });

    await guardarProductoAction("b1", null, {}, conDescripcion("<p><br></p>"));

    expect(crearApi).toHaveBeenCalledWith("b1", expect.objectContaining({ description: null }));
  });

  it("pasada del limite, contando el formato, lo dice en el campo y no sale nada", async () => {
    const r = await guardarProductoAction("b1", null, {}, conDescripcion(`<p>${"a".repeat(4995)}</p>`));

    expect(r.fieldErrors?.description).toMatch(/maximo 5000/);
    expect(crearApi).not.toHaveBeenCalled();
  });
});

describe("guardar un producto: el modo de uso (V224)", () => {
  const conModoDeUso = (usageInstructions: string) =>
    formulario({ title: "Mascarilla Bomba Ritual Botanico", priceCents: "57.000", usageInstructions });

  it("crear con modo de uso: viaja sin espacios de sobra y con sus renglones", async () => {
    crearApi.mockResolvedValue({ id: "p1" });

    await guardarProductoAction("b1", null, {}, conModoDeUso("  1. Aplica de medios a puntas.\n2. Deja 5 minutos.  "));

    expect(crearApi).toHaveBeenCalledWith("b1", expect.objectContaining({
      usageInstructions: "1. Aplica de medios a puntas.\n2. Deja 5 minutos.",
    }));
  });

  it("crear sin modo de uso: viaja vacio y el producto se guarda igual", async () => {
    crearApi.mockResolvedValue({ id: "p1" });

    const r = await guardarProductoAction("b1", null, {}, conModoDeUso(""));

    expect(r.error).toBeUndefined();
    expect(crearApi).toHaveBeenCalledWith("b1", expect.objectContaining({ usageInstructions: "" }));
  });

  it("editar: el texto nuevo reemplaza al guardado", async () => {
    actualizarApi.mockResolvedValue({ id: "p1" });

    await guardarProductoAction("b1", "p1", {}, conModoDeUso("Deja actuar 10 minutos."));

    expect(actualizarApi).toHaveBeenCalledWith("b1", "p1", expect.objectContaining({
      usageInstructions: "Deja actuar 10 minutos.",
    }));
  });

  it("borrarlo: el campo vacio viaja como \"\" (lo quita), no como null (que el backend lee como no tocar)", async () => {
    actualizarApi.mockResolvedValue({ id: "p1" });

    await guardarProductoAction("b1", "p1", {}, conModoDeUso("   "));

    const cuerpo = actualizarApi.mock.calls[0][2];
    expect(cuerpo.usageInstructions).toBe("");
  });

  it("los saltos del navegador (\\r\\n) se guardan como \\n y no cuentan doble para el limite", async () => {
    crearApi.mockResolvedValue({ id: "p1" });
    // 1990 letras y 9 saltos: con \n son 1999 y caben; con \r\n serian 2008.
    const lleno = Array.from({ length: 10 }, () => "a".repeat(199)).join("\r\n");

    const r = await guardarProductoAction("b1", null, {}, conModoDeUso(lleno));

    expect(r.fieldErrors).toBeUndefined();
    const enviado = crearApi.mock.calls[0][1].usageInstructions as string;
    expect(enviado).not.toContain("\r");
    expect(enviado.length).toBeLessThanOrEqual(2000);
  });

  it("pasado del limite lo dice en el campo y no sale nada", async () => {
    const r = await guardarProductoAction("b1", null, {}, conModoDeUso("a".repeat(2001)));

    expect(r.fieldErrors?.usageInstructions).toMatch(/maximo 2000/);
    expect(crearApi).not.toHaveBeenCalled();
  });
});

describe("guardar un producto: la ficha tecnica (V342)", () => {
  const conFichaTecnica = (technicalSheet: string) =>
    formulario({ title: "Licuadora Oster", priceCents: "57.000", technicalSheet });

  it("crear con ficha tecnica: viaja sin espacios de sobra y con sus renglones", async () => {
    crearApi.mockResolvedValue({ id: "p1" });

    await guardarProductoAction("b1", null, {}, conFichaTecnica("  Potencia: 1200 W\nCapacidad: 1,5 litros  "));

    expect(crearApi).toHaveBeenCalledWith("b1", expect.objectContaining({
      technicalSheet: "Potencia: 1200 W\nCapacidad: 1,5 litros",
    }));
  });

  it("crear sin ficha tecnica: viaja vacio y el producto se guarda igual", async () => {
    crearApi.mockResolvedValue({ id: "p1" });

    const r = await guardarProductoAction("b1", null, {}, conFichaTecnica(""));

    expect(r.error).toBeUndefined();
    expect(crearApi).toHaveBeenCalledWith("b1", expect.objectContaining({ technicalSheet: "" }));
  });

  it("editar: el texto nuevo reemplaza al guardado", async () => {
    actualizarApi.mockResolvedValue({ id: "p1" });

    await guardarProductoAction("b1", "p1", {}, conFichaTecnica("Potencia: 900 W"));

    expect(actualizarApi).toHaveBeenCalledWith("b1", "p1", expect.objectContaining({
      technicalSheet: "Potencia: 900 W",
    }));
  });

  it("borrarlo: el campo vacio viaja como \"\" (lo quita), no como null (que el backend lee como no tocar)", async () => {
    actualizarApi.mockResolvedValue({ id: "p1" });

    await guardarProductoAction("b1", "p1", {}, conFichaTecnica("   "));

    const cuerpo = actualizarApi.mock.calls[0][2];
    expect(cuerpo.technicalSheet).toBe("");
  });

  it("los saltos del navegador (\\r\\n) se guardan como \\n y no cuentan doble para el limite", async () => {
    crearApi.mockResolvedValue({ id: "p1" });
    // 4990 letras y 9 saltos: con \n son 4999 y caben; con \r\n serian 5008.
    const lleno = Array.from({ length: 10 }, () => "a".repeat(499)).join("\r\n");

    const r = await guardarProductoAction("b1", null, {}, conFichaTecnica(lleno));

    expect(r.fieldErrors).toBeUndefined();
    const enviado = crearApi.mock.calls[0][1].technicalSheet as string;
    expect(enviado).not.toContain("\r");
    expect(enviado.length).toBeLessThanOrEqual(5000);
  });

  it("pasado del limite lo dice en el campo y no sale nada", async () => {
    const r = await guardarProductoAction("b1", null, {}, conFichaTecnica("a".repeat(5001)));

    expect(r.fieldErrors?.technicalSheet).toMatch(/maximo 5000/);
    expect(crearApi).not.toHaveBeenCalled();
  });
});

describe("el archivo de la ficha tecnica (V343)", () => {
  const PDF = new File(["%PDF-1.7"], "licuadora.pdf", { type: "application/pdf" });
  const conArchivo = (campos: Record<string, string> = {}, archivo?: File) => {
    const f = formulario({ title: "Licuadora Oster", priceCents: "57.000", ...campos });
    if (archivo) f.set("technicalSheetFile", archivo);
    return f;
  };

  it("se sube despues de guardar, al producto que quedo", async () => {
    crearApi.mockResolvedValue({ id: "p1" });
    const r = await guardarProductoAction("b1", null, {}, conArchivo({}, PDF));
    expect(subirFicha).toHaveBeenCalledWith("b1", "p1", PDF);
    expect(quitarFicha).not.toHaveBeenCalled();
    expect(r.aviso).toBeUndefined();
  });

  it("sin tocarlo no se sube ni se quita (el input vacio viaja como un archivo de cero bytes)", async () => {
    actualizarApi.mockResolvedValue({ id: "p1" });
    await guardarProductoAction("b1", "p1", {}, conArchivo({ technicalSheetFileRemoved: "" }, new File([], "")));
    expect(subirFicha).not.toHaveBeenCalled();
    expect(quitarFicha).not.toHaveBeenCalled();
  });

  it("quitarlo lo borra; con uno nuevo, se reemplaza y ya", async () => {
    actualizarApi.mockResolvedValue({ id: "p1" });
    await guardarProductoAction("b1", "p1", {}, conArchivo({ technicalSheetFileRemoved: "1" }));
    expect(quitarFicha).toHaveBeenCalledWith("b1", "p1");
    quitarFicha.mockReset();
    await guardarProductoAction("b1", "p1", {}, conArchivo({ technicalSheetFileRemoved: "1" }, PDF));
    expect(subirFicha).toHaveBeenCalledTimes(1);
    expect(quitarFicha).not.toHaveBeenCalled();
  });

  it("si no se pudo subir, el producto quedo guardado y se dice", async () => {
    crearApi.mockResolvedValue({ id: "p1" });
    subirFicha.mockRejectedValue(new Error("red"));
    const r = await guardarProductoAction("b1", null, {}, conArchivo({}, PDF));
    expect(r.error).toBeUndefined();
    expect(r.productoId).toBe("p1");
    expect(r.aviso).toMatch(/El producto se guardo, pero el archivo de la ficha técnica no/);
  });

  it("leerla propone el texto limpio y no guarda nada", async () => {
    leerFicha.mockResolvedValue({ text: "<ul><li>Potencia: 1200 W</li></ul><script>x()</script>", notice: null });
    const f = new FormData();
    f.set("file", PDF);
    f.set("product", " Licuadora Oster ");
    expect(await leerFichaTecnicaAction("b1", f)).toEqual({ texto: "<ul><li>Potencia: 1200 W</li></ul>", aviso: null });
    expect(leerFicha).toHaveBeenCalledWith("b1", PDF, "Licuadora Oster");
    expect(subirFicha).not.toHaveBeenCalled();
    expect(actualizarApi).not.toHaveBeenCalled();
  });
});

describe("guardar un producto: un precio que invalidaria su promocion (27-oct-2026)", () => {
  it("el 409 del backend llega con su explicacion y no se da por guardado", async () => {
    const { BackendError } = await import("@/lib/api");
    const explicacion =
      "El precio nuevo deja sin precio valido la promocion activa (Lleva). Con ese descuento el precio queda en cero o menos. Cambiala, desactivala o quitala en la misma edicion.";
    actualizarApi.mockRejectedValue(
      new (BackendError as unknown as new (s: number, c: string, m: string) => Error)(
        409,
        "PROMOCION_INVALIDADA_POR_PRECIO",
        explicacion,
      ),
    );

    const r = await guardarProductoAction(
      "b1",
      "p1",
      {},
      formulario({ title: "Crema", priceCents: "9.000" }),
    );

    expect(r.error).toBe(explicacion);
    expect(r.guardadoAt).toBeFalsy();
    expect(actualizarApi).toHaveBeenCalledWith("b1", "p1", expect.not.objectContaining({ promotionAction: expect.anything() }));
  });
});

describe("la decision sobre la promocion al cambiar el precio (F5)", () => {
  const promocion = {
    name: "Semana del cuidado",
    description: "Cremas",
    type: "IMPORTE_POR_UNIDAD",
    percent: null,
    amountCents: 200_000,
    minQuantity: null,
    startsOn: null,
    endsOn: null,
    active: true,
    acceptance: { accepted: true, version: "v2" },
  };
  const guardado = {
    id: "v-250",
    priceCents: 900_000,
    effectivePriceCents: 700_000,
    promotion: { name: "Semana del cuidado", status: "VIGENTE" },
  };

  it("KEEP y REMOVE viajan tal cual, en la misma peticion que el precio", async () => {
    actualizarApi.mockResolvedValue(guardado);
    for (const accion of ["KEEP", "REMOVE"]) {
      await guardarProductoAction("b1", "v-250", {}, formulario({ title: "Crema", priceCents: "9.000", promotionAction: accion }));
      expect(actualizarApi).toHaveBeenLastCalledWith(
        "b1",
        "v-250",
        expect.objectContaining({ priceCents: 900_000, promotionAction: accion }),
      );
      expect(actualizarApi.mock.lastCall![2]).not.toHaveProperty("promotion");
    }
  });

  it("SET lleva la promocion con su aceptacion, y el resultado es el que devolvio el servidor", async () => {
    actualizarApi.mockResolvedValue(guardado);

    const r = await guardarProductoAction(
      "b1",
      "v-250",
      {},
      formulario({ title: "Crema", priceCents: "9.000", promotionAction: "SET", promotion: JSON.stringify(promocion) }),
    );

    expect(actualizarApi).toHaveBeenCalledWith(
      "b1",
      "v-250",
      expect.objectContaining({ promotionAction: "SET", promotion: promocion }),
    );
    expect(r.resultado).toEqual({ priceCents: 900_000, effectivePriceCents: 700_000, promotion: guardado.promotion });
  });

  it("una decision que no se puede leer no sale", async () => {
    const r = await guardarProductoAction(
      "b1",
      "v-250",
      {},
      formulario({ title: "Crema", priceCents: "9.000", promotionAction: "SET", promotion: "{roto" }),
    );
    expect(r.fieldErrors?.promotion).toBeTruthy();
    expect(actualizarApi).not.toHaveBeenCalled();
  });

  it("simular manda el mismo cuerpo que guardar y no guarda; el 409 vuelve con su codigo", async () => {
    const { BackendError } = await import("@/lib/api");
    simularApi.mockResolvedValueOnce(guardado);

    const ok = await simularProductoAction("b1", "v-250", formulario({ title: "Crema", priceCents: "9.000", promotionAction: "KEEP" }));

    expect(ok).toEqual({ ok: true, resultado: { priceCents: 900_000, effectivePriceCents: 700_000, promotion: guardado.promotion } });
    expect(simularApi).toHaveBeenCalledWith("b1", "v-250", expect.objectContaining({ priceCents: 900_000, promotionAction: "KEEP" }));
    expect(actualizarApi).not.toHaveBeenCalled();
    expect(revalidar).not.toHaveBeenCalled();

    simularApi.mockRejectedValueOnce(
      new (BackendError as unknown as new (s: number, c: string, m: string) => Error)(409, "PROMOCION_INVALIDADA_POR_PRECIO", "El precio nuevo deja sin precio valido la promocion activa."),
    );
    const no = await simularProductoAction("b1", "v-250", formulario({ title: "Crema", priceCents: "9.000" }));
    expect(no).toEqual({ ok: false, code: "PROMOCION_INVALIDADA_POR_PRECIO", error: "El precio nuevo deja sin precio valido la promocion activa." });
  });

  it("simular un producto que no existe (F8) usa la simulacion de crear y no la del PUT", async () => {
    simularNuevoApi.mockResolvedValueOnce(guardado);

    const r = await simularProductoAction(
      "b1",
      null,
      formulario({ title: "Crema", priceCents: "9.000", promotionAction: "SET", promotion: JSON.stringify({ name: "x" }) }),
    );

    expect(r.ok).toBe(true);
    expect(simularNuevoApi).toHaveBeenCalledWith("b1", expect.objectContaining({ priceCents: 900_000, promotionAction: "SET" }));
    expect(simularApi).not.toHaveBeenCalled();
    expect(crearApi).not.toHaveBeenCalled();
  });

  it("guardar devuelve el codigo del backend cuando no guarda", async () => {
    const { BackendError } = await import("@/lib/api");
    actualizarApi.mockRejectedValue(
      new (BackendError as unknown as new (s: number, c: string, m: string) => Error)(400, "REQUIERE_CONFIRMACION", "Acepta sus condiciones."),
    );
    const r = await guardarProductoAction("b1", "v-250", {}, formulario({ title: "Crema", priceCents: "9.000" }));
    expect(r).toEqual({ error: "Acepta sus condiciones.", code: "REQUIERE_CONFIRMACION" });
  });
});

describe("guardar un producto: costo y stock de antes (F-8)", () => {
  it("el costo viaja solo si el formulario lo tiene; vacio es desconocido", async () => {
    actualizarApi.mockResolvedValue({ id: "p1" });

    await guardarProductoAction(
      "b1", "p1", {}, formulario({ title: "Crema", priceCents: "9.000", unitCostCents: "6.500" }));
    expect(actualizarApi).toHaveBeenCalledWith(
      "b1", "p1", expect.objectContaining({ unitCostCents: 650_000, unitCostProvided: true }));

    actualizarApi.mockClear();
    await guardarProductoAction(
      "b1", "p1", {}, formulario({ title: "Crema", priceCents: "9.000", unitCostCents: "" }));
    expect(actualizarApi).toHaveBeenCalledWith(
      "b1", "p1", expect.objectContaining({ unitCostCents: null, unitCostProvided: true }));

    actualizarApi.mockClear();
    await guardarProductoAction("b1", "p1", {}, formulario({ title: "Crema", priceCents: "9.000" }));
    const cuerpo = actualizarApi.mock.calls[0][2];
    expect(cuerpo).not.toHaveProperty("unitCostCents");
    expect(cuerpo).not.toHaveProperty("unitCostProvided");
  });

  it("un costo que no es un numero se dice en el campo y no se guarda", async () => {
    const r = await guardarProductoAction(
      "b1", "p1", {}, formulario({ title: "Crema", priceCents: "9.000", unitCostCents: "barato" }));
    expect(r.fieldErrors?.unitCostCents).toBeTruthy();
    expect(actualizarApi).not.toHaveBeenCalled();
  });

  it("manda el stock con que se abrio el formulario, para no pisar una venta", async () => {
    actualizarApi.mockResolvedValue({ id: "p1" });

    await guardarProductoAction("b1", "p1", {}, formulario({
      title: "Crema", priceCents: "9.000", stockQuantity: "10", previousStockQuantity: "10",
    }));
    expect(actualizarApi).toHaveBeenCalledWith(
      "b1", "p1", expect.objectContaining({ stockQuantity: 10, previousStockQuantity: 10, previousStockProvided: true }));

    actualizarApi.mockClear();
    await guardarProductoAction("b1", "p1", {}, formulario({ title: "Crema", priceCents: "9.000" }));
    expect(actualizarApi.mock.calls[0][2]).not.toHaveProperty("previousStockQuantity");
    expect(actualizarApi.mock.calls[0][2]).not.toHaveProperty("previousStockProvided");
  });

  it("sin control, manda el stock de antes vacio y dice que va: no es un cambio de stock", async () => {
    actualizarApi.mockResolvedValue({ id: "p1" });

    await guardarProductoAction("b1", "p1", {}, formulario({
      title: "Crema", priceCents: "9.000", stockQuantity: "", previousStockQuantity: "",
    }));
    expect(actualizarApi).toHaveBeenCalledWith("b1", "p1", expect.objectContaining({
      stockQuantity: null, previousStockQuantity: null, previousStockProvided: true,
    }));
  });
});
