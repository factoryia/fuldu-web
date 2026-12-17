import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

// La accion de servidor no existe en jsdom: se sustituye por un doble.
const renovar = vi.fn();
vi.mock("@/lib/actions/asistente", () => ({
  renovarImagenDelAsistente: (...args: unknown[]) => renovar(...args),
}));

const { AsistenteImagenes } = await import("./asistente-imagenes");

afterEach(() => {
  cleanup();
  renovar.mockReset();
});

const GRAFICA = {
  clave: "b1/asistente/graficas/1.png",
  url: "https://s3/b1/asistente/graficas/1.png?firma=vieja",
  nombre: "grafica.png",
  pie: "Grafica de la simulacion (45 anos, $370.000 al mes, plazo de 12 anos).",
};
const TABLA = {
  clave: "b1/asistente/graficas/2.png",
  url: "https://s3/b1/asistente/graficas/2.png?firma=vieja",
  nombre: "tabla.png",
  pie: "Tabla ano por ano de la simulacion.",
};

describe("las imagenes del asistente", () => {
  it("pinta cada imagen con su pie, en orden", () => {
    render(<AsistenteImagenes businessId="b1" imagenes={[GRAFICA, TABLA]} />);

    const imgs = screen.getAllByRole("img");
    expect(imgs).toHaveLength(2);
    expect(imgs[0]!.getAttribute("src")).toBe(GRAFICA.url);
    expect(imgs[1]!.getAttribute("src")).toBe(TABLA.url);
    expect(screen.getByText(GRAFICA.pie)).toBeTruthy();
    expect(screen.getByText(TABLA.pie)).toBeTruthy();
  });

  it("una respuesta sin imagenes (o de antes de que existieran) no pinta nada", () => {
    const { container: sinCampo } = render(<AsistenteImagenes businessId="b1" imagenes={undefined} />);
    expect(sinCampo.innerHTML).toBe("");
    cleanup();
    const { container: vacia } = render(<AsistenteImagenes businessId="b1" imagenes={[]} />);
    expect(vacia.innerHTML).toBe("");
  });

  it("si la URL caduco, pide una nueva por su clave y la usa", async () => {
    renovar.mockResolvedValue({ url: "https://s3/b1/asistente/graficas/1.png?firma=nueva" });
    render(<AsistenteImagenes businessId="b1" imagenes={[GRAFICA]} />);

    fireEvent.error(screen.getByRole("img"));

    await waitFor(() =>
      expect(screen.getByRole("img").getAttribute("src")).toBe(
        "https://s3/b1/asistente/graficas/1.png?firma=nueva",
      ),
    );
    expect(renovar).toHaveBeenCalledWith("b1", GRAFICA.clave);
  });

  it("si el servidor no la firma, dice que ya no esta en vez de dejar un hueco", async () => {
    renovar.mockResolvedValue({});
    render(<AsistenteImagenes businessId="b1" imagenes={[GRAFICA]} />);

    fireEvent.error(screen.getByRole("img"));

    await waitFor(() => expect(screen.getByText(/ya no esta disponible/)).toBeTruthy());
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("si la URL nueva tambien falla, no entra en bucle", async () => {
    renovar.mockResolvedValue({ url: "https://s3/otra" });
    render(<AsistenteImagenes businessId="b1" imagenes={[GRAFICA]} />);

    fireEvent.error(screen.getByRole("img"));
    await waitFor(() => expect(screen.getByRole("img").getAttribute("src")).toBe("https://s3/otra"));
    fireEvent.error(screen.getByRole("img"));

    await waitFor(() => expect(screen.getByText(/ya no esta disponible/)).toBeTruthy());
    expect(renovar).toHaveBeenCalledTimes(1);
  });
});
