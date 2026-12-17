import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * El editor de la descripcion de un producto: que cada boton de la barra haga
 * lo que dice y que lo que viaja en el campo oculto sea solo el formato
 * permitido.
 *
 * jsdom no implementa document.execCommand ni queryCommandState: aqui se
 * prueba que el editor le pide al navegador el comando correcto, sobre la
 * seleccion correcta. Lo que el navegador hace con el comando se probo a mano
 * en Chrome (/dev/productos-demo).
 */
const error = vi.fn();
vi.mock("@/lib/toast", () => ({ toast: { error: (...a: unknown[]) => error(...a) } }));

const { RichTextEditor } = await import("./rich-text-editor");

const ejecutar = vi.fn<(comando: string, ui?: boolean, valor?: string) => boolean>(() => true);
const consultar = vi.fn<(comando: string) => boolean>(() => false);

beforeEach(() => {
  Object.defineProperty(document, "execCommand", { value: ejecutar, configurable: true, writable: true });
  Object.defineProperty(document, "queryCommandState", { value: consultar, configurable: true, writable: true });
});

afterEach(() => {
  cleanup();
  ejecutar.mockClear();
  consultar.mockReset();
  consultar.mockReturnValue(false);
  error.mockReset();
  vi.restoreAllMocks();
});

function pintar(defaultValue = "") {
  const r = render(<RichTextEditor name="description" defaultValue={defaultValue} />);
  ejecutar.mockClear();
  return {
    editor: screen.getByRole("textbox", { name: "Descripcion" }),
    oculto: r.container.querySelector<HTMLInputElement>('input[type="hidden"][name="description"]')!,
  };
}

/** Selecciona `desde`..`hasta` del primer texto dentro de `elemento`, como lo haria el raton. */
function seleccionar(elemento: Element, desde: number, hasta = desde) {
  const walker = document.createTreeWalker(elemento, NodeFilter.SHOW_TEXT);
  const texto = walker.nextNode()!;
  const rango = document.createRange();
  rango.setStart(texto, desde);
  rango.setEnd(texto, hasta);
  const sel = document.getSelection()!;
  sel.removeAllRanges();
  sel.addRange(rango);
  act(() => {
    document.dispatchEvent(new Event("selectionchange"));
  });
}

const BARRA = [
  "Deshacer",
  "Rehacer",
  "Negrita",
  "Cursiva",
  "Subrayado",
  "Tachado",
  "Lista",
  "Lista numerada",
  "Cita",
  "Enlace",
  "Alinear izquierda",
  "Centrar",
  "Alinear derecha",
];

