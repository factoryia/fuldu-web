import { describe, expect, it } from "vitest";

import { conLaPalabraDeLaPublicacion } from "@/lib/format";

/**
 * El ejemplo que se ensena en una publicacion tiene que llevar SU palabra.
 *
 * El backend arma el texto con la palabra por defecto del negocio -INFO-, y
 * mirando una publicacion de campana eso engana: el enlace que le llega a
 * quien comente ahi lleva la de esa campana.
 */
describe("la palabra clave dentro del ejemplo", () => {
  it("cambia la del enlace", () => {
    expect(
      conLaPalabraDeLaPublicacion("Escribenos: https://wa.me/573001112233?text=INFO", "PRODUCTO"),
    ).toBe("Escribenos: https://wa.me/573001112233?text=PRODUCTO");
  });

  it("no toca el resto del texto, aunque diga lo mismo", () => {
    // "INFO" suelto en la frase es una palabra del mensaje, no el parametro.
    expect(
      conLaPalabraDeLaPublicacion("Te paso la INFO aqui: wa.me/57300?text=INFO", "PATRIMONIO"),
    ).toBe("Te paso la INFO aqui: wa.me/57300?text=PATRIMONIO");
  });

  it("lo que no cabe en una URL viaja escapado", () => {
    expect(conLaPalabraDeLaPublicacion("wa.me/57300?text=INFO", "MI CAMPANA")).toBe(
      "wa.me/57300?text=MI%20CAMPANA",
    );
  });

  it("un texto sin enlace se queda igual", () => {
    expect(conLaPalabraDeLaPublicacion("Hola, gracias por comentar", "X")).toBe(
      "Hola, gracias por comentar",
    );
  });
});
