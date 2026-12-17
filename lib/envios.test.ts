import { describe, expect, it } from "vitest";

import {
  centavosDe,
  comparable,
  filaVacia,
  filasDe,
  gramosDe,
  intervalo,
  kilos,
  leerLista,
  validar,
  type FilaDeTarifa,
} from "./envios";
import type { ShippingWeightOperator } from "@/types";

/** Una fila para cualquier peso, como las de antes. */
function fila(clave: string, municipio: string, departamento: string, valor: string): FilaDeTarifa {
  return { clave, municipio, departamento, operador: "ANY", peso: "", valor };
}

/** Una regla por peso. */
function regla(
  clave: string,
  municipio: string,
  operador: ShippingWeightOperator,
  peso: string,
  valor: string,
  departamento = "Meta",
): FilaDeTarifa {
  return { clave, municipio, departamento, operador, peso, valor };
}

describe("tarifas de envio: lo que escribe la persona", () => {
  it("lee pesos con o sin puntos, signo o COP", () => {
    expect(centavosDe("8.800")).toBe(880_000);
    expect(centavosDe("$8.800")).toBe(880_000);
    expect(centavosDe("8800")).toBe(880_000);
    expect(centavosDe("8,800")).toBe(880_000);
    expect(centavosDe("12.000 COP")).toBe(1_200_000);
    expect(centavosDe("0")).toBe(0);
  });

  it("no adivina lo que no es un valor en pesos", () => {
    expect(centavosDe("")).toBeNull();
    expect(centavosDe("ocho mil")).toBeNull();
    expect(centavosDe("8.80")).toBeNull();
    expect(centavosDe("-8800")).toBeNull();
    expect(centavosDe("2000000")).toBeNull();
  });

  it("compara destinos como el backend: sin tildes ni mayusculas", () => {
    expect(comparable(" Bogotá ")).toBe("bogota");
    expect(comparable("Villavicencio (Meta)")).toBe("villavicencio meta");
  });

  it("lee el peso en kilos (coma o punto decimal) o con g/kg, en gramos enteros", () => {
    expect(gramosDe("2")).toBe(2_000);
    expect(gramosDe("2,5")).toBe(2_500);
    expect(gramosDe("2.5")).toBe(2_500);
    expect(gramosDe("0,25")).toBe(250);
    expect(gramosDe("1,999")).toBe(1_999);
    expect(gramosDe("2 kg")).toBe(2_000);
    expect(gramosDe("500 g")).toBe(500);
    expect(gramosDe("0")).toBe(0);
  });

  it("no acepta un peso negativo, con letras, con mas de 3 decimales o absurdo", () => {
    expect(gramosDe("")).toBeNull();
    expect(gramosDe("-2")).toBeNull();
    expect(gramosDe("dos")).toBeNull();
    expect(gramosDe("2,5555")).toBeNull();
    expect(gramosDe("1.5 g")).toBeNull();
    expect(gramosDe("Infinity")).toBeNull();
    expect(gramosDe("NaN")).toBeNull();
    expect(gramosDe("10001")).toBeNull();
  });

  it("escribe los kilos como el backend", () => {
    expect(kilos(2_000)).toBe("2 kg");
    expect(kilos(2_500)).toBe("2,5 kg");
    expect(kilos(250)).toBe("0,25 kg");
    expect(kilos(1_999)).toBe("1,999 kg");
    expect(kilos(1_500_000)).toBe("1.500 kg");
  });

  it("< y > son estrictos; <= y >= incluyen el limite", () => {
    const cumple = (op: ShippingWeightOperator, peso: number) => {
      const i = intervalo(op, 2_000);
      return peso >= i.desde && peso <= i.hasta;
    };
    expect([1_999, 2_000, 2_001].map((p) => cumple("LT", p))).toEqual([true, false, false]);
    expect([1_999, 2_000, 2_001].map((p) => cumple("LE", p))).toEqual([true, true, false]);
    expect([1_999, 2_000, 2_001].map((p) => cumple("GT", p))).toEqual([false, false, true]);
    expect([1_999, 2_000, 2_001].map((p) => cumple("GE", p))).toEqual([false, true, true]);
  });
});

