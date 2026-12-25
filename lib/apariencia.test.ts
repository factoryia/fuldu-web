import { describe, expect, it } from "vitest";

import { ACENTOS, acentoLegible, contraste, contrastForeground } from "./apariencia";

describe("acentoLegible", () => {
  it("todo acento que se ofrece queda legible con su texto", () => {
    for (const { hex } of [...ACENTOS, { hex: "#3988e5" }, { hex: "#ffe066" }, { hex: "#ffffff" }, { hex: "#000000" }]) {
      expect(contraste(acentoLegible(hex), contrastForeground(hex)), hex).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("no toca el que ya se lee", () => {
    expect(acentoLegible("#2563eb")).toBe("#2563eb");
  });
});
