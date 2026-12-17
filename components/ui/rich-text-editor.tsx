"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
  Redo2,
  Strikethrough,
  Underline,
  Undo2,
  type LucideIcon,
} from "lucide-react";

import { descripcionAHtml, enlaceEscrito, escaparHtml, limpiarDescripcion } from "@/lib/descripcion-producto";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

const TOOL = "inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground";
const TOOL_ACTIVA = "bg-accent text-foreground";

/** Los comandos del navegador cuyo estado (aplicado o no) se pinta en el boton. */
const CON_ESTADO = [
  "bold",
  "italic",
  "underline",
  "strikeThrough",
  "insertUnorderedList",
  "insertOrderedList",
  "justifyLeft",
  "justifyCenter",
  "justifyRight",
] as const;

type Accion = "undo" | "redo" | (typeof CON_ESTADO)[number] | "cita" | "enlace";
type Estado = Partial<Record<Accion, boolean>>;

const GRUPOS: { etiqueta: string; Icono: LucideIcon; accion: Accion }[][] = [
  [
    { etiqueta: "Deshacer", Icono: Undo2, accion: "undo" },
    { etiqueta: "Rehacer", Icono: Redo2, accion: "redo" },
  ],
  [
    { etiqueta: "Negrita", Icono: Bold, accion: "bold" },
    { etiqueta: "Cursiva", Icono: Italic, accion: "italic" },
    { etiqueta: "Subrayado", Icono: Underline, accion: "underline" },
    { etiqueta: "Tachado", Icono: Strikethrough, accion: "strikeThrough" },
  ],
  [
    { etiqueta: "Lista", Icono: List, accion: "insertUnorderedList" },
    { etiqueta: "Lista numerada", Icono: ListOrdered, accion: "insertOrderedList" },
    { etiqueta: "Cita", Icono: Quote, accion: "cita" },
    { etiqueta: "Enlace", Icono: Link2, accion: "enlace" },
  ],
  [
    { etiqueta: "Alinear izquierda", Icono: AlignLeft, accion: "justifyLeft" },
    { etiqueta: "Centrar", Icono: AlignCenter, accion: "justifyCenter" },
    { etiqueta: "Alinear derecha", Icono: AlignRight, accion: "justifyRight" },
  ],
];

/** El elemento `etiqueta` que contiene el nodo, si esta dentro del editor. */
function dentroDe(nodo: Node | null | undefined, etiqueta: string, caja: HTMLElement): HTMLElement | null {
  const elemento = nodo instanceof Element ? nodo : nodo?.parentElement;
  const encontrado = elemento?.closest<HTMLElement>(etiqueta) ?? null;
  return encontrado && caja.contains(encontrado) ? encontrado : null;
}

function estadoDe(caja: HTMLElement): Estado {
  const estado: Estado = {};
  for (const comando of CON_ESTADO) estado[comando] = document.queryCommandState(comando);
  const nodo = document.getSelection()?.anchorNode;
  estado.cita = dentroDe(nodo, "blockquote", caja) !== null;
  estado.enlace = dentroDe(nodo, "a", caja) !== null;
  return estado;
}

/**
 * El editor de la descripcion de un producto.
 *
 * Un contentEditable con los comandos de edicion del navegador
 * (document.execCommand): son los que respetan la seleccion y el cursor y los
 * unicos que entran en el deshacer/rehacer nativo, sin una libreria de editor
 * de por medio. Lo que se escribe viaja en un campo oculto, ya limpio
 * (lib/descripcion-producto): solo el formato de la barra.
 *
 * Sin imagenes a proposito: la barra no las ofrece, lo pegado entra como
 * texto y no se puede soltar nada de afuera.
 */
