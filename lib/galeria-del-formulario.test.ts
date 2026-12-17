import { describe, expect, it, vi } from "vitest";

const subir = vi.fn();
vi.mock("@/lib/api", () => ({ uploadFile: (f: File) => subir(f) }));

const { fotosDelFormulario } = await import("./galeria-del-formulario");

function formulario(orden: string[], nuevas: File[]) {
  const fd = new FormData();
  fd.set("fotosOrden", JSON.stringify(orden));
  nuevas.forEach((f) => fd.append("fotosNuevas", f));
  return fd;
}

describe("fotosDelFormulario (decoraciones y eventos, 22 oct 2026)", () => {
  it("sube las nuevas y las deja en su lugar entre las que ya estaban", async () => {
    subir.mockResolvedValueOnce({ key: "b1/nueva-0.jpg" }).mockResolvedValueOnce({ key: "b1/nueva-1.jpg" });
    const a = new File(["a"], "a.jpg", { type: "image/jpeg" });
    const b = new File(["b"], "b.jpg", { type: "image/jpeg" });

    const claves = await fotosDelFormulario(formulario(["n:1", "k:b1/vieja.jpg", "n:0"], [a, b]));

    expect(claves).toEqual(["b1/nueva-0.jpg", "b1/vieja.jpg", "b1/nueva-1.jpg"]);
    expect(subir).toHaveBeenCalledTimes(2);
  });

  it("sin la galeria en el formulario no toca nada; con la galeria vacia quita todas", async () => {
    expect(await fotosDelFormulario(new FormData())).toBeNull();
    expect(await fotosDelFormulario(formulario([], []))).toEqual([]);
  });
});
