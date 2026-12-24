import { describe, expect, it } from "vitest";

import { esSoloPlataforma, PRODUCT_MODULES, seControlaAparte } from "@/lib/modulos";
import type { ProductModule } from "@/types";

/**
 * El catalogo de modulos y lo que la ficha del superadmin sabe guardar tienen
 * que ser la misma lista.
 *
 * El caso: Campanas existia -con su pantalla, su API y su guardia- pero la
 * ficha llevaba una lista escrita a mano de cuatro modulos y rechazaba el
 * cambio antes de mandarlo. Desde fuera parecia que el boton no hacia nada.
 */
describe("el catalogo de modulos", () => {
  it("nombra todos los modulos del producto", () => {
    // Escritos a mano a proposito: si alguien anade uno al tipo y se olvida del
    // catalogo, esta prueba es la que lo dice.
    const todos: ProductModule[] = [
      "ANALYTICS",
      "PQRS",
      "VACANCIES",
      "AGENDA",
      "CATALOG",
      "RESERVATIONS",
      "EVENTS",
      "CAMPAIGNS",
      "BRANCHES",
      "SITES",
      "SUPPLY",
      "PROFESIOGRAMAS",
      "AI_CUSTOMER_TYPES",
      "DISPATCH",
      "KITS",
      "PERSONAL_ASSISTANTS",
      "FLEET",
    ];

    expect(PRODUCT_MODULES.map((m) => m.id).sort()).toEqual([...todos].sort());
  });

  it("incluye Campanas, que solo enciende la plataforma", () => {
    const campanas = PRODUCT_MODULES.find((m) => m.id === "CAMPAIGNS");

    expect(campanas).toBeDefined();
    expect(campanas?.soloPlataforma).toBe(true);
  });

  it("la clasificacion inteligente: solo plataforma y con interruptor propio, fuera de la lista", () => {
    expect(esSoloPlataforma("AI_CUSTOMER_TYPES")).toBe(true);
    expect(seControlaAparte("AI_CUSTOMER_TYPES")).toBe(true);
    expect(seControlaAparte("CAMPAIGNS")).toBe(false);
    expect(seControlaAparte("CATALOG")).toBe(false);
  });

  it("la asignacion por destino: solo plataforma y con interruptor propio", () => {
    expect(esSoloPlataforma("DISPATCH")).toBe(true);
    expect(seControlaAparte("DISPATCH")).toBe(true);
    expect(esSoloPlataforma("PERSONAL_ASSISTANTS")).toBe(true);
    expect(seControlaAparte("PERSONAL_ASSISTANTS")).toBe(true);
  });
});
