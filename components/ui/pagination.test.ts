import { describe, expect, it } from "vitest";

import { paginasVisibles } from "./pagination";

describe("paginasVisibles", () => {
  it("muestra todas si hay pocas", () => {
    expect(paginasVisibles(1, 5)).toEqual([1, 2, 3, 4, 5]);
  });

  it("al inicio: primeras + ultima con elipsis", () => {
    expect(paginasVisibles(1, 45)).toEqual([1, 2, 3, 4, 5, "ellipsis", 45]);
  });

  it("en el medio: primera, vecinas y ultima", () => {
    expect(paginasVisibles(9, 89)).toEqual([1, "ellipsis", 8, 9, 10, "ellipsis", 89]);
  });

  it("al final: primera + ultimas con elipsis", () => {
    expect(paginasVisibles(45, 45)).toEqual([1, "ellipsis", 41, 42, 43, 44, 45]);
  });
});
