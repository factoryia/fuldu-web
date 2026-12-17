import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { remitenteDelHilo } from "@/lib/inbox-canal";

import { CamposCorreo } from "./campos-correo";

const BUZON_A = { id: "buzon-a", accountRef: "ventas@mvl.co" };
const BUZON_B = { id: "buzon-b", accountRef: "soporte@mvl.co" };

afterEach(cleanup);

describe("CamposCorreo", () => {
  it("10. el remitente de un hilo de B es B, fijo: no hay donde elegir A", () => {
    const hilo = { channelId: BUZON_B.id, channelLabel: BUZON_B.accountRef };

    const { container } = render(
      <CamposCorreo
        para="cliente@x.co"
        asunto="Re: pedido"
        remitente={remitenteDelHilo(hilo, [BUZON_A, BUZON_B])}
        onCerrar={() => {}}
      />,
    );

    expect(screen.getByTestId("remitente").textContent).toBe("soporte@mvl.co");
    expect(container.querySelector("select")).toBeNull();
    const oculto = container.querySelector<HTMLInputElement>("input[name='fromChannelId']");
    expect(oculto?.value).toBe(BUZON_B.id);
    expect(container.textContent).not.toContain("ventas@mvl.co");
  });

  it("sin remitente no se manda ningun fromChannelId: el servidor decide, no el primero de la lista", () => {
    const { container } = render(
      <CamposCorreo para="cliente@x.co" asunto={null} remitente={null} onCerrar={() => {}} />,
    );

    expect(container.querySelector("input[name='fromChannelId']")).toBeNull();
    expect(screen.queryByTestId("remitente")).toBeNull();
  });
});