export function RichTextEditor({
  name = "description",
  defaultValue = "",
  label = "Descripcion",
  placeholder = "Describe tu producto...",
  className,
  id,
  "aria-invalid": ariaInvalid,
  "aria-describedby": ariaDescribedBy,
}: {
  name?: string;
  defaultValue?: string;
  /** Nombre del campo para lectores de pantalla. */
  label?: string;
  /** Lo que se ve con el editor vacio. */
  placeholder?: string;
  className?: string;
  /** Los pone {@link Field}. */
  id?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
}) {
  const editor = useRef<HTMLDivElement>(null);
  // La ultima seleccion dentro del editor: el foco se va al usar la barra con
  // el teclado o al pedir la direccion del enlace, y el comando va sobre ella.
  const seleccion = useRef<Range | null>(null);
  const arrastreInterno = useRef(false);
  const [inicial] = useState(() => descripcionAHtml(defaultValue));
  // El mismo objeto siempre: React 19 vuelve a escribir innerHTML cuando el
  // objeto cambia, aunque el texto sea igual, y borraria lo escrito en cada tecla.
  const [contenido] = useState(() => ({ __html: inicial || "<p><br></p>" }));
  const [valor, setValor] = useState(inicial);
  const [estado, setEstado] = useState<Estado>({});

  useEffect(() => {
    // Enter abre un <p> y no un <div>, y la negrita es <b>, no un <span style>.
    document.execCommand("defaultParagraphSeparator", false, "p");
    document.execCommand("styleWithCSS", false, "false");

    const alMoverse = () => {
      const caja = editor.current;
      const sel = document.getSelection();
      if (!caja || !sel || sel.rangeCount === 0) return;
      const rango = sel.getRangeAt(0);
      if (!caja.contains(rango.commonAncestorContainer)) return;
      seleccion.current = rango.cloneRange();
      setEstado(estadoDe(caja));
    };
    document.addEventListener("selectionchange", alMoverse);
    return () => document.removeEventListener("selectionchange", alMoverse);
  }, []);

  const sincronizar = () => {
    const caja = editor.current;
    if (!caja) return;
    setValor(limpiarDescripcion(caja.innerHTML));
    setEstado(estadoDe(caja));
  };

  const ejecutar = (comando: string, argumento?: string) => {
    const caja = editor.current;
    if (!caja) return;
    const sel = document.getSelection();
    const actual = sel && sel.rangeCount > 0 ? sel.getRangeAt(0) : null;
    let rango = actual && caja.contains(actual.commonAncestorContainer) ? actual.cloneRange() : seleccion.current;
    if (!rango) {
      rango = document.createRange();
      rango.selectNodeContents(caja);
      rango.collapse(false);
    }
    // El foco primero y la seleccion despues: hay navegadores que al enfocar
    // mueven el cursor al principio.
    caja.focus();
    if (sel) {
      sel.removeAllRanges();
      sel.addRange(rango);
    }
    document.execCommand(comando, false, argumento);
    sincronizar();
  };

  const enlazar = () => {
    const caja = editor.current;
    if (!caja) return;
    const rango = seleccion.current;
    const enlace = dentroDe(rango?.startContainer, "a", caja);
    if (enlace) {
      // Quitar: el enlace entero, aunque el cursor este en la mitad.
      const todo = document.createRange();
      todo.selectNodeContents(enlace);
      seleccion.current = todo;
      document.getSelection()?.removeAllRanges();
      ejecutar("unlink");
      return;
    }
    const escrito = window.prompt("Direccion del enlace (pagina o correo)", "https://");
    if (escrito === null) return;
    const href = enlaceEscrito(escrito);
    if (!href) {
      toast.error("Ese enlace no sirve. Escribe una pagina (tutienda.com) o un correo.");
      return;
    }
    if (!rango || rango.collapsed) {
      ejecutar("insertHTML", `<a href="${escaparHtml(href)}">${escaparHtml(escrito.trim())}</a>`);
    } else {
      ejecutar("createLink", href);
    }
  };

  const usar = (accion: Accion) => {
    if (accion === "enlace") return enlazar();
    // Sobre una cita, el boton la quita: el parrafo vuelve a ser parrafo.
    if (accion === "cita") return ejecutar("formatBlock", estado.cita ? "p" : "blockquote");
    ejecutar(accion);
  };

  return (
    <div className={cn("overflow-hidden rounded-[10px] border border-input bg-background", className)}>
      <div
        role="toolbar"
        aria-label={`Formato de ${label.toLowerCase()}`}
        className="flex flex-wrap items-center gap-0.5 border-b border-border px-2 py-1.5"
      >
        {GRUPOS.map((grupo, i) => (
          <div key={grupo[0].accion} className="contents">
            {i > 0 && <span className="mx-1 h-4 w-px bg-border" />}
            {grupo.map(({ etiqueta, Icono, accion }) => {
              const conEstado = accion !== "undo" && accion !== "redo";
              const activa = conEstado && estado[accion] === true;
              return (
                <button
                  key={accion}
                  type="button"
                  className={cn(TOOL, activa && TOOL_ACTIVA)}
                  aria-label={etiqueta}
                  title={etiqueta}
                  aria-pressed={conEstado ? activa : undefined}
                  // Sin esto el clic le quita el foco al texto y se pierde la seleccion.
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => usar(accion)}
                >
                  <Icono className="size-3.5" />
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <div className="relative">
        {!valor && (
          <span aria-hidden className="pointer-events-none absolute left-3 top-3 text-sm text-subtle">
            {placeholder}
          </span>
        )}
        <div
          ref={editor}
          id={id}
          role="textbox"
          aria-multiline="true"
          aria-label={label}
          aria-invalid={ariaInvalid}
          aria-describedby={ariaDescribedBy}
          contentEditable
          spellCheck
          onInput={sincronizar}
          onPaste={(e) => {
            // Como texto: lo copiado de Word o de una pagina trae estilos, y a veces imagenes.
            e.preventDefault();
            const texto = e.clipboardData.getData("text/plain");
            if (texto) ejecutar("insertText", texto);
          }}
          onDragStart={() => {
            arrastreInterno.current = true;
          }}
          onDragEnd={() => {
            arrastreInterno.current = false;
          }}
          onDrop={(e) => {
            // Mover texto dentro del editor si; soltar fotos o cosas de afuera, no.
            if (!arrastreInterno.current) e.preventDefault();
            arrastreInterno.current = false;
          }}
          dangerouslySetInnerHTML={contenido}
          className="descripcion-producto min-h-[180px] w-full px-3 py-3 text-sm outline-none"
        />
      </div>
      <input type="hidden" name={name} value={valor} />
    </div>
  );
}