describe("validar la tabla antes de guardar", () => {
  it("manda municipio, departamento o null, centavos y la condicion; ignora filas vacias", () => {
    const v = validar([
      fila("a", " Villavicencio ", "Meta", "8.800"),
      fila("b", "Bogotá", "", "12.000"),
      filaVacia(),
    ]);
    expect(v.errores).toEqual({});
    expect(v.filas).toEqual([
      { municipality: "Villavicencio", department: "Meta", amountCents: 880_000, weightOperator: "ANY", weightGrams: 0 },
      { municipality: "Bogotá", department: null, amountCents: 1_200_000, weightOperator: "ANY", weightGrams: 0 },
    ]);
    expect(v.destinos).toEqual([]);
    expect(v.avisos).toEqual([]);
  });

  it("marca la fila sin municipio ni departamento, el valor que no se entiende y el destino repetido", () => {
    const v = validar([
      fila("a", "Villavicencio", "Meta", "8.800"),
      fila("b", "", "", "12.500"),
      fila("c", "Acacias", "Meta", "doce mil"),
      fila("d", "villavicencio", "META", "9.000"),
    ]);
    expect(Object.keys(v.errores)).toEqual(["b", "c", "d"]);
    expect(v.errores.b).toContain("todo un departamento");
    expect(v.errores.d).toContain("ya esta en la tabla");
  });

  it("sin municipio y con departamento es la tarifa de todo el departamento (V294)", () => {
    const v = validar([
      fila("a", "Villavicencio", "Meta", "8.800"),
      fila("b", "", "Meta", "12.500"),
      fila("c", "Todo", "Cundinamarca", "16.500"),
      fila("d", "", "meta", "13.000"),
    ]);
    expect(Object.keys(v.errores)).toEqual(["d"]);
    expect(v.errores.d).toContain("ya esta en la tabla");
    expect(v.filas.map((f) => [f.municipality, f.department, f.amountCents])).toEqual([
      ["Villavicencio", "Meta", 880_000],
      [null, "Meta", 1_250_000],
      [null, "Cundinamarca", 1_650_000],
    ]);
    expect(leerLista("Todo, Meta, 12.000").filas[0]).toMatchObject({ municipio: "", departamento: "Meta" });
    expect(
      filasDe([{ id: "t", municipality: null, department: "Meta", amountCents: 1_250_000, weightOperator: "ANY", weightGrams: 0 }])[0]
        .municipio,
    ).toBe("");
  });

  it("muestra lo guardado en pesos con puntos y el peso en kilos", () => {
    const filas = filasDe([
      { id: "t1", municipality: "Villavicencio", department: "Meta", amountCents: 880_000, weightOperator: "ANY", weightGrams: 0 },
      { id: "t2", municipality: "Bogotá", department: null, amountCents: 1_500_000, weightOperator: "LE", weightGrams: 2_500 },
    ]);
    expect(filas).toEqual([
      { clave: "t1", municipio: "Villavicencio", departamento: "Meta", operador: "ANY", peso: "", valor: "8.800" },
      { clave: "t2", municipio: "Bogotá", departamento: "", operador: "LE", peso: "2,5", valor: "15.000" },
    ]);
  });

  it("varias reglas para un municipio: se mandan con su condicion en gramos", () => {
    const v = validar([
      regla("a", "Villavicencio", "LT", "2", "8.000"),
      regla("b", "Villavicencio", "GE", "2", "12.000"),
      regla("c", "Bogotá", "LE", "5", "15.000", ""),
      regla("d", "Bogotá", "GT", "5", "22.000", ""),
    ]);
    expect(v.errores).toEqual({});
    expect(v.filas.map((f) => [f.municipality, f.weightOperator, f.weightGrams, f.amountCents])).toEqual([
      ["Villavicencio", "LT", 2_000, 800_000],
      ["Villavicencio", "GE", 2_000, 1_200_000],
      ["Bogotá", "LE", 5_000, 1_500_000],
      ["Bogotá", "GT", 5_000, 2_200_000],
    ]);
    expect(v.destinos).toEqual([
      {
        destino: "Villavicencio, Meta",
        tramos: [
          { texto: "Menos de 2 kg", centavos: 800_000 },
          { texto: "Desde 2 kg", centavos: 1_200_000 },
        ],
      },
      {
        destino: "Bogotá",
        tramos: [
          { texto: "Hasta 5 kg", centavos: 1_500_000 },
          { texto: "Mas de 5 kg", centavos: 2_200_000 },
        ],
      },
    ]);
    expect(v.avisos).toEqual([]);
  });

  it("un peso que no es un numero o '< 0 kg' es un error de esa fila", () => {
    const v = validar([
      regla("a", "Villavicencio", "LT", "dos", "8.000"),
      regla("b", "Granada", "LT", "0", "8.000"),
      regla("c", "Acacias", "GE", "", "8.000"),
    ]);
    expect(v.errores.a).toBe("Escribe el peso en kilos, por ejemplo 2 o 2,5.");
    expect(v.errores.b).toContain("no se cumple con ningun pedido");
    expect(v.errores.c).toBe("Escribe el peso en kilos, por ejemplo 2 o 2,5.");
  });

  it("reglas repetidas, equivalentes, cruzadas o mezcladas con tarifa unica son errores", () => {
    const repetida = validar([regla("a", "V", "LT", "2", "1"), regla("b", "V", "LT", "2", "2")]);
    expect(repetida.errores.b).toContain('la regla "peso < 2 kg" esta dos veces');

    const equivalentes = validar([regla("a", "V", "LT", "2", "1"), regla("b", "V", "LE", "1,999", "2")]);
    expect(equivalentes.errores.b).toContain("cubren exactamente los mismos pesos");

    const cruzadas = validar([regla("a", "V", "LE", "5", "1"), regla("b", "V", "GE", "2", "2")]);
    expect(cruzadas.errores.b).toContain("se cruzan: un pedido de 2 kg a 5 kg cumple las dos");

    const mezcladas = validar([fila("a", "V", "Meta", "9.000"), regla("b", "V", "GE", "2", "2")]);
    expect(mezcladas.errores.b).toContain("tarifa para cualquier peso y tambien reglas por peso");
    expect(mezcladas.filas).toHaveLength(1);
  });

  it("reglas escalonadas: avisa que se cruzan y muestra cuanto se cobra en cada tramo", () => {
    const v = validar([
      regla("a", "Granada", "LT", "5", "12.000"),
      regla("b", "Granada", "LT", "2", "8.000"),
      regla("c", "Granada", "GE", "5", "20.000"),
    ]);
    expect(v.errores).toEqual({});
    expect(v.destinos[0].tramos).toEqual([
      { texto: "Menos de 2 kg", centavos: 800_000 },
      { texto: "Desde 2 kg y menos de 5 kg", centavos: 1_200_000 },
      { texto: "Desde 5 kg", centavos: 2_000_000 },
    ]);
    expect(v.avisos).toHaveLength(1);
    expect(v.avisos[0]).toContain("se cobra la del limite mas cercano");
  });

  it("un hueco entre reglas no impide guardar, pero se avisa que queda por confirmar", () => {
    const v = validar([regla("a", "Villavicencio", "LT", "2", "8.000"), regla("b", "Villavicencio", "GT", "5", "20.000")]);
    expect(v.errores).toEqual({});
    expect(v.destinos[0].tramos).toEqual([
      { texto: "Menos de 2 kg", centavos: 800_000 },
      { texto: "Desde 2 kg y hasta 5 kg", centavos: null },
      { texto: "Mas de 5 kg", centavos: 2_000_000 },
    ]);
    expect(v.avisos).toEqual([
      "Villavicencio, Meta: desde 2 kg y hasta 5 kg no tiene tarifa; esos pedidos quedan con el envio por confirmar.",
    ]);

    const soloHasta = validar([regla("a", "Granada", "LE", "3", "8.000")]);
    expect(soloHasta.avisos[0]).toContain("mas de 3 kg no tiene tarifa");
  });

  it("cada municipio con su configuracion: uno por peso no afecta a otro con tarifa unica", () => {
    const v = validar([
      regla("a", "Villavicencio", "LT", "2", "8.000"),
      regla("b", "Villavicencio", "GE", "2", "12.000"),
      fila("c", "Bogotá", "", "18.000"),
    ]);
    expect(v.errores).toEqual({});
    expect(v.destinos.map((d) => d.destino)).toEqual(["Villavicencio, Meta"]);
  });
});