describe("RichTextEditor: la barra", () => {
  it("no tiene boton de imagen; los demas siguen, en el mismo orden", () => {
    pintar();

    expect(screen.queryByRole("button", { name: /imagen/i })).toBeNull();
    expect(screen.getAllByRole("button").map((b) => b.getAttribute("aria-label"))).toEqual(BARRA);
  });

  it.each([
    ["Deshacer", "undo"],
    ["Rehacer", "redo"],
    ["Negrita", "bold"],
    ["Cursiva", "italic"],
    ["Subrayado", "underline"],
    ["Tachado", "strikeThrough"],
    ["Lista", "insertUnorderedList"],
    ["Lista numerada", "insertOrderedList"],
    ["Alinear izquierda", "justifyLeft"],
    ["Centrar", "justifyCenter"],
    ["Alinear derecha", "justifyRight"],
  ])("%s ejecuta %s sobre lo seleccionado", (boton, comando) => {
    const { editor } = pintar("<p>Crema hidratante</p>");
    seleccionar(editor, 0, 5);

    fireEvent.click(screen.getByRole("button", { name: boton }));

    expect(ejecutar).toHaveBeenCalledWith(comando, false, undefined);
    const rango = document.getSelection()!.getRangeAt(0);
    expect(rango.toString()).toBe("Crema");
  });

  it("si el foco se fue de la caja, el comando va sobre la ultima seleccion que hubo en ella", () => {
    const { editor } = pintar("<p>Crema hidratante</p>");
    seleccionar(editor, 6, 16);
    // El foco en otro lado (Tab hasta la barra, por ejemplo): la seleccion ya no esta en el editor.
    document.getSelection()!.removeAllRanges();

    fireEvent.click(screen.getByRole("button", { name: "Negrita" }));

    expect(ejecutar).toHaveBeenCalledWith("bold", false, undefined);
    expect(document.getSelection()!.toString()).toBe("hidratante");
  });

  it("el clic no le quita el foco al texto", () => {
    pintar();
    const negrita = screen.getByRole("button", { name: "Negrita" });

    expect(fireEvent.mouseDown(negrita)).toBe(false);
  });

  it("cada boton dice si su formato esta aplicado donde esta el cursor", () => {
    const { editor } = pintar("<p>Crema</p>");
    consultar.mockImplementation((c) => c === "bold" || c === "justifyCenter");

    seleccionar(editor, 1);

    expect(screen.getByRole("button", { name: "Negrita" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("button", { name: "Centrar" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("button", { name: "Cursiva" }).getAttribute("aria-pressed")).toBe("false");
    expect(screen.getByRole("button", { name: "Deshacer" }).hasAttribute("aria-pressed")).toBe(false);
  });

  it("Cita pone el parrafo en cita, y sobre una cita la quita", () => {
    const { editor } = pintar("<p>Normal</p><blockquote>Citado</blockquote>");

    seleccionar(editor.querySelector("p")!, 2);
    fireEvent.click(screen.getByRole("button", { name: "Cita" }));
    expect(ejecutar).toHaveBeenLastCalledWith("formatBlock", false, "blockquote");

    seleccionar(editor.querySelector("blockquote")!, 2);
    expect(screen.getByRole("button", { name: "Cita" }).getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "Cita" }));
    expect(ejecutar).toHaveBeenLastCalledWith("formatBlock", false, "p");
  });
});

describe("RichTextEditor: enlaces", () => {
  it("con texto seleccionado, lo convierte en enlace a la direccion escrita", () => {
    const { editor } = pintar("<p>Ver la tienda</p>");
    seleccionar(editor, 4, 13);
    vi.spyOn(window, "prompt").mockReturnValue("tienda.com");

    fireEvent.click(screen.getByRole("button", { name: "Enlace" }));

    expect(ejecutar).toHaveBeenCalledWith("createLink", false, "https://tienda.com/");
  });

  it("sin seleccion, escribe el enlace donde esta el cursor", () => {
    const { editor } = pintar("<p>Ver</p>");
    seleccionar(editor, 3);
    vi.spyOn(window, "prompt").mockReturnValue('hola@tienda.com"><img src=x>');

    fireEvent.click(screen.getByRole("button", { name: "Enlace" }));
    expect(ejecutar).not.toHaveBeenCalled();
    expect(error).toHaveBeenCalled();

    vi.spyOn(window, "prompt").mockReturnValue("hola@tienda.com");
    fireEvent.click(screen.getByRole("button", { name: "Enlace" }));
    expect(ejecutar).toHaveBeenCalledWith(
      "insertHTML",
      false,
      '<a href="mailto:hola@tienda.com">hola@tienda.com</a>',
    );
  });

  it("una direccion que no es pagina ni correo no se enlaza y se avisa", () => {
    const { editor } = pintar("<p>Ver la tienda</p>");
    seleccionar(editor, 0, 3);
    vi.spyOn(window, "prompt").mockReturnValue("javascript:alert(1)");

    fireEvent.click(screen.getByRole("button", { name: "Enlace" }));

    expect(ejecutar).not.toHaveBeenCalled();
    expect(error).toHaveBeenCalledWith(expect.stringMatching(/enlace no sirve/i));
  });

  it("cancelar el aviso no hace nada", () => {
    const { editor } = pintar("<p>Ver</p>");
    seleccionar(editor, 0, 3);
    vi.spyOn(window, "prompt").mockReturnValue(null);

    fireEvent.click(screen.getByRole("button", { name: "Enlace" }));

    expect(ejecutar).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
  });

  it("sobre un enlace, el boton lo quita entero sin preguntar", () => {
    const { editor } = pintar('<p>Ver <a href="https://tienda.com">la tienda</a></p>');
    const preguntar = vi.spyOn(window, "prompt");
    seleccionar(editor.querySelector("a")!, 3);
    expect(screen.getByRole("button", { name: "Enlace" }).getAttribute("aria-pressed")).toBe("true");

    fireEvent.click(screen.getByRole("button", { name: "Enlace" }));

    expect(preguntar).not.toHaveBeenCalled();
    expect(ejecutar).toHaveBeenCalledWith("unlink", false, undefined);
    expect(document.getSelection()!.toString()).toBe("la tienda");
  });
});

describe("RichTextEditor: lo que entra y lo que viaja", () => {
  it("al escribir, el campo oculto lleva el HTML limpio", () => {
    const { editor, oculto } = pintar();
    editor.innerHTML = '<p><b>Hola</b> <i>mundo</i></p><ul><li>uno</li></ul><img src="x" onerror="alert(1)">';

    fireEvent.input(editor);

    expect(oculto.value).toBe("<p><strong>Hola</strong> <em>mundo</em></p><ul><li>uno</li></ul>");
  });

  it("lo escrito sigue ahi despues de que el editor se vuelve a pintar", () => {
    const { editor, oculto } = pintar("<p>Antes</p>");
    editor.innerHTML = "<p>Antes y <b>despues</b></p>";

    // El input cambia el estado (campo oculto, botones) y React vuelve a pintar.
    fireEvent.input(editor);
    seleccionar(editor, 2);

    expect(editor.innerHTML).toBe("<p>Antes y <b>despues</b></p>");
    expect(oculto.value).toBe("<p>Antes y <strong>despues</strong></p>");
  });

  it("vacio, el campo oculto va vacio y se ve la ayuda", () => {
    const { oculto } = pintar();

    expect(oculto.value).toBe("");
    expect(screen.getByText("Describe tu producto...")).toBeTruthy();
  });

  it("la descripcion de antes del editor carga en renglones, y la guardada sin lo que no se permite", () => {
    const antes = pintar("Hasta 25 personas\nPiscina y BBQ");
    expect(antes.editor.innerHTML).toBe("<p>Hasta 25 personas</p><p>Piscina y BBQ</p>");
    expect(antes.oculto.value).toBe("<p>Hasta 25 personas</p><p>Piscina y BBQ</p>");
    cleanup();

    const guardada = pintar('<p style="text-align: center"><strong>Hola</strong></p><img src=x onerror="alert(1)">');
    expect(guardada.editor.innerHTML).toBe('<p style="text-align: center"><strong>Hola</strong></p>');
    expect(guardada.editor.querySelector("img")).toBeNull();
  });

  it("lo pegado entra como texto: nunca el HTML del portapapeles", () => {
    const { editor } = pintar("<p>a</p>");
    seleccionar(editor, 1);
    const datos = { getData: (tipo: string) => (tipo === "text/plain" ? "Crema 250 ml" : '<img src="x"><b>Crema</b>') };

    const siguio = fireEvent.paste(editor, { clipboardData: datos });

    expect(siguio).toBe(false);
    expect(ejecutar).toHaveBeenCalledWith("insertText", false, "Crema 250 ml");
    expect(ejecutar).not.toHaveBeenCalledWith("insertHTML", expect.anything(), expect.anything());
  });

  it("no se puede soltar nada de afuera (fotos); mover texto dentro si", () => {
    const { editor } = pintar("<p>a</p>");

    expect(fireEvent.drop(editor)).toBe(false);

    fireEvent.dragStart(editor);
    expect(fireEvent.drop(editor)).toBe(true);
  });
});
