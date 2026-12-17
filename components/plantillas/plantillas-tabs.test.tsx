import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { PlantillasTabs, vistaDe, vistasDisponibles } from "./plantillas-tabs";

describe("vistasDisponibles", () => {
  it("quien gestiona plantillas tiene las cinco: lista, seguimiento, historial, segmentacion y envios", () => {
    expect(vistasDisponibles(true, true)).toEqual([
      "plantillas",
      "seguimiento",
      "historial",
      "listas",
      "segmentacion",
      "envios",
    ]);
  });

  it("el historial, la segmentacion y los envios, que listan contactos, solo para quien gestiona plantillas", () => {
    expect(vistasDisponibles(true, false)).toEqual(["plantillas", "seguimiento"]);
  });

  it("sin el seguimiento automatico no hay seguimiento ni historial; la segmentacion y los envios van aparte", () => {
    expect(vistasDisponibles(false, true)).toEqual(["plantillas", "listas", "segmentacion", "envios"]);
    expect(vistasDisponibles(false, false)).toEqual(["plantillas"]);
  });

  // La regla de 197e0ed6, tal cual: la segmentacion y los envios no pueden
  // cambiar cuando aparecen el seguimiento y el historial.
  it("quitando la segmentacion y los envios, quedan exactamente las secciones de antes", () => {
    const antes = (seguimiento: boolean, canManage: boolean) =>
      !seguimiento ? ["plantillas"] : canManage ? ["plantillas", "seguimiento", "historial"] : ["plantillas", "seguimiento"];
    for (const seguimiento of [true, false]) {
      for (const canManage of [true, false]) {
        expect(vistasDisponibles(seguimiento, canManage).filter((v) => v !== "listas" && v !== "segmentacion" && v !== "envios")).toEqual(
          antes(seguimiento, canManage),
        );
      }
    }
  });
});

describe("vistaDe", () => {
  it("una seccion que no se tiene cae en la lista de plantillas", () => {
    expect(vistaDe("historial", ["plantillas", "seguimiento"])).toBe("plantillas");
    expect(vistaDe("seguimiento", ["plantillas"])).toBe("plantillas");
    expect(vistaDe("cualquiera", ["plantillas", "seguimiento", "historial"])).toBe("plantillas");
    expect(vistaDe(undefined, ["plantillas", "seguimiento"])).toBe("plantillas");
  });

  it("devuelve la pedida si esta disponible", () => {
    expect(vistaDe("historial", ["plantillas", "seguimiento", "historial"])).toBe("historial");
    expect(vistaDe("segmentacion", ["plantillas", "segmentacion"])).toBe("segmentacion");
    expect(vistaDe("segmentacion", ["plantillas", "seguimiento"])).toBe("plantillas");
  });
});

describe("PlantillasTabs", () => {
  afterEach(cleanup);

  it("son enlaces y marcan la seccion actual", () => {
    render(<PlantillasTabs activa="seguimiento" vistas={["plantillas", "seguimiento"]} />);
    const enlaces = screen.getAllByRole("link");
    expect(enlaces.map((a) => a.getAttribute("href"))).toEqual(["/plantillas", "/plantillas?vista=seguimiento"]);
    expect(enlaces[1].getAttribute("aria-current")).toBe("page");
    expect(enlaces[0].getAttribute("aria-current")).toBeNull();
  });

  // Enlaces de verdad: cada pestana es una URL, asi que recargar, compartir y
  // los botones de atras y adelante del navegador funcionan sin codigo propio.
  it("las cuatro pestanas con sus nombres y su URL", () => {
    render(
      <PlantillasTabs activa="historial" vistas={["plantillas", "seguimiento", "historial", "segmentacion"]} />,
    );
    const enlaces = screen.getAllByRole("link");
    expect(enlaces.map((a) => a.getAttribute("href"))).toEqual([
      "/plantillas",
      "/plantillas?vista=seguimiento",
      "/plantillas?vista=historial",
      "/plantillas?vista=segmentacion",
    ]);
    expect(enlaces.map((a) => a.querySelector(".sm\\:inline")?.textContent)).toEqual([
      "Plantillas",
      "Seguimiento automatico",
      "Historial de envios",
      "Segmentar chats",
    ]);
    expect(enlaces.filter((a) => a.getAttribute("aria-current") === "page")).toEqual([enlaces[2]]);
  });

  it("la quinta, envios segmentados, con su nombre corto en el telefono", () => {
    render(<PlantillasTabs activa="envios" vistas={["plantillas", "segmentacion", "envios"]} />);
    const enlaces = screen.getAllByRole("link");
    expect(enlaces.map((a) => a.getAttribute("href"))).toEqual([
      "/plantillas",
      "/plantillas?vista=segmentacion",
      "/plantillas?vista=envios",
    ]);
    expect(enlaces[2].querySelector(".sm\\:inline")?.textContent).toBe("Envios segmentados");
    expect(enlaces[2].querySelector(".sm\\:hidden")?.textContent).toBe("Envios");
    expect(enlaces[2].getAttribute("aria-current")).toBe("page");
  });
});
