import { startTransition } from "react";
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { EnvioOptimista, useEnvioOptimista } from "./envio-optimista";
import { MessageThread } from "./message-thread";
import type { Message } from "@/types";

/**
 * Lo que se acaba de escribir tiene que verse en el hilo YA.
 *
 * Entre pulsar enviar y que la pantalla se entere pasan varios segundos: el
 * proveedor, la base y volver a pintar la bandeja entera. Mientras tanto el
 * mensaje no aparecia por ningun lado y la caja se quedaba bloqueada, asi que
 * la unica forma de saber si habia salido era esperar; lo normal era volver a
 * pulsar y mandarlo dos veces.
 */
const guardado: Message = {
  id: "1",
  direction: "INBOUND",
  authorType: "CONTACT",
  authorId: null,
  content: "Hola, tienen domicilio?",
  subject: null,
  transcript: null,
  attachment: null,
  internal: false,
  createdAt: "2026-09-16T18:00:00Z",
};

afterEach(cleanup);

/** Se resuelve cuando la prueba quiere: mientras tanto, el envio sigue vivo. */
let terminarElEnvio: () => void = () => {};

function Hilo() {
  const envio = useEnvioOptimista();
  return (
    <>
      <button
        onClick={() =>
          /*
            Lo optimista solo vive mientras dura el envio, que es lo que hace
            el formulario: una transicion con una accion asincrona dentro. Con
            una funcion sincrona la transicion acaba en el acto y React
            descarta el mensaje antes de pintarlo, que es justo lo que NO pasa
            en la aplicacion, donde el envio tarda segundos.
          */
          startTransition(async () => {
            envio?.encolar({ texto: "Si, hasta las 8", nota: false });
            await new Promise<void>((listo) => {
              terminarElEnvio = listo;
            });
          })
        }
      >
        enviar
      </button>
      <MessageThread messages={envio?.mensajes ?? []} />
    </>
  );
}

describe("el mensaje que va en camino", () => {
  it("se pinta en el hilo sin esperar al servidor", async () => {
    render(
      <EnvioOptimista mensajes={[guardado]}>
        <Hilo />
      </EnvioOptimista>,
    );

    expect(screen.queryByText("Si, hasta las 8")).toBeNull();

    await act(async () => {
      screen.getByRole("button", { name: "enviar" }).click();
    });

    expect(screen.getByText("Si, hasta las 8")).toBeTruthy();
    // Y se ve que todavia no salio: sin hora, porque no la tiene.
    expect(screen.getByText(/Enviando/)).toBeTruthy();

    // Al terminar el envio desaparece: lo que se ve a partir de ahi es lo que
    // diga el servidor, nunca una copia nuestra.
    await act(async () => {
      terminarElEnvio();
    });
    expect(screen.queryByText("Si, hasta las 8")).toBeNull();
  });

  it("el que ya esta guardado lleva su hora y no dice nada de enviando", () => {
    render(<MessageThread messages={[guardado]} />);

    expect(screen.queryByText(/Enviando/)).toBeNull();
    expect(screen.getByText("1:00 pm")).toBeTruthy();
  });
});