describe("pegar una lista", () => {
  it("entiende 'Municipio, Departamento, Valor', 'Municipio, Valor' y tabuladores", () => {
    const r = leerLista("Villavicencio, Meta, 8.800\nBogota, 12.000\nAcacías\tMeta\t12500\n\n");
    expect(r.noLeidas).toEqual([]);
    expect(r.filas.map(({ municipio, departamento, valor }) => [municipio, departamento, valor])).toEqual([
      ["Villavicencio", "Meta", "8.800"],
      ["Bogota", "", "12.000"],
      ["Acacías", "Meta", "12500"],
    ]);
  });

  it("entiende una condicion de peso antes del valor", () => {
    const r = leerLista("Villavicencio, Meta, < 2 kg, 8.000\nBogota; >= 2.5; 12.000\nGranada\tMeta\t=<500 g\t9000");
    expect(r.noLeidas).toEqual([]);
    expect(r.filas.map((f) => [f.municipio, f.departamento, f.operador, f.peso, f.valor])).toEqual([
      ["Villavicencio", "Meta", "LT", "2", "8.000"],
      ["Bogota", "", "GE", "2,5", "12.000"],
      ["Granada", "Meta", "LE", "0,5", "9000"],
    ]);
  });

  it("devuelve aparte lo que no entiende", () => {
    const r = leerLista("Villavicencio\nCiudades capitales: 18.500 pesos\nGranada, Meta, 12.500\nAcacias, Meta, == 2, 9.000");
    expect(r.filas).toHaveLength(1);
    expect(r.noLeidas).toEqual(["Villavicencio", "Ciudades capitales: 18.500 pesos", "Acacias, Meta, == 2, 9.000"]);
  });
});

