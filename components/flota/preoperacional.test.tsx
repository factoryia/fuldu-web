import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { EnlaceDePreoperacional, FormatoPreoperacional, ResumenDePreoperacional, Vehiculo } from "@/types";

const crearEnlace = vi.fn();
const anular = vi.fn();
vi.mock("@/lib/actions/preoperacional", () => ({
  crearEnlaceAction: (...a: unknown[]) => crearEnlace(...a),
  deleteEnlaceAction: (...a: unknown[]) => anular(...a),
}));
vi.mock("@/lib/confirmar", () => ({ confirmar: async () => true }));
vi.mock("@/lib/foto-ligera", () => ({ fotoLigera: async () => new Blob(["jpg"], { type: "image/jpeg" }) }));
vi.mock("@/components/flota/firma", () => ({
  Firma: ({ onFirma }: { onFirma: (b: Blob) => void }) => (
    <button type="button" onClick={() => onFirma(new Blob(["png"], { type: "image/png" }))}>
      Firmar
    </button>
  ),
}));

const { PreoperacionalForm } = await import("./preoperacional-form");
const { Preoperacionales } = await import("./preoperacionales");
const { whatsappCon } = await import("@/lib/flota");

const FORMATO: FormatoPreoperacional = {
  codigo: "F",
  partes: [
    { clave: "luces", nombre: "Luces", puntos: [{ clave: "luces_1", nombre: "Luces bajas", pideFecha: false }] },
    { clave: "seguridad", nombre: "Seguridad", puntos: [{ clave: "seguridad_1", nombre: "Extintor", pideFecha: true }] },
  ],
};
const enviar = vi.fn();
const pulsar = (nombre: string | RegExp) => fireEvent.click(screen.getByRole("button", { name: nombre }));
const punto = (nombre: string, estado: string) =>
  fireEvent.click(within(screen.getByRole("group", { name: nombre })).getByRole("button", { name: estado }));

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute("open", "");
  };
  URL.createObjectURL = () => "blob:x";
  URL.revokeObjectURL = () => {};
  enviar.mockResolvedValue({ ok: true, datos: undefined });
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("Hacer un preoperacional", () => {
  it("no deja seguir con algo pendiente, y envia lo marcado con la foto y la firma", async () => {
    render(
      <PreoperacionalForm
        formato={FORMATO}
        hoy="2026-12-26"
        enviar={enviar}
        quien={{
          en: "panel",
          vehiculos: [{ id: "v1", nombre: "ABC123", detalle: "Renault", activo: true }],
          conductores: [{ id: "c1", nombre: "Ana", detalle: "", activo: true }],
          vehiculoId: "v1",
          conductorDe: { v1: "c1" },
        }}
      />,
    );
    pulsar("Siguiente");
    expect(screen.getByText("Elige el nivel de combustible.")).toBeTruthy();
    pulsar("1/2");
    pulsar("Siguiente");

    punto("Luces bajas", "Malo");
    pulsar("Siguiente");
    expect(screen.getByText("Falta la foto")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Foto de Luces bajas"), { target: { files: [new File(["x"], "x.png")] } });
    await screen.findByAltText("Foto de Luces bajas");
    pulsar("Siguiente");

    punto("Extintor", "Bueno");
    fireEvent.change(screen.getByLabelText("Vence *"), { target: { value: "2026-12-25" } });
    pulsar("Siguiente");
    expect(screen.getByText(/Está vencido/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Vence *"), { target: { value: "2027-12-25" } });
    pulsar("Siguiente");

    expect(screen.getByRole("button", { name: "Apto" })).toHaveProperty("disabled", true);
    pulsar("Apto con observaciones");
    pulsar("Guardar preoperacional");
    expect(screen.getByText("Falta la firma.")).toBeTruthy();
    pulsar("Firmar");
    pulsar("Guardar preoperacional");

    await waitFor(() => expect(enviar).toHaveBeenCalledOnce());
    const cuerpo = enviar.mock.calls[0][0] as FormData;
    expect([...cuerpo.keys()]).toEqual(["datos", "foto_luces_1", "firma"]);
    expect(JSON.parse(cuerpo.get("datos") as string)).toEqual({
      vehiculoId: "v1", conductorId: "c1", fecha: "2026-12-26", resultado: "APTO_CON_OBSERVACIONES", kilometraje: null,
      combustible: "MEDIO", observaciones: "",
      marcas: [
        { clave: "luces_1", estado: "MALO", nota: null, vence: null },
        { clave: "seguridad_1", estado: "BUENO", nota: null, vence: "2027-12-25" },
      ],
    });
  });

  it("con un enlace pide el nombre y el documento, no el resultado, y dice si el envio fallo", async () => {
    enviar.mockResolvedValue({ ok: false, message: "Este enlace ya se uso." });
    render(<PreoperacionalForm formato={FORMATO} hoy="2026-12-26" enviar={enviar} quien={{ en: "enlace", nombre: "Pedro" }} />);
    pulsar("Lleno");
    pulsar("Siguiente");
    expect(screen.getByText("Escribe tu nombre y tu documento.")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Tu documento *"), { target: { value: "99" } });
    pulsar("Siguiente");
    punto("Luces bajas", "Bueno");
    pulsar("Siguiente");
    punto("Extintor", "No aplica");
    pulsar("Siguiente");
    expect(screen.queryByText("Resultado *")).toBeNull();
    pulsar("Firmar");
    pulsar("Enviar inspección");
    expect(await screen.findByText("Este enlace ya se uso.")).toBeTruthy();
    const datos = JSON.parse((enviar.mock.calls[0][0] as FormData).get("datos") as string);
    expect(datos).toMatchObject({ nombre: "Pedro", documento: "99" });
    expect(datos).not.toHaveProperty("resultado");
  });
});

describe("Preoperacionales de la flota", () => {
  const vehiculo = (id: string, placa: string, estado = "DISPONIBLE") => ({ id, placa, marca: "Renault", linea: null, estado }) as Vehiculo;
  const hecho = (id: string, resultado: ResumenDePreoperacional["resultado"], creado: string): ResumenDePreoperacional => ({
    id, vehiculoId: "1", conductorId: null, fecha: "2026-12-26", kilometraje: null, resultado, malos: 1, inspector: "Ana", porEnlace: true, creado,
  });
  const enlace = (id: string, extra: Partial<EnlaceDePreoperacional> = {}): EnlaceDePreoperacional => ({
    id, vehiculoId: "2", destinatario: id, contacto: null, notas: null, vence: "2026-12-27T00:00:00Z", creado: "2026-12-26T00:00:00Z",
    preoperacionalId: null, token: null, ...extra,
  });
  const pintar = (puedeHacer = true) =>
    render(
      <Preoperacionales
        businessId="b1"
        vehiculos={[vehiculo("1", "ABC123"), vehiculo("2", "DEF456"), vehiculo("3", "GHI789", "RETIRADO")]}
        deHoy={[hecho("p2", "APTO", "2026-12-26T15:00:00Z"), hecho("p1", "NO_APTO", "2026-12-26T12:00:00Z")]}
        hechos={[]}
        enlaces={[enlace("Pedro"), enlace("Usado", { preoperacionalId: "p1" }), enlace("Vencido", { vence: "2026-12-25T00:00:00Z" })]}
        desde="2026-11-26"
        hasta="2026-12-26"
        ahora="2026-12-26T16:00:00.000Z"
        puedeHacer={puedeHacer}
      />,
    );

  it("cuenta el ultimo de cada vehiculo y solo muestra los enlaces que todavia sirven", () => {
    pintar(false);
    const hoy = within(screen.getByRole("region", { name: "Hoy" }));
    expect(hoy.getByText("1 de 2 hechos")).toBeTruthy();
    expect(hoy.getByRole("link", { name: "Ver el de ABC123" }).getAttribute("href")).toBe("/flota/preoperacionales/p2");
    expect(hoy.queryByText("GHI789")).toBeNull();
    expect(hoy.queryByRole("button")).toBeNull();
    const enlaces = within(screen.getByRole("region", { name: "Enlaces sin usar" }));
    expect(enlaces.getAllByRole("listitem")).toHaveLength(1);
  });

  it("crea el enlace y lo deja listo para mandar", async () => {
    crearEnlace.mockResolvedValue({ ok: true, datos: enlace("Pedro", { token: "llave", contacto: "300 000 0001" }) });
    pintar();
    pulsar("Pedir a un tercero el de DEF456");
    fireEvent.submit(screen.getByRole("form", { name: "Enlace de preoperacional" }));
    const whatsapp = await screen.findByRole("link", { name: "Enviar por WhatsApp" });
    expect(crearEnlace).toHaveBeenCalledWith("b1", { vehiculoId: "2", horas: 24, destinatario: null, contacto: null, notas: null });
    expect(whatsapp.getAttribute("href")).toMatch(/^https:\/\/wa\.me\/573000000001\?text=.*preoperacional%2Fllave$/);
    expect(whatsappCon("x", "pedro@prueba.co")).toBe("https://wa.me/?text=x");
  });
});
