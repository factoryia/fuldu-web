import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { MediaUploader, problemaDeLaFoto } from "./media-uploader";

afterEach(cleanup);

describe("PRD-FOTO la foto del producto se puede cargar (ClickUp: 'no permite cargar la fotografia')", () => {
  it("'Buscar archivo' y el recuadro abren el selector de archivos", () => {
    const { container } = render(<MediaUploader />);
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    const abrir = vi.spyOn(input, "click");

    fireEvent.click(screen.getByText("Buscar archivo"));
    expect(abrir).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(screen.getByRole("button", { name: /elegir foto/i }), { key: "Enter" });
    expect(abrir).toHaveBeenCalledTimes(2);
  });

  it("una foto valida se ve en la previa y se puede quitar", () => {
    globalThis.URL.createObjectURL = vi.fn(() => "blob:previa");
    globalThis.URL.revokeObjectURL = vi.fn();
    const { container } = render(<MediaUploader />);
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;

    fireEvent.change(input, { target: { files: [new File(["x"], "foto.jpg", { type: "image/jpeg" })] } });
    expect(container.querySelector("img")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /quitar/i }));
    expect(container.querySelector("img")).toBeNull();
  });

  it("HEIC, PDF o mas de 10 MB se rechazan al elegirlos, con el motivo", () => {
    expect(problemaDeLaFoto(new File(["x"], "IMG_0001.HEIC", { type: "image/heic" }))).toMatch(/HEIC/);
    expect(problemaDeLaFoto(new File(["x"], "IMG_0001.heic", { type: "" }))).toMatch(/HEIC/);
    expect(problemaDeLaFoto(new File(["x"], "menu.pdf", { type: "application/pdf" }))).toMatch(/JPG, PNG o WEBP/);
    expect(problemaDeLaFoto(new File([new Uint8Array(11 * 1024 * 1024)], "a.png", { type: "image/png" })))
      .toMatch(/11.0 MB/);
    expect(problemaDeLaFoto(new File(["x"], "a.webp", { type: "image/webp" }))).toBeNull();

    const { container } = render(<MediaUploader />);
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [new File(["x"], "menu.pdf", { type: "application/pdf" })] } });
    expect(screen.getByRole("alert").textContent).toMatch(/JPG, PNG o WEBP/);
  });
});
