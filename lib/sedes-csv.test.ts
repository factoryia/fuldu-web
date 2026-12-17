import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import {
  decodificarCsv,
  detectarSeparador,
  esVerdadero,
  leerFilas,
  leerSedesCsv,
} from "@/lib/sedes-csv";

// Las pruebas corren desde frontend/ (ahi vive vitest.config): en jsdom
// import.meta.url no es una ruta de archivo.
const AL_CARBON = readFileSync(
  join(process.cwd(), "lib/pruebas/sedes-al-carbon-barranquilla.csv"),
  "utf8",
);

/**
 * La importacion de sedes desde CSV (SED-08).
 *
 * Lo que se vigila es que un Excel guardado como CSV, tal como lo guarda un
 * dueno de restaurante, llegue entero: con ";" o ",", con tildes en los
 * encabezados, con barrios separados de cualquier forma razonable. Y que lo
 * que no se puede importar se diga antes, por fila.
 */
describe("leer el CSV de sedes", () => {
  it("lee las sedes de Al Carbon en Barranquilla", () => {
    const { sedes, errores } = leerSedesCsv(AL_CARBON);

    expect(errores).toEqual([]);
    expect(sedes).toHaveLength(2);

    const [viva, alegra] = sedes;
    expect(viva).toEqual({
      city: "Barranquilla",
      name: "Viva Barranquilla",
      address: "Cra 51 B # 87-50 Riomar",
      neighborhoods: [
        "Riomar",
        "Alto Prado",
        "Villa Santos",
        "El Golf",
        "Altos del Limón",
        "Country Club",
        "La Castellana",
        "Paraíso",
        "San Vicente",
      ],
      main: true,
      phone: null,
      mapUrl: null,
      delivers: false,
      deliveryUrl: null,
      notes: null,
    });
    expect(alegra.name).toBe("Parque Alegra");
    expect(alegra.main).toBe(false);
    expect(alegra.neighborhoods).toContain("Simón Bolívar");
    expect(alegra.neighborhoods).toHaveLength(10);
  });

  it("respeta las comas dentro de un campo entre comillas", () => {
    const csv = [
      "ciudad,sede,direccion,barrios",
      'Medellin,"Sede El Poblado, Parque Lleras","Cra 37, # 8A-32","Lleras, zona rosa;Provenza"',
      'Bogota,"La ""Única""",Cl 85,Chico',
    ].join("\n");

    const { sedes, errores } = leerSedesCsv(csv);

    expect(errores).toEqual([]);
    expect(sedes[0].name).toBe("Sede El Poblado, Parque Lleras");
    expect(sedes[0].address).toBe("Cra 37, # 8A-32");
    expect(sedes[0].neighborhoods).toEqual(["Lleras, zona rosa", "Provenza"]);
    expect(sedes[1].name).toBe('La "Única"');
  });

  it("acepta un salto de linea dentro de un campo entre comillas", () => {
    const filas = leerFilas('a,b\r\n"uno\ndos",tres\r\n', ",");
    expect(filas).toEqual([
      ["a", "b"],
      ["uno\ndos", "tres"],
    ]);
  });

  it("detecta el punto y coma que usa Excel en espanol", () => {
    const csv = [
      "ciudad;sede;direccion;barrios;principal",
      "Cali;Granada;Av 9N # 15-20;Granada / Versalles / Centenario;si",
    ].join("\r\n");

    expect(detectarSeparador(csv)).toBe(";");
    const { sedes, errores } = leerSedesCsv(csv);

    expect(errores).toEqual([]);
    expect(sedes[0]).toMatchObject({
      city: "Cali",
      name: "Granada",
      address: "Av 9N # 15-20",
      neighborhoods: ["Granada", "Versalles", "Centenario"],
      main: true,
    });
  });

  it("decide el separador por el encabezado aunque los barrios traigan ;", () => {
    expect(detectarSeparador("ciudad,sede,barrios\nX,Y,a;b;c;d;e;f")).toBe(",");
  });

  it("entiende encabezados con tildes, mayusculas y espacios", () => {
    const csv = [
      "﻿Ciudad;Sede;Dirección;Barrios;Principal;Teléfono;Mapa;Domicilio;Link domicilio;Notas",
      "Barranquilla;Viva;Cra 51;Riomar;Sí;3001234567;maps.app.goo.gl/abc;X;https://rappi.com/viva;Zona norte",
    ].join("\n");

    const { sedes, errores } = leerSedesCsv(csv);

    expect(errores).toEqual([]);
    expect(sedes[0]).toEqual({
      city: "Barranquilla",
      name: "Viva",
      address: "Cra 51",
      neighborhoods: ["Riomar"],
      main: true,
      phone: "3001234567",
      mapUrl: "https://maps.app.goo.gl/abc",
      delivers: true,
      deliveryUrl: "https://rappi.com/viva",
      notes: "Zona norte",
    });
  });

  it("separa los barrios por ;, / o salto de linea, sin vacios ni repetidos", () => {
    const csv = 'ciudad,sede,barrios\nCali,Sur,"Ciudad Jardín; Pance /  El Ingenio\nciudad jardin;;  "';

    const { sedes } = leerSedesCsv(csv);

    expect(sedes[0].neighborhoods).toEqual(["Ciudad Jardín", "Pance", "El Ingenio"]);
  });

  it("reconoce si, sí, x, true y 1 como verdadero", () => {
    for (const v of ["si", "Sí", "SI", "x", "X", "true", "TRUE", "1", " si "]) {
      expect(esVerdadero(v), v).toBe(true);
    }
    for (const v of ["no", "", "0", "false", "tal vez"]) {
      expect(esVerdadero(v), v).toBe(false);
    }
  });

  it("funciona con solo ciudad y sede: lo demas queda vacio", () => {
    const { sedes, errores } = leerSedesCsv("sede,ciudad\nCentro,Pereira\n");

    expect(errores).toEqual([]);
    expect(sedes).toEqual([
      {
        city: "Pereira",
        name: "Centro",
        address: null,
        neighborhoods: [],
        main: false,
        phone: null,
        mapUrl: null,
        delivers: false,
        deliveryUrl: null,
        notes: null,
      },
    ]);
  });

  it("con link de domicilio y la columna domicilio vacia, la sede despacha", () => {
    const { sedes } = leerSedesCsv(
      "ciudad,sede,domicilio,link_domicilio\nCali,Norte,,https://rappi.com/x\nCali,Sur,no,https://rappi.com/y",
    );

    expect(sedes[0].delivers).toBe(true);
    expect(sedes[1].delivers).toBe(false);
  });

  it("marca las filas sin ciudad o sin sede, y sigue con las demas", () => {
    const csv = [
      "ciudad,sede,direccion",
      ",Sin ciudad,Cl 1",
      "Bogota,,Cl 2",
      ",,Cl 3",
      "",
      "Bogota,Usaquen,Cl 4",
      "bogotá,USAQUEN,Cl 5",
    ].join("\n");

    const { sedes, errores } = leerSedesCsv(csv);

    expect(sedes.map((s) => s.name)).toEqual(["Usaquen"]);
    expect(errores).toEqual([
      { fila: 2, mensaje: "Falta la ciudad." },
      { fila: 3, mensaje: "Falta el nombre de la sede." },
      { fila: 4, mensaje: "Falta la ciudad y el nombre de la sede." },
      { fila: 7, mensaje: '"USAQUEN" en bogotá ya esta en la fila 6.' },
    ]);
  });

  it("sin columna de ciudad o de sede no importa nada y lo dice", () => {
    const { sedes, errores } = leerSedesCsv("nombre del local,direccion\nCentro,Cl 1");

    expect(sedes).toEqual([]);
    expect(errores).toEqual([
      { fila: 1, mensaje: 'Falta la columna "ciudad" y "sede" en la primera fila.' },
    ]);
  });

  it("un archivo vacio o solo con encabezado es un error, no una importacion de cero", () => {
    expect(leerSedesCsv("").errores).toHaveLength(1);
    expect(leerSedesCsv("ciudad,sede\n").errores).toEqual([
      { fila: 2, mensaje: "El archivo no trae ninguna sede." },
    ]);
  });

  it("lee un CSV guardado en Windows-1252 sin romper las tildes", () => {
    // "Simón" en Windows-1252: la o con tilde es un solo byte, 0xF3.
    const bytes = new Uint8Array([0x53, 0x69, 0x6d, 0xf3, 0x6e]);
    expect(decodificarCsv(bytes)).toBe("Simón");
    expect(decodificarCsv(new TextEncoder().encode("Simón"))).toBe("Simón");
  });
});
