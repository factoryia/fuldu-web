import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import type { UsoDeWhatsapp, UsoDeWhatsappCanal } from "@/types";

import { UsoDeWhatsappPanel } from "./uso-de-whatsapp";

/**
 * Lo que cobra Meta por WhatsApp, contado desde mezzi para avisar a tiempo.
 * Mezzi no cobra nada de esto: el negocio paga a Meta con su propia tarjeta.
 */

afterEach(cleanup);

const canal = (c: Partial<UsoDeWhatsappCanal> = {}): UsoDeWhatsappCanal => ({
  channelId: "c1",
  numero: "+57 321 234 1289",
  mes: "2026-10",
  respuestas: 120,
  gratisRestantes: 880,
  respuestasCobradas: 0,
  plantillas: 4,
  cercaDelLimite: false,
  faltaDePagoDesde: null,
  ...c,
});

const uso = (...canales: UsoDeWhatsappCanal[]): UsoDeWhatsapp => ({ gratisPorMes: 1000, canales });

describe("UsoDeWhatsappPanel", () => {
  it("sin numeros de WhatsApp no muestra nada", () => {
    const { container } = render(<UsoDeWhatsappPanel uso={uso()} />);
    expect(container.textContent).toBe("");
  });

  it("muestra las respuestas frente a las 1.000 gratis y las plantillas enviadas", () => {
    render(<UsoDeWhatsappPanel uso={uso(canal())} />);

    expect(screen.getByText(/de 1\.000 respuestas gratis/)).toBeTruthy();
    expect(screen.getByText(/Te quedan 880 gratis este mes/)).toBeTruthy();
    expect(screen.getByText(/plantillas enviadas · Meta cobra cada una/)).toBeTruthy();
    expect(screen.getByText(/mezzi no cobra nada de esto/)).toBeTruthy();
    // Sin problema de pago, solo la nota de donde ponerla.
    expect(screen.queryByText(/Meta esta frenando tus envios/)).toBeNull();
    expect(screen.getByText(/Abrir WhatsApp Manager/)).toBeTruthy();
  });

  it("cerca del limite avisa que despues Meta cobra", () => {
    render(<UsoDeWhatsappPanel uso={uso(canal({ respuestas: 950, gratisRestantes: 50, cercaDelLimite: true }))} />);
    expect(screen.getByText(/Te quedan 50 gratis. Despues Meta las cobra a tu tarjeta/)).toBeTruthy();
  });

  it("pasadas las gratis dice cuantas cobra Meta", () => {
    render(
      <UsoDeWhatsappPanel
        uso={uso(canal({ respuestas: 1250, gratisRestantes: 0, respuestasCobradas: 250, cercaDelLimite: true }))}
      />,
    );
    expect(screen.getByText(/Meta cobra 250 respuestas este mes/)).toBeTruthy();
  });

  it("si Meta freno un envio por falta de pago, lo dice en rojo con el enlace para arreglarlo", () => {
    render(<UsoDeWhatsappPanel uso={uso(canal({ faltaDePagoDesde: "2026-10-08T15:00:00Z" }))} />);

    expect(screen.getByText(/Meta esta frenando tus envios por falta de pago/)).toBeTruthy();
    const enlace = screen.getByRole("link", { name: /Agregar metodo de pago en Meta/ });
    expect(enlace.getAttribute("href")).toContain("business.facebook.com/wa/manage");
  });
});
