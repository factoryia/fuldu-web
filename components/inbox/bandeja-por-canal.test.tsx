import { cleanup, render, renderHook, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { describirCanal, remitenteDelHilo } from "@/lib/inbox-canal";
import { CANAL_A, CANAL_B, hilo, NEGOCIO, pagina } from "@/lib/pruebas/bandeja";
import type { Conversation } from "@/types";

import { CamposCorreo } from "./campos-correo";
import { useInboxPage, type CargarPagina } from "./use-inbox-page";

/**
 * La regresion del incidente de MvL, vista desde la pantalla.
 *
 * Negocio con dos numeros de WhatsApp: A, el viejo, y B, el nuevo. El mismo
 * cliente tiene un hilo por cada uno. La bandeja de A tiene que mostrar solo
 * el hilo de A, la de B solo el de B, y cada hilo abierto tiene que decir su
 * propio numero y contestar por el, se este mirando la lista que se este
 * mirando. Que A y B "sean el mismo inbox" es exactamente lo que paso.
 */

afterEach(cleanup);

const CLIENTE = "+573009781651";
const hiloA = hilo(CANAL_A, CLIENTE, { id: "hilo-a", displayName: "Mauricio" });
const hiloB = hilo(CANAL_B, CLIENTE, { id: "hilo-b", displayName: "Mauricio" });

/** El servidor: cada canal devuelve exclusivamente su hilo. */
const pedidos: string[] = [];
const cargar: CargarPagina = async (opts) => {
  pedidos.push(opts.channelId ?? "todos");
  const porCanal: Record<string, Conversation[]> = {
    [CANAL_A.id]: [hiloA],
    [CANAL_B.id]: [hiloB],
  };
  const items = porCanal[opts.channelId ?? ""] ?? [];
  return {
    ok: true,
    items,
    hasMore: false,
    counts: { todas: items.length, sinLeer: items.length, archivadas: 0 },
  };
};

// La bandeja del negocio que "trajo el servidor". Una sola instancia, como
// en la pantalla: una identidad nueva en cada render seria un refresco
// infinito, y ese es justo el contrato del hook con router.refresh().
const inicial = pagina([hiloA, hiloB]);

function bandeja(numero: string | undefined) {
  return renderHook(
    ({ numero }) => useInboxPage({ businessId: NEGOCIO, numero, inicial, cargar }),
    { initialProps: { numero } },
  );
}

describe("MvL: dos numeros, dos bandejas", () => {
  it("la bandeja de A tiene solo el hilo de A, y la de B solo el de B", async () => {
    const { result, rerender } = bandeja(CANAL_A.id);
    await waitFor(() => expect(result.current.cargado).toBe(true));
    expect(result.current.items.map((c) => c.id)).toEqual(["hilo-a"]);
    expect(result.current.counts?.todas).toBe(1);

    rerender({ numero: CANAL_B.id });
    expect(result.current.items).toEqual([]);
    await waitFor(() => expect(result.current.cargado).toBe(true));
    expect(result.current.items.map((c) => c.id)).toEqual(["hilo-b"]);
    expect(result.current.counts?.todas).toBe(1);

    // Y cada bandeja se pidio con su canal: el servidor filtro, no la pantalla.
    expect(pedidos).toEqual([CANAL_A.id, CANAL_B.id]);
  });

  it("la bandeja del negocio los tiene a los dos, cada uno con su numero", () => {
    const { result } = bandeja(undefined);

    expect(result.current.items.map((c) => c.channelLabel)).toEqual([CANAL_A.label, CANAL_B.label]);
  });

  it("el hilo A abierto dice A; el hilo B dice B, aunque se este mirando la lista de A", () => {
    expect(describirCanal(hiloA)).toBe("WhatsApp · 311 846 3958");
    expect(describirCanal(hiloB)).toBe("WhatsApp · 321 234 1289");
    // El canal viene del hilo. La lista que se mira no aparece por ningun lado.
    expect(describirCanal({ ...hiloB, channelId: CANAL_B.id })).not.toContain("311");
  });

  it("en correo, el remitente de cada hilo es su buzon y no se puede cambiar", () => {
    const buzonA = { id: "buzon-a", accountRef: "viejo@mvl.co" };
    const buzonB = { id: "buzon-b", accountRef: "nuevo@mvl.co" };
    const correoA = { channelId: buzonA.id, channelLabel: buzonA.accountRef };
    const correoB = { channelId: buzonB.id, channelLabel: buzonB.accountRef };

    expect(remitenteDelHilo(correoA, [buzonA, buzonB])?.email).toBe("viejo@mvl.co");
    expect(remitenteDelHilo(correoB, [buzonA, buzonB])?.email).toBe("nuevo@mvl.co");

    const { container } = render(
      <CamposCorreo
        para={CLIENTE}
        asunto={null}
        remitente={remitenteDelHilo(correoB, [buzonA, buzonB])}
        onCerrar={() => {}}
      />,
    );
    expect(screen.getByTestId("remitente").textContent).toBe("nuevo@mvl.co");
    expect(container.querySelector("select")).toBeNull();
    expect(container.querySelector<HTMLInputElement>("input[name='fromChannelId']")?.value).toBe("buzon-b");
  });
});