describe("envio gratis desde (The Body Shop, 3-nov-2026)", () => {
  it("se guarda en centavos y se muestra en pesos", () => {
    const fila = { ...filaVacia({ municipio: "Bogotá", valor: "12.000" }), gratisDesde: "200.000" };
    const v = validar([fila]);
    expect(v.filas[0]).toMatchObject({ amountCents: 1_200_000, freeFromCents: 20_000_000 });
    expect(
      filasDe([
        { id: "b", municipality: "Bogotá", department: null, amountCents: 1_200_000, weightOperator: "ANY", weightGrams: 0, freeFromCents: 20_000_000 },
      ])[0].gratisDesde,
    ).toBe("200.000");
  });

  it("un valor que no se puede leer se dice", () => {
    const v = validar([{ ...filaVacia({ municipio: "Bogotá", valor: "12.000" }), gratisDesde: "mucho" }]);
    expect(Object.values(v.errores)[0]).toMatch(/gratis desde/);
  });
});

describe("zonas, adicional, tarifa por definir, entrega y pagos (The Body Shop, nov-2026)", () => {
  const urbano = (clave: string, extra: Partial<FilaDeTarifa> = {}): FilaDeTarifa => ({
    ...filaVacia({ municipio: "Villavicencio", departamento: "Meta", valor: "", gratisDesde: "50.000" }),
    clave,
    zona: "Perimetro urbano",
    criterio: "Dentro del perimetro urbano",
    entrega: "El mismo dia",
    datafono: true,
    qr: true,
    ...extra,
  });

  it("una tarifa vacia esta por definir: se manda en null y se avisa, sin impedir guardar", () => {
    const v = validar([urbano("a"), urbano("b", { zona: "Fuera del perimetro urbano", criterio: "Fuera", recargo: "15.000", entrega: "" })]);
    expect(v.errores).toEqual({});
    expect(v.filas).toEqual([
      {
        municipality: "Villavicencio",
        department: "Meta",
        amountCents: null,
        weightOperator: "ANY",
        weightGrams: 0,
        freeFromCents: 5_000_000,
        zone: "Perimetro urbano",
        zoneCriteria: "Dentro del perimetro urbano",
        deliveryTime: "El mismo dia",
        cardOnDelivery: true,
        qrOnDelivery: true,
      },
      {
        municipality: "Villavicencio",
        department: "Meta",
        amountCents: null,
        weightOperator: "ANY",
        weightGrams: 0,
        freeFromCents: 5_000_000,
        zone: "Fuera del perimetro urbano",
        zoneCriteria: "Fuera",
        surchargeCents: 1_500_000,
        cardOnDelivery: true,
        qrOnDelivery: true,
      },
    ]);
    expect(v.avisos).toContain(
      "Villavicencio, Meta (zona: Perimetro urbano): la tarifa esta por definir; las compras desde $50.000 salen " +
        "gratis y las demas quedan con el envio por confirmar.",
    );
  });

  it("tarifas con y sin zona del mismo municipio no se guardan juntas; con la general inactiva si", () => {
    const general = fila("g", "Villavicencio", "Meta", "8.800");
    let v = validar([general, urbano("a")]);
    expect(v.errores.a).toContain("tarifas sin zona y tarifas por zona");
    v = validar([{ ...general, activa: false }, urbano("a")]);
    expect(v.errores).toEqual({});
    expect(v.filas[0]).toMatchObject({ active: false });
  });

  it("la misma regla dos veces no entra aunque una este inactiva; dos descripciones de una zona tampoco", () => {
    let v = validar([urbano("a"), urbano("b", { zona: "perimetro URBANO", activa: false })]);
    expect(v.errores.b).toContain("esta dos veces (una inactiva tambien cuenta)");
    v = validar([
      urbano("a", { operador: "LT", peso: "2" }),
      urbano("b", { operador: "GE", peso: "2", criterio: "Otra cosa" }),
    ]);
    expect(v.errores.b).toContain("dos descripciones distintas");
  });

  it("una descripcion sin zona, un adicional que no es un valor o una zona sin letras son errores", () => {
    const v = validar([
      urbano("a", { zona: "", criterio: "Dentro" }),
      urbano("b", { recargo: "quince" }),
      urbano("c", { zona: "--" }),
    ]);
    expect(v.errores.a).toContain("va con el nombre de la zona");
    expect(v.errores.b).toContain("adicional en pesos");
    expect(v.errores.c).toContain("letras o numeros");
  });

  it("zonas sin descripcion: se avisa que el agente no las elige (Bogota con tres tarifas)", () => {
    const bogota = (clave: string, zona: string, valor: string): FilaDeTarifa => ({
      ...filaVacia({ municipio: "Bogota", valor, gratisDesde: "200.000" }),
      clave,
      zona,
    });
    const v = validar([bogota("1", "Tarifa 1", "12.000"), bogota("2", "Tarifa 2", "16.000"), bogota("3", "Tarifa 3", "20.000")]);
    expect(v.errores).toEqual({});
    expect(v.avisos.join(" ")).toContain('"Tarifa 1", "Tarifa 2", "Tarifa 3" no dicen que direcciones cubren');
  });

  it("lo guardado vuelve a la pantalla tal cual", () => {
    const [f] = filasDe([
      {
        id: "z",
        municipality: "Villavicencio",
        department: "Meta",
        amountCents: null,
        weightOperator: "ANY",
        weightGrams: 0,
        freeFromCents: 5_000_000,
        zone: "Fuera del perimetro urbano",
        zoneCriteria: "Fuera",
        surchargeCents: 1_500_000,
        deliveryTime: null,
        cardOnDelivery: true,
        qrOnDelivery: false,
        active: false,
      },
    ]);
    expect(f).toMatchObject({ valor: "", gratisDesde: "50.000", zona: "Fuera del perimetro urbano", recargo: "15.000", datafono: true, activa: false });
    expect(f.qr).toBeUndefined();
  });
});
