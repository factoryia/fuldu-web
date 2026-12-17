import type React from "react";
import {
  AlignHorizontalJustifyCenter,
  AlignHorizontalJustifyEnd,
  AlignHorizontalJustifyStart,
  AlignHorizontalSpaceBetween,
  AlignLeft,
  AlignVerticalJustifyCenter,
  AlignVerticalJustifyEnd,
  AlignVerticalJustifyStart,
  Box,
  CircleHelp,
  Code,
  Columns3,
  Grid3x3,
  Heading,
  Image as ImageIcon,
  Images,
  LayoutGrid,
  List,
  MessageCircle,
  MessageSquareQuote,
  Minus,
  MousePointerClick,
  PanelBottom,
  PanelTop,
  PanelsTopLeft,
  Play,
  Rows3,
  ShoppingBag,
  Store,
  UnfoldVertical,
} from "lucide-react";

import { Catalogo, Lista, Vitrina } from "@/components/tienda/plantillas";
import { NavbarBloque } from "@/components/tienda/navbar-bloque";
import { ContenedorBloque } from "@/components/tienda/contenedor-bloque";
import { MarcaBloque } from "@/components/tienda/marca-bloque";
import { BotonAbrirCarrito, esAccionCarrito } from "@/components/tienda/carrito-ui";
import { filaAlineada, Seccion } from "@/lib/editor/estilos";
import { sanitizarHtml, usarIframe } from "@/lib/editor/html";
import { HtmlIframe } from "@/components/tienda/html-iframe";
import { OPCIONES_FUENTE_NAV, OPCIONES_PESO_NAV, OPCIONES_TRACKING_NAV, TIPO_NAV_DEFECTO } from "@/lib/editor/tipografia-nav";
import { resolverEnlace, ACCION_DEFECTO } from "@/lib/editor/enlaces";
import type { Campo, Categoria, DefinicionBloque, PropsDeRender } from "@/lib/editor/tipos";
import type { StorefrontTemplate } from "@/types";

/**
 * El catalogo de bloques: que existe, que se puede configurar y como se pinta.
 *
 * <h3>Un solo sitio</h3>
 *
 * Lo usan los tres: el modo simple, el modo avanzado y la tienda publica.
 * Anadir un bloque es anadir una entrada aqui y ya aparece en los tres. La
 * alternativa -una lista en el editor y otra en el renderizador- termina el
 * dia que alguien anade un bloque en uno y no en el otro, y la pagina
 * publicada no se parece a la que el dueno vio.
 *
 * <h3>Las fotos se pintan con img y no con next/image</h3>
 *
 * A proposito. El dueno puede pegar la direccion de una foto de CUALQUIER
 * dominio, y next/image exige tenerlo declarado de antemano: el primero que
 * pegue uno que no esta en la lista no ve una foto rota, ve la tienda entera
 * caida.
 */

export const CATEGORIAS: Categoria[] = [
  { clave: "estructura", titulo: "Estructura" },
  { clave: "texto", titulo: "Texto" },
  { clave: "medios", titulo: "Fotos y video" },
  { clave: "secciones", titulo: "Secciones" },
  { clave: "espacio", titulo: "Separadores" },
  { clave: "codigo", titulo: "Codigo" },
];

const FOTO_VACIA = { imagenClave: undefined, imagenUrl: "", alt: "" };

/** El estilo compartido: todo bloque lo lleva y se escribe una sola vez. */
const CAMPO_ESTILO: Campo = {
  tipo: "grupo",
  etiqueta: "Estilo",
  simple: false,
  campos: {
    fondo: {
      tipo: "select",
      etiqueta: "Fondo",
      opciones: [
        { valor: "NINGUNO", texto: "Ninguno" },
        { valor: "SUAVE", texto: "Suave" },
        { valor: "ACENTO", texto: "Color de la marca" },
        { valor: "OSCURO", texto: "Oscuro" },
      ],
    },
    espacio: {
      tipo: "select",
      etiqueta: "Aire arriba y abajo",
      opciones: [
        { valor: "NINGUNO", texto: "Sin aire" },
        { valor: "COMPACTO", texto: "Compacto" },
        { valor: "NORMAL", texto: "Normal" },
        { valor: "AMPLIO", texto: "Amplio" },
      ],
    },
    aireLados: {
      tipo: "select",
      etiqueta: "Padding de los lados",
      opciones: [
        { valor: "NINGUNO", texto: "Sin padding" },
        { valor: "COMPACTO", texto: "Compacto" },
        { valor: "NORMAL", texto: "Normal" },
        { valor: "AMPLIO", texto: "Amplio" },
        { valor: "EXTRA", texto: "Muy amplio" },
      ],
    },
    ancho: {
      tipo: "select",
      etiqueta: "Ancho",
      opciones: [
        { valor: "ANGOSTO", texto: "Angosto" },
        { valor: "CONTENIDO", texto: "Normal" },
        { valor: "COMPLETO", texto: "Completo" },
      ],
    },
    alineacion: {
      tipo: "select",
      etiqueta: "Alineacion",
      opciones: [
        { valor: "IZQUIERDA", texto: "Izquierda" },
        { valor: "CENTRO", texto: "Centro" },
      ],
    },
  },
};

export const LIENZO_CAMPOS: Record<string, Campo> = {
  ayuda: {
    tipo: "nota",
    etiqueta: "Pagina",
    texto:
      "Esto es el fondo de toda la pagina. Para una zona (foto + logo encima), inserta un Contenedor y mete la Marca dentro.",
  },
  fondo: {
    tipo: "select",
    etiqueta: "Fondo de la pagina",
    simple: true,
    opciones: [
      { valor: "NINGUNO", texto: "Ninguno" },
      { valor: "SUAVE", texto: "Suave" },
      { valor: "OSCURO", texto: "Oscuro" },
      { valor: "FOTO", texto: "Foto" },
    ],
  },
  fotoFondo: { tipo: "foto", etiqueta: "Foto de fondo", simple: true },
};

const estiloPor = (e: Record<string, string> = {}) => ({
  fondo: "NINGUNO",
  espacio: "NORMAL",
  aireLados: "NORMAL",
  ancho: "CONTENIDO",
  alineacion: "IZQUIERDA",
  ...e,
});

const ENFOQUE_FOTO: Record<string, string> = {
  CENTRO: "object-center",
  ARRIBA: "object-top",
  ABAJO: "object-bottom",
  IZQUIERDA: "object-left",
  DERECHA: "object-right",
};

function alturaHero(altura: string, vista?: "editor" | "tienda") {
  if (altura === "PANTALLA") {
    return vista === "editor" ? "min-h-[28rem] sm:min-h-[40rem]" : "min-h-[85svh]";
  }
  if (altura === "ALTA") return "h-[26rem] sm:h-[34rem]";
  if (altura === "BAJA") return "h-44 sm:h-56";
  return "h-60 sm:h-80";
}

function Foto({ foto, className = "" }: { foto?: { imagenUrl?: string; alt?: string }; className?: string }) {
  if (!foto?.imagenUrl) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={foto.imagenUrl} alt={foto.alt ?? ""} loading="lazy" className={className} />;
}

function Hueco({ children = "Sin foto", alto = "h-40" }: { children?: React.ReactNode; alto?: string }) {
  return (
    <div
      className={`flex ${alto} items-center justify-center rounded-xl border border-dashed text-xs`}
      style={{ borderColor: "var(--linea)", color: "var(--suave)" }}
    >
      {children}
    </div>
  );
}

function Enlace({
  texto,
  accion,
  tienda,
  className = "",
  style,
}: {
  texto?: string;
  accion?: unknown;
  tienda?: PropsDeRender["tienda"];
  className?: string;
  style?: React.CSSProperties;
}) {
  if (!texto) return null;
  const destino = resolverEnlace(accion, tienda);
  if (!destino) return <span className={className}>{texto}</span>;
  return (
    <a
      href={destino.href}
      className={className}
      style={style}
      {...(destino.nuevaPestana ? { target: "_blank", rel: "noreferrer" } : {})}
    >
      {texto}
    </a>
  );
}

function Boton({
  texto,
  accion,
  tienda,
  tipo = "SOLIDO",
}: {
  texto?: string;
  accion?: unknown;
  tienda?: PropsDeRender["tienda"];
  tipo?: string;
}) {
  if (!texto) return null;
  if (esAccionCarrito(accion)) return <BotonAbrirCarrito texto={texto} tipo={tipo} />;

  const destino = resolverEnlace(accion, tienda);
  const clase =
    "inline-flex items-center justify-center rounded-lg px-5 py-2.5 text-sm font-medium transition-opacity hover:opacity-90";
  const estilo =
    tipo === "BORDE"
      ? { border: "1px solid var(--linea)", color: "var(--tinta)" }
      : { backgroundColor: "var(--acento)", color: "#ffffff" };

  if (!destino) {
    return (
      <span className={clase} style={estilo}>
        {texto}
      </span>
    );
  }

  return (
    <a
      href={destino.href}
      className={clase}
      style={estilo}
      {...(destino.nuevaPestana ? { target: "_blank", rel: "noreferrer" } : {})}
    >
      {texto}
    </a>
  );
}

/**
 * El identificador de un video de YouTube o Vimeo, y nada mas.
 *
 * No se mete en un iframe lo que el dueno escriba: una direccion cualquiera
 * dentro de un iframe en la pagina publica es una via para colar contenido de
 * terceros en el dominio del negocio.
 */
export function videoEmbebido(url?: string): string | null {
  if (!url) return null;
  const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,20})/);
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}`;
  const vi = url.match(/vimeo\.com\/(?:video\/)?(\d{6,12})/);
  if (vi) return `https://player.vimeo.com/video/${vi[1]}`;
  return null;
}

const PLANTILLAS = { CATALOGO: Catalogo, VITRINA: Vitrina, LISTA: Lista } as const;

const TAMANOS: Record<string, string> = { NORMAL: "text-sm", MEDIANO: "text-base", GRANDE: "text-lg" };

export const BLOQUES: Record<string, DefinicionBloque> = {
  Navbar: {
    tipo: "Navbar",
    nombre: "Barra superior",
    descripcion: "Logo, menu de enlaces y un boton opcional.",
    categoria: "estructura",
    icono: PanelTop,
    campos: {
      ayuda: {
        tipo: "nota",
        etiqueta: "Como funciona",
        texto:
          "Edita el nombre y el logo aqui. Con Distribucion y posicion mueves la marca, el menu y el carrito. El boton es opcional.",
      },
      nombreMarca: {
        tipo: "texto",
        etiqueta: "Nombre en la barra",
        simple: true,
        ayuda: "Ej: Zyntek.SAS. Si lo dejas vacio usa el nombre del negocio.",
      },
      logo: { tipo: "foto", etiqueta: "Logo", simple: true },
      mostrarLogo: { tipo: "siNo", etiqueta: "Mostrar logo", simple: true },
      mostrarNombre: { tipo: "siNo", etiqueta: "Mostrar nombre", simple: true },
      enlaces: {
        tipo: "lista",
        etiqueta: "Enlaces del menu",
        simple: true,
        nuevo: { texto: "Inicio", icono: "home", estilo: "NORMAL", clasesExtra: "", accion: { ...ACCION_DEFECTO, valor: "#" } },
        resumen: (i) => String(i.texto ?? "Enlace"),
        campos: {
          texto: { tipo: "texto", etiqueta: "Texto" },
          icono: { tipo: "icono", etiqueta: "Icono" },
          estilo: {
            tipo: "select",
            etiqueta: "Estilo del enlace",
            opciones: [
              { valor: "NORMAL", texto: "Normal" },
              { valor: "DESTACADO", texto: "Destacado (color marca)" },
              { valor: "SUTIL", texto: "Sutil (gris)" },
            ],
          },
          clasesExtra: {
            tipo: "texto",
            etiqueta: "Clases Tailwind (opcional)",
            ayuda: "Ej: tracking-widest italic",
          },
          accion: { tipo: "enlace", etiqueta: "A donde lleva" },
        },
      },
      tipografia: {
        tipo: "grupo",
        etiqueta: "Tipografia",
        simple: true,
        campos: {
          fuente: {
            tipo: "fuente",
            etiqueta: "Tipo de fuente",
            opciones: OPCIONES_FUENTE_NAV,
          },
          tamanoMenu: {
            tipo: "select",
            etiqueta: "Tamano del menu",
            opciones: [
              { valor: "PEQUENO", texto: "Pequeno" },
              { valor: "NORMAL", texto: "Normal" },
              { valor: "GRANDE", texto: "Grande" },
            ],
          },
          pesoMenu: {
            tipo: "select",
            etiqueta: "Peso del menu",
            opciones: OPCIONES_PESO_NAV,
          },
          trackingMenu: {
            tipo: "select",
            etiqueta: "Espaciado de letra",
            opciones: OPCIONES_TRACKING_NAV,
          },
          cursiva: { tipo: "siNo", etiqueta: "Cursiva" },
          mayusculas: { tipo: "siNo", etiqueta: "Menu en mayusculas" },
          tamanoMarca: {
            tipo: "select",
            etiqueta: "Tamano del nombre",
            opciones: [
              { valor: "PEQUENO", texto: "Pequeno" },
              { valor: "NORMAL", texto: "Normal" },
              { valor: "GRANDE", texto: "Grande" },
              { valor: "MUY_GRANDE", texto: "Muy grande" },
            ],
          },
          pesoMarca: {
            tipo: "select",
            etiqueta: "Peso del nombre",
            opciones: OPCIONES_PESO_NAV,
          },
        },
      },
      mostrarBoton: { tipo: "siNo", etiqueta: "Mostrar boton", simple: true },
      textoBoton: { tipo: "texto", etiqueta: "Texto del boton", simple: true },
      botonAccion: { tipo: "enlace", etiqueta: "Accion del boton", simple: true },
      mostrarCarrito: { tipo: "siNo", etiqueta: "Mostrar icono de carrito", simple: true },
      tamanoCarrito: {
        tipo: "select",
        etiqueta: "Tamano del carrito",
        simple: true,
        opciones: [
          { valor: "PEQUENO", texto: "Pequeno" },
          { valor: "NORMAL", texto: "Normal" },
          { valor: "GRANDE", texto: "Grande" },
        ],
      },
      tamanoLogo: {
        tipo: "select",
        etiqueta: "Tamano del logo",
        simple: true,
        opciones: [
          { valor: "PEQUENO", texto: "Pequeno" },
          { valor: "NORMAL", texto: "Normal" },
          { valor: "GRANDE", texto: "Grande" },
          { valor: "ENORME", texto: "Enorme" },
        ],
      },
      ordenMarca: {
        tipo: "select",
        etiqueta: "Orden logo y nombre",
        simple: true,
        opciones: [
          { valor: "LOGO_NOMBRE", texto: "Logo, luego nombre" },
          { valor: "NOMBRE_LOGO", texto: "Nombre, luego logo" },
        ],
      },
      distribucion: {
        tipo: "select",
        etiqueta: "Distribucion",
        simple: true,
        opciones: [
          { valor: "MARCA_IZQ", texto: "Marca a la izquierda" },
          { valor: "MARCA_DER", texto: "Marca a la derecha" },
          { valor: "MARCA_CENTRO", texto: "Marca al centro" },
          { valor: "TODO_IZQ", texto: "Todo a la izquierda" },
          { valor: "TODO_DER", texto: "Todo a la derecha" },
          { valor: "APILADO", texto: "Uno debajo del otro" },
        ],
      },
      posicionCarrito: {
        tipo: "select",
        etiqueta: "Posicion del carrito",
        simple: true,
        opciones: [
          { valor: "ACCIONES", texto: "Junto a los botones" },
          { valor: "CON_MARCA", texto: "Junto al logo" },
          { valor: "IZQUIERDA", texto: "A la izquierda" },
        ],
      },
      fijo: { tipo: "siNo", etiqueta: "Se queda arriba al bajar" },
      estilo: CAMPO_ESTILO,
    },
    porDefecto: {
      nombreMarca: "",
      logo: FOTO_VACIA,
      mostrarLogo: true,
      mostrarNombre: true,
      enlaces: [],
      mostrarBoton: false,
      textoBoton: "",
      botonAccion: { tipo: "CARRITO", valor: "" },
      mostrarCarrito: false,
      tamanoCarrito: "NORMAL",
      tamanoLogo: "NORMAL",
      ordenMarca: "LOGO_NOMBRE",
      distribucion: "MARCA_IZQ",
      posicionCarrito: "ACCIONES",
      fijo: false,
      tipografia: { ...TIPO_NAV_DEFECTO },
      estilo: estiloPor({ espacio: "NINGUNO" }),
    },
    Render: ({ props, tienda }: PropsDeRender) => {
      return (
        <div className={props.fijo ? "sticky top-0 z-30" : ""} style={props.fijo ? { backgroundColor: "var(--fondo)" } : undefined}>
          <Seccion estilo={{ ...props.estilo, espacio: props.estilo?.espacio ?? "NINGUNO" }} comoEtiqueta="header">
            <NavbarBloque props={props} tienda={tienda} Boton={Boton} />
          </Seccion>
        </div>
      );
    },
  },

  Contenedor: {
    tipo: "Contenedor",
    nombre: "Contenedor",
    descripcion: "Caja para ordenar logo, texto y botones",
    categoria: "estructura",
    icono: Box,
    campos: {
      ayuda: {
        tipo: "nota",
        etiqueta: "Como funciona",
        texto:
          "Elige como se ordenan las piezas dentro de la caja. Luego mete logo, texto o botones.",
      },
      disposicion: {
        tipo: "segmentos",
        etiqueta: "Disposicion",
        simple: true,
        columnas: 4,
        opciones: [
          { valor: "COLUMNA", texto: "Columna", label: "Columna", icono: Rows3 },
          { valor: "FILA", texto: "Fila", label: "Fila", icono: Columns3 },
          { valor: "GRILLA2", texto: "2 columnas", label: "2 cols", icono: LayoutGrid },
          { valor: "GRILLA3", texto: "3 columnas", label: "3 cols", icono: Grid3x3 },
        ],
      },
      justificar: {
        tipo: "segmentos",
        etiqueta: "Alinear en la fila",
        simple: true,
        columnas: 4,
        opciones: [
          { valor: "INICIO", texto: "Inicio", label: "Inicio", icono: AlignHorizontalJustifyStart },
          { valor: "CENTRO", texto: "Centro", label: "Centro", icono: AlignHorizontalJustifyCenter },
          { valor: "ENTRE", texto: "Separados", label: "Separados", icono: AlignHorizontalSpaceBetween },
          { valor: "FINAL", texto: "Final", label: "Final", icono: AlignHorizontalJustifyEnd },
        ],
      },
      alinear: {
        tipo: "segmentos",
        etiqueta: "Alinear en cruz",
        simple: true,
        columnas: 4,
        opciones: [
          { valor: "INICIO", texto: "Arriba", label: "Arriba", icono: AlignVerticalJustifyStart },
          { valor: "CENTRO", texto: "Centro", label: "Centro", icono: AlignVerticalJustifyCenter },
          { valor: "FINAL", texto: "Abajo", label: "Abajo", icono: AlignVerticalJustifyEnd },
          { valor: "ESTIRAR", texto: "Estirar", label: "Estirar", icono: UnfoldVertical },
        ],
      },
      gap: {
        tipo: "segmentos",
        etiqueta: "Espacio",
        simple: true,
        columnas: 4,
        opciones: [
          { valor: "NINGUNO", texto: "Nada", label: "Nada" },
          { valor: "CORTO", texto: "Corto", label: "Corto" },
          { valor: "NORMAL", texto: "Normal", label: "Normal" },
          { valor: "AMPLIO", texto: "Amplio", label: "Amplio" },
        ],
      },
      minAlto: {
        tipo: "segmentos",
        etiqueta: "Altura minima",
        columnas: 4,
        opciones: [
          { valor: "NINGUNO", texto: "Automatica", label: "Auto" },
          { valor: "MEDIO", texto: "Media", label: "Media" },
          { valor: "ALTO", texto: "Alta", label: "Alta" },
          { valor: "PANTALLA", texto: "Casi pantalla", label: "Pantalla" },
        ],
      },
      fotoFondo: { tipo: "foto", etiqueta: "Foto de fondo (opcional)", simple: true },
      oscurecer: {
        tipo: "segmentos",
        etiqueta: "Oscurecer la foto",
        columnas: 4,
        opciones: [
          { valor: "0", texto: "Nada", label: "Nada" },
          { valor: "25", texto: "Poco", label: "Poco" },
          { valor: "45", texto: "Medio", label: "Medio" },
          { valor: "65", texto: "Mucho", label: "Mucho" },
        ],
      },
      estilo: CAMPO_ESTILO,
    },
    porDefecto: {
      disposicion: "COLUMNA",
      justificar: "INICIO",
      alinear: "INICIO",
      gap: "NORMAL",
      minAlto: "NINGUNO",
      fotoFondo: FOTO_VACIA,
      oscurecer: "0",
      hijos: [],
      estilo: estiloPor({ espacio: "NORMAL", ancho: "COMPLETO" }),
    },
    Render: (p: PropsDeRender) => <ContenedorBloque {...p} />,
  },

  Marca: {
    tipo: "Marca",
    nombre: "Logo y nombre",
    descripcion: "La marca suelta, para ponerla donde quieras.",
    categoria: "estructura",
    icono: Store,
    campos: {
      ayuda: {
        tipo: "nota",
        etiqueta: "Como funciona",
        texto:
          "No esta clavado a la barra. Metelo en un Contenedor, cambia Fila o Columna, y sube o baja la capa para reposicionarlo.",
      },
      nombreMarca: {
        tipo: "texto",
        etiqueta: "Nombre",
        simple: true,
        ayuda: "Si lo dejas vacio usa el nombre del negocio.",
      },
      logo: { tipo: "foto", etiqueta: "Logo", simple: true },
      mostrarLogo: { tipo: "siNo", etiqueta: "Mostrar logo", simple: true },
      mostrarNombre: { tipo: "siNo", etiqueta: "Mostrar nombre", simple: true },
      tamanoLogo: {
        tipo: "select",
        etiqueta: "Tamano del logo",
        simple: true,
        opciones: [
          { valor: "PEQUENO", texto: "Pequeno" },
          { valor: "NORMAL", texto: "Normal" },
          { valor: "GRANDE", texto: "Grande" },
          { valor: "ENORME", texto: "Enorme" },
        ],
      },
      ordenMarca: {
        tipo: "select",
        etiqueta: "Orden logo y nombre",
        simple: true,
        opciones: [
          { valor: "LOGO_NOMBRE", texto: "Logo, luego nombre" },
          { valor: "NOMBRE_LOGO", texto: "Nombre, luego logo" },
        ],
      },
      tipografia: {
        tipo: "grupo",
        etiqueta: "Tipografia",
        simple: true,
        campos: {
          fuente: { tipo: "fuente", etiqueta: "Tipo de fuente", opciones: OPCIONES_FUENTE_NAV },
          tamanoMarca: {
            tipo: "select",
            etiqueta: "Tamano del nombre",
            opciones: [
              { valor: "PEQUENO", texto: "Pequeno" },
              { valor: "NORMAL", texto: "Normal" },
              { valor: "GRANDE", texto: "Grande" },
              { valor: "MUY_GRANDE", texto: "Muy grande" },
            ],
          },
          pesoMarca: { tipo: "select", etiqueta: "Peso del nombre", opciones: OPCIONES_PESO_NAV },
        },
      },
      estilo: CAMPO_ESTILO,
    },
    porDefecto: {
      nombreMarca: "",
      logo: FOTO_VACIA,
      mostrarLogo: true,
      mostrarNombre: true,
      tamanoLogo: "NORMAL",
      ordenMarca: "LOGO_NOMBRE",
      tipografia: { ...TIPO_NAV_DEFECTO },
      estilo: estiloPor({ espacio: "NINGUNO", aireLados: "NINGUNO", ancho: "COMPLETO" }),
    },
    Render: (p: PropsDeRender) => (
      <Seccion estilo={p.props.estilo}>
        <MarcaBloque {...p} />
      </Seccion>
    ),
  },

  Hero: {
    tipo: "Hero",
    nombre: "Portada",
    descripcion: "Titulo grande sobre una foto de fondo a todo el ancho.",
    categoria: "estructura",
    icono: PanelsTopLeft,
    campos: {
      ayuda: {
        tipo: "nota",
        etiqueta: "Como funciona",
        texto:
          "La foto cubre toda la portada detras del titulo. No uses el bloque Imagen para esto, ni el campo Fondo de Estilo: ese es un color, no una foto.",
      },
      foto: { tipo: "foto", etiqueta: "Foto de fondo", simple: true },
      titulo: { tipo: "texto", etiqueta: "Titulo", simple: true },
      subtitulo: { tipo: "area", etiqueta: "Frase", simple: true },
      altura: {
        tipo: "select",
        etiqueta: "Altura",
        simple: true,
        opciones: [
          { valor: "BAJA", texto: "Baja" },
          { valor: "MEDIA", texto: "Media" },
          { valor: "ALTA", texto: "Alta" },
          { valor: "PANTALLA", texto: "Casi toda la pantalla" },
        ],
      },
      enfoque: {
        tipo: "select",
        etiqueta: "Encuadre de la foto",
        simple: true,
        opciones: [
          { valor: "CENTRO", texto: "Centro" },
          { valor: "ARRIBA", texto: "Arriba" },
          { valor: "ABAJO", texto: "Abajo" },
          { valor: "IZQUIERDA", texto: "Izquierda" },
          { valor: "DERECHA", texto: "Derecha" },
        ],
      },
      oscurecer: {
        tipo: "select",
        etiqueta: "Oscurecer la foto",
        opciones: [
          { valor: "0", texto: "Nada" },
          { valor: "25", texto: "Poco" },
          { valor: "45", texto: "Normal" },
          { valor: "65", texto: "Mucho" },
        ],
      },
      botonTexto: { tipo: "texto", etiqueta: "Boton (texto)", simple: true },
      botonAccion: { tipo: "enlace", etiqueta: "Boton (accion)", simple: true },
      estilo: CAMPO_ESTILO,
    },
    porDefecto: {
      titulo: "Tu tienda",
      subtitulo: "Nuestro catalogo",
      foto: FOTO_VACIA,
      altura: "ALTA",
      enfoque: "CENTRO",
      oscurecer: "25",
      botonTexto: "",
      botonAccion: { ...ACCION_DEFECTO },
      estilo: estiloPor({ espacio: "NINGUNO", aireLados: "NINGUNO", ancho: "COMPLETO" }),
    },
    Render: ({ props, tienda, vista }: PropsDeRender) => {
      const url = props.foto?.imagenUrl || tienda.theme.heroImageUrl;
      const alto = alturaHero(String(props.altura ?? "ALTA"), vista);
      const enfoque = ENFOQUE_FOTO[String(props.enfoque ?? "CENTRO")] ?? "object-center";
      const centrado = (props.estilo?.alineacion ?? "IZQUIERDA") === "CENTRO";
      const texto = (
        <>
          <h1 className="text-3xl font-semibold sm:text-5xl">{props.titulo}</h1>
          {props.subtitulo && <p className="mt-3 max-w-2xl text-sm opacity-85 sm:text-lg">{props.subtitulo}</p>}
          {props.botonTexto && (
            <div className="mt-6">
              <Boton texto={props.botonTexto} accion={props.botonAccion ?? props.botonEnlace} tienda={tienda} />
            </div>
          )}
        </>
      );

      if (url) {
        return (
          <header className={`relative overflow-hidden ${alto}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={url}
              alt={props.foto?.alt ?? ""}
              className={`absolute inset-0 size-full object-cover ${enfoque}`}
            />
            <div
              className="absolute inset-0"
              style={{ backgroundColor: `rgba(0,0,0,${Number(props.oscurecer ?? 25) / 100})` }}
              aria-hidden
            />
            <div className={`relative z-10 flex h-full flex-col justify-end pb-8 ${centrado ? "text-center" : ""}`}>
              <div className={`mx-auto w-full max-w-5xl px-4 text-white sm:px-6 ${centrado ? "flex flex-col items-center" : ""}`}>
                {texto}
              </div>
            </div>
          </header>
        );
      }

      if (vista === "editor") {
        return (
          <header className={`relative overflow-hidden ${alto} bg-muted/40`}>
            <p className="pointer-events-none absolute inset-x-0 top-8 px-6 text-center text-sm text-muted-foreground">
              Sube la foto de fondo a la derecha. Cubrira toda la portada detras del titulo.
            </p>
            <div className={`relative z-10 flex h-full flex-col justify-end pb-8 ${centrado ? "text-center" : ""}`}>
              <div className="mx-auto w-full max-w-5xl px-4 sm:px-6">{texto}</div>
            </div>
          </header>
        );
      }

      return (
        <Seccion estilo={props.estilo} comoEtiqueta="header">
          {texto}
        </Seccion>
      );
    },
  },

  Encabezado: {
    tipo: "Encabezado",
    nombre: "Encabezado",
    descripcion: "Un titulo de seccion.",
    categoria: "texto",
    icono: Heading,
    campos: {
      texto: { tipo: "texto", etiqueta: "Texto", simple: true },
      nivel: {
        tipo: "select",
        etiqueta: "Nivel",
        opciones: [
          { valor: "h2", texto: "Titulo de seccion" },
          { valor: "h3", texto: "Subtitulo" },
        ],
      },
      tamano: {
        tipo: "select",
        etiqueta: "Tamano",
        opciones: [
          { valor: "NORMAL", texto: "Normal" },
          { valor: "GRANDE", texto: "Grande" },
          { valor: "ENORME", texto: "Enorme" },
        ],
      },
      estilo: CAMPO_ESTILO,
    },
    porDefecto: { texto: "Un titulo", nivel: "h2", tamano: "GRANDE", estilo: estiloPor({ espacio: "COMPACTO" }) },
    Render: ({ props }: PropsDeRender) => {
      const H = (props.nivel === "h3" ? "h3" : "h2") as "h2" | "h3";
      const clase =
        props.tamano === "ENORME" ? "text-3xl sm:text-4xl" : props.tamano === "NORMAL" ? "text-lg" : "text-2xl sm:text-3xl";
      return (
        <Seccion estilo={props.estilo}>
          <H className={`${clase} font-semibold`}>{props.texto}</H>
        </Seccion>
      );
    },
  },

  Texto: {
    tipo: "Texto",
    nombre: "Texto",
    descripcion: "Un parrafo con titulo opcional.",
    categoria: "texto",
    icono: AlignLeft,
    campos: {
      titulo: { tipo: "texto", etiqueta: "Titulo (opcional)", simple: true },
      cuerpo: { tipo: "area", etiqueta: "Parrafo", simple: true },
      tamano: {
        tipo: "select",
        etiqueta: "Tamano del texto",
        opciones: [
          { valor: "NORMAL", texto: "Normal" },
          { valor: "MEDIANO", texto: "Mediano" },
          { valor: "GRANDE", texto: "Grande" },
        ],
      },
      columnas: {
        tipo: "select",
        etiqueta: "Columnas",
        opciones: [
          { valor: "1", texto: "1" },
          { valor: "2", texto: "2" },
        ],
      },
      estilo: CAMPO_ESTILO,
    },
    porDefecto: { titulo: "Sobre nosotros", cuerpo: "Escribe aqui.", tamano: "NORMAL", columnas: "1", estilo: estiloPor() },
    Render: ({ props }: PropsDeRender) => (
      <Seccion estilo={props.estilo}>
        {props.titulo && <h2 className="text-2xl font-semibold sm:text-3xl">{props.titulo}</h2>}
        {props.cuerpo && (
          <div
            className={`mt-4 leading-relaxed ${TAMANOS[props.tamano] ?? TAMANOS.NORMAL} ${props.columnas === "2" ? "sm:columns-2 sm:gap-8" : ""}`}
            style={{ color: "var(--suave)" }}
          >
            {/* Los saltos de linea que escribio el dueno son parrafos: si se
                colapsan, un texto de tres ideas sale como un ladrillo. */}
            {String(props.cuerpo)
              .split(/\n{2,}/)
              .map((p: string, i: number) => (
                <p key={i} className={i > 0 ? "mt-3" : ""}>
                  {p}
                </p>
              ))}
          </div>
        )}
      </Seccion>
    ),
  },

  Lista: {
    tipo: "Lista",
    nombre: "Lista",
    descripcion: "Viñetas o numeracion.",
    categoria: "texto",
    icono: List,
    campos: {
      titulo: { tipo: "texto", etiqueta: "Titulo (opcional)", simple: true },
      ordenada: {
        tipo: "select",
        etiqueta: "Tipo",
        simple: true,
        opciones: [
          { valor: "NO", texto: "Viñetas" },
          { valor: "SI", texto: "Numerada" },
        ],
      },
      items: {
        tipo: "lista",
        etiqueta: "Elementos",
        simple: true,
        nuevo: { texto: "Nuevo elemento" },
        resumen: (i) => String(i.texto ?? "Elemento"),
        campos: { texto: { tipo: "texto", etiqueta: "Texto" } },
      },
      estilo: CAMPO_ESTILO,
    },
    porDefecto: {
      titulo: "",
      ordenada: "NO",
      items: [{ texto: "Primer punto" }, { texto: "Segundo punto" }],
      estilo: estiloPor({ espacio: "COMPACTO" }),
    },
    Render: ({ props }: PropsDeRender) => {
      const Tag = props.ordenada === "SI" ? "ol" : "ul";
      return (
        <Seccion estilo={props.estilo}>
          {props.titulo && <h2 className="mb-4 text-2xl font-semibold sm:text-3xl">{props.titulo}</h2>}
          <Tag className={`space-y-2 pl-5 text-sm leading-relaxed ${props.ordenada === "SI" ? "list-decimal" : "list-disc"}`} style={{ color: "var(--suave)" }}>
            {(props.items ?? []).map((it: { texto?: string }, i: number) =>
              it.texto ? <li key={i}>{it.texto}</li> : null,
            )}
          </Tag>
        </Seccion>
      );
    },
  },

  Botones: {
    tipo: "Botones",
    nombre: "Botones",
    descripcion: "Uno o varios botones con enlace.",
    categoria: "texto",
    icono: MousePointerClick,
    campos: {
      items: {
        tipo: "lista",
        etiqueta: "Botones",
        simple: true,
        nuevo: { texto: "Ver mas", accion: { ...ACCION_DEFECTO, valor: "#" }, tipo: "SOLIDO" },
        resumen: (i) => String(i.texto ?? "Boton"),
        campos: {
          texto: { tipo: "texto", etiqueta: "Texto" },
          accion: { tipo: "enlace", etiqueta: "Accion del boton", simple: true },
          tipo: {
            tipo: "select",
            etiqueta: "Aspecto",
            opciones: [
              { valor: "SOLIDO", texto: "Relleno" },
              { valor: "BORDE", texto: "Borde" },
            ],
          },
        },
      },
      estilo: CAMPO_ESTILO,
    },
    porDefecto: { items: [{ texto: "Ver mas", accion: { ...ACCION_DEFECTO, valor: "#" }, tipo: "SOLIDO" }], estilo: estiloPor({ espacio: "COMPACTO" }) },
    Render: ({ props, tienda }: PropsDeRender) => (
      <Seccion estilo={props.estilo}>
        <div className={`flex flex-wrap gap-3 ${filaAlineada(props.estilo)}`}>
          {(props.items ?? []).map((b: any, i: number) => (
            <Boton key={i} texto={b.texto} accion={b.accion ?? b.enlace} tienda={tienda} tipo={b.tipo} />
          ))}
        </div>
      </Seccion>
    ),
  },

  Imagen: {
    tipo: "Imagen",
    nombre: "Imagen",
    descripcion: "Una foto sola en el contenido.",
    categoria: "medios",
    icono: ImageIcon,
    campos: {
      ayuda: {
        tipo: "nota",
        etiqueta: "Como funciona",
        texto:
          "Esto es una foto en la pagina, no un fondo. Si la quieres detras del titulo, usa el boton de arriba o inserta Portada en Estructura.",
      },
      foto: { tipo: "foto", etiqueta: "Foto", simple: true },
      pie: { tipo: "texto", etiqueta: "Pie de foto (opcional)", simple: true },
      proporcion: {
        tipo: "select",
        etiqueta: "Proporcion",
        opciones: [
          { valor: "16/9", texto: "Panoramica" },
          { valor: "4/3", texto: "Foto" },
          { valor: "1/1", texto: "Cuadrada" },
          { valor: "3/4", texto: "Alta" },
        ],
      },
      redondeado: { tipo: "siNo", etiqueta: "Esquinas redondeadas" },
      estilo: CAMPO_ESTILO,
    },
    porDefecto: { foto: FOTO_VACIA, pie: "", proporcion: "16/9", redondeado: true, estilo: estiloPor() },
    Render: ({ props, vista }: PropsDeRender) => (
      <Seccion estilo={props.estilo}>
        {props.foto?.imagenUrl ? (
          <figure>
            <div
              className={`w-full overflow-hidden ${props.redondeado ? "rounded-xl" : ""}`}
              style={{ aspectRatio: props.proporcion ?? "16/9" }}
            >
              <Foto foto={props.foto} className="size-full object-cover" />
            </div>
            {props.pie && (
              <figcaption className="mt-2 text-center text-xs" style={{ color: "var(--suave)" }}>
                {props.pie}
              </figcaption>
            )}
          </figure>
        ) : vista === "editor" ? (
          <Hueco>Sube una foto</Hueco>
        ) : null}
      </Seccion>
    ),
  },

  Galeria: {
    tipo: "Galeria",
    nombre: "Galeria",
    descripcion: "Varias fotos en cuadricula.",
    categoria: "medios",
    icono: Images,
    campos: {
      titulo: { tipo: "texto", etiqueta: "Titulo (opcional)", simple: true },
      columnas: {
        tipo: "select",
        etiqueta: "Columnas",
        opciones: [
          { valor: "2", texto: "2" },
          { valor: "3", texto: "3" },
          { valor: "4", texto: "4" },
        ],
      },
      items: {
        tipo: "lista",
        etiqueta: "Fotos",
        simple: true,
        nuevo: { foto: FOTO_VACIA },
        resumen: (i: any) => String(i.foto?.alt || "Foto"),
        campos: { foto: { tipo: "foto", etiqueta: "Foto" } },
      },
      estilo: CAMPO_ESTILO,
    },
    porDefecto: { titulo: "", columnas: "3", items: [{ foto: FOTO_VACIA }], estilo: estiloPor() },
    Render: ({ props }: PropsDeRender) => {
      const cols =
        props.columnas === "2" ? "sm:grid-cols-2" : props.columnas === "4" ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-2 sm:grid-cols-3";
      return (
        <Seccion estilo={props.estilo}>
          {props.titulo && <h2 className="mb-5 text-2xl font-semibold sm:text-3xl">{props.titulo}</h2>}
          <ul className={`grid gap-3 ${cols}`}>
            {(props.items ?? []).map((it: any, i: number) => (
              <li key={i} className="overflow-hidden rounded-xl" style={{ backgroundColor: "var(--linea)" }}>
                {it.foto?.imagenUrl ? (
                  <Foto foto={it.foto} className="aspect-square w-full object-cover" />
                ) : (
                  <Hueco alto="aspect-square h-auto w-full" />
                )}
              </li>
            ))}
          </ul>
        </Seccion>
      );
    },
  },

  Video: {
    tipo: "Video",
    nombre: "Video",
    descripcion: "Un video de YouTube o Vimeo.",
    categoria: "medios",
    icono: Play,
    campos: {
      url: { tipo: "texto", etiqueta: "Enlace de YouTube o Vimeo", simple: true },
      titulo: { tipo: "texto", etiqueta: "Titulo (opcional)", simple: true },
      estilo: CAMPO_ESTILO,
    },
    porDefecto: { url: "", titulo: "", estilo: estiloPor() },
    Render: ({ props, vista }: PropsDeRender) => {
      const src = videoEmbebido(props.url);
      return (
        <Seccion estilo={props.estilo}>
          {props.titulo && <h2 className="mb-4 text-2xl font-semibold sm:text-3xl">{props.titulo}</h2>}
          {src ? (
            <div className="aspect-video w-full overflow-hidden rounded-xl">
              <iframe
                src={src}
                title={props.titulo || "Video"}
                className="size-full"
                allow="accelerometer; clipboard-write; encrypted-media; picture-in-picture"
                allowFullScreen
              />
            </div>
          ) : vista === "editor" ? (
            <Hueco>Pega un enlace de YouTube o Vimeo</Hueco>
          ) : null}
        </Seccion>
      );
    },
  },

  Tarjetas: {
    tipo: "Tarjetas",
    nombre: "Tarjetas",
    descripcion: "Servicios o razones, en cuadricula.",
    categoria: "secciones",
    icono: LayoutGrid,
    campos: {
      titulo: { tipo: "texto", etiqueta: "Titulo de la seccion", simple: true },
      columnas: {
        tipo: "select",
        etiqueta: "Columnas",
        opciones: [
          { valor: "1", texto: "1" },
          { valor: "2", texto: "2" },
          { valor: "3", texto: "3" },
          { valor: "4", texto: "4" },
        ],
      },
      conBorde: { tipo: "siNo", etiqueta: "Con borde" },
      items: {
        tipo: "lista",
        etiqueta: "Tarjetas",
        simple: true,
        nuevo: { titulo: "Nuevo servicio", texto: "Describe aqui.", foto: FOTO_VACIA, accion: { ...ACCION_DEFECTO } },
        resumen: (i) => String(i.titulo ?? "Tarjeta"),
        campos: {
          titulo: { tipo: "texto", etiqueta: "Titulo" },
          texto: { tipo: "area", etiqueta: "Texto" },
          foto: { tipo: "foto", etiqueta: "Foto" },
          accion: { tipo: "enlace", etiqueta: "Enlace de la tarjeta (opcional)" },
        },
      },
      estilo: CAMPO_ESTILO,
    },
    porDefecto: {
      titulo: "Lo que ofrecemos",
      columnas: "3",
      conBorde: true,
      items: [
        { titulo: "Servicio 1", texto: "Cuenta tu propuesta.", foto: FOTO_VACIA, accion: { ...ACCION_DEFECTO } },
        { titulo: "Servicio 2", texto: "Otra linea de negocio.", foto: FOTO_VACIA, accion: { ...ACCION_DEFECTO } },
      ],
      estilo: estiloPor(),
    },
    Render: ({ props, tienda }: PropsDeRender) => {
      const cols =
        props.columnas === "1"
          ? "grid-cols-1"
          : props.columnas === "2"
            ? "sm:grid-cols-2"
            : props.columnas === "4"
              ? "sm:grid-cols-2 lg:grid-cols-4"
              : "sm:grid-cols-2 lg:grid-cols-3";
      return (
        <Seccion estilo={props.estilo}>
          {props.titulo && <h2 className="mb-6 text-2xl font-semibold sm:text-3xl">{props.titulo}</h2>}
          <ul className={`grid gap-4 text-left ${cols}`}>
            {(props.items ?? []).map((item: any, i: number) => {
              const destino = resolverEnlace(item.accion ?? item.enlace, tienda);
              const cuerpo = (
                <>
                  {item.foto?.imagenUrl && <Foto foto={item.foto} className="aspect-[4/3] w-full object-cover" />}
                  <div className="flex flex-1 flex-col p-5">
                    {item.titulo && <h3 className="font-medium">{item.titulo}</h3>}
                    {item.texto && (
                      <p className="mt-1.5 text-sm leading-relaxed" style={{ color: "var(--suave)" }}>
                        {item.texto}
                      </p>
                    )}
                  </div>
                </>
              );
              return (
                <li
                  key={i}
                  className={`flex flex-col overflow-hidden rounded-xl ${props.conBorde ? "border" : ""}`}
                  style={{
                    borderColor: "var(--linea)",
                    backgroundColor: props.conBorde ? "var(--tarjeta)" : "transparent",
                  }}
                >
                  {destino ? (
                    <a
                      href={destino.href}
                      className="flex flex-1 flex-col"
                      {...(destino.nuevaPestana ? { target: "_blank", rel: "noreferrer" } : {})}
                    >
                      {cuerpo}
                    </a>
                  ) : (
                    cuerpo
                  )}
                </li>
              );
            })}
          </ul>
        </Seccion>
      );
    },
  },

  Catalogo: {
    tipo: "Catalogo",
    nombre: "Catalogo de productos",
    descripcion: "Tus productos publicados, automatico.",
    categoria: "secciones",
    icono: ShoppingBag,
    campos: {
      aviso: {
        tipo: "nota",
        etiqueta: "Tus productos",
        texto:
          "Este bloque muestra solo los productos publicados en Tienda → Productos. No se agregan uno a uno aqui.",
      },
      titulo: { tipo: "texto", etiqueta: "Titulo (opcional)", simple: true },
      mostrar: { tipo: "siNo", etiqueta: "Mostrar productos" },
      plantilla: {
        tipo: "select",
        etiqueta: "Plantilla",
        simple: true,
        opciones: [
          { valor: "CATALOGO", texto: "Catalogo" },
          { valor: "VITRINA", texto: "Vitrina" },
          { valor: "LISTA", texto: "Lista" },
        ],
      },
      estilo: CAMPO_ESTILO,
    },
    porDefecto: { titulo: "", mostrar: true, plantilla: "CATALOGO", estilo: estiloPor() },
    Render: ({ props, tienda }: PropsDeRender) => {
      if (props.mostrar === false) return null;
      const tpl = (props.plantilla as StorefrontTemplate) ?? "CATALOGO";
      const Plantilla = PLANTILLAS[tpl] ?? Catalogo;
      const vista = { ...tienda, theme: { ...tienda.theme, template: tpl } };
      return (
        <Seccion estilo={props.estilo}>
          <div id="catalogo">
            {props.titulo && <h2 className="mb-6 text-2xl font-semibold sm:text-3xl">{props.titulo}</h2>}
            <div className="text-left">
            {vista.products.length === 0 ? (
              <p className="text-center text-sm" style={{ color: "var(--suave)" }}>
                Sin productos publicados todavia.
              </p>
            ) : (
              <Plantilla tienda={vista} />
            )}
          </div>
          </div>
        </Seccion>
      );
    },
  },

  Preguntas: {
    tipo: "Preguntas",
    nombre: "Preguntas frecuentes",
    descripcion: "Preguntas que se abren al tocarlas.",
    categoria: "secciones",
    icono: CircleHelp,
    campos: {
      titulo: { tipo: "texto", etiqueta: "Titulo", simple: true },
      items: {
        tipo: "lista",
        etiqueta: "Preguntas",
        simple: true,
        nuevo: { pregunta: "¿Hacen domicilios?", respuesta: "Si, en toda la ciudad." },
        resumen: (i) => String(i.pregunta ?? "Pregunta"),
        campos: {
          pregunta: { tipo: "texto", etiqueta: "Pregunta" },
          respuesta: { tipo: "area", etiqueta: "Respuesta" },
        },
      },
      estilo: CAMPO_ESTILO,
    },
    porDefecto: {
      titulo: "Preguntas frecuentes",
      items: [{ pregunta: "¿Hacen domicilios?", respuesta: "Si, en toda la ciudad." }],
      estilo: estiloPor(),
    },
    Render: ({ props }: PropsDeRender) => (
      <Seccion estilo={props.estilo}>
        {props.titulo && <h2 className="mb-5 text-2xl font-semibold sm:text-3xl">{props.titulo}</h2>}
        <div className="text-left">
          {(props.items ?? []).map((f: any, i: number) => (
            // details y no un acordeon con estado: abre sin JavaScript y el
            // buscador lee la respuesta aunque este cerrada.
            <details key={i} className="border-b py-3" style={{ borderColor: "var(--linea)" }}>
              <summary className="cursor-pointer list-none font-medium">{f.pregunta}</summary>
              {f.respuesta && (
                <p className="mt-2 text-sm leading-relaxed" style={{ color: "var(--suave)" }}>
                  {f.respuesta}
                </p>
              )}
            </details>
          ))}
        </div>
      </Seccion>
    ),
  },

  Testimonios: {
    tipo: "Testimonios",
    nombre: "Testimonios",
    descripcion: "Lo que dicen tus clientes.",
    categoria: "secciones",
    icono: MessageSquareQuote,
    campos: {
      titulo: { tipo: "texto", etiqueta: "Titulo", simple: true },
      columnas: {
        tipo: "select",
        etiqueta: "Columnas",
        opciones: [
          { valor: "1", texto: "1" },
          { valor: "2", texto: "2" },
          { valor: "3", texto: "3" },
        ],
      },
      items: {
        tipo: "lista",
        etiqueta: "Testimonios",
        simple: true,
        nuevo: { texto: "Quedamos muy contentos.", autor: "Cliente", foto: FOTO_VACIA },
        resumen: (i) => String(i.autor ?? "Cliente"),
        campos: {
          texto: { tipo: "area", etiqueta: "Lo que dijo" },
          autor: { tipo: "texto", etiqueta: "Quien lo dijo" },
          foto: { tipo: "foto", etiqueta: "Foto (opcional)" },
        },
      },
      estilo: CAMPO_ESTILO,
    },
    porDefecto: {
      titulo: "Lo que dicen",
      columnas: "3",
      items: [{ texto: "Quedamos muy contentos con el trabajo.", autor: "Cliente", foto: FOTO_VACIA }],
      estilo: estiloPor({ fondo: "SUAVE" }),
    },
    Render: ({ props }: PropsDeRender) => {
      const cols = props.columnas === "1" ? "grid-cols-1" : props.columnas === "2" ? "sm:grid-cols-2" : "sm:grid-cols-3";
      return (
        <Seccion estilo={props.estilo}>
          {props.titulo && <h2 className="mb-6 text-2xl font-semibold sm:text-3xl">{props.titulo}</h2>}
          <ul className={`grid gap-4 text-left ${cols}`}>
            {(props.items ?? []).map((t: any, i: number) => (
              <li
                key={i}
                className="rounded-xl border p-5"
                style={{ borderColor: "var(--linea)", backgroundColor: "var(--tarjeta)" }}
              >
                {t.texto && <p className="text-sm leading-relaxed">“{t.texto}”</p>}
                <div className="mt-4 flex items-center gap-3">
                  {t.foto?.imagenUrl && <Foto foto={t.foto} className="size-9 rounded-full object-cover" />}
                  {t.autor && (
                    <span className="text-xs font-medium" style={{ color: "var(--suave)" }}>
                      {t.autor}
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </Seccion>
      );
    },
  },

  CtaWhatsapp: {
    tipo: "CtaWhatsapp",
    nombre: "Llamada a WhatsApp",
    descripcion: "El cierre, con boton a tu numero.",
    categoria: "secciones",
    icono: MessageCircle,
    campos: {
      titulo: { tipo: "texto", etiqueta: "Titulo", simple: true },
      subtitulo: { tipo: "area", etiqueta: "Frase (opcional)", simple: true },
      boton: { tipo: "texto", etiqueta: "Texto del boton", simple: true },
      mensaje: { tipo: "texto", etiqueta: "Mensaje con el que abre el chat", simple: true },
      estilo: CAMPO_ESTILO,
    },
    porDefecto: {
      titulo: "¿Tienes dudas?",
      subtitulo: "",
      boton: "Escríbenos",
      mensaje: "",
      estilo: estiloPor({ fondo: "ACENTO", alineacion: "CENTRO", espacio: "AMPLIO" }),
    },
    Render: ({ props, tienda }: PropsDeRender) => {
      if (!tienda.whatsapp) {
        // Sin numero conectado el boton llevaria a ninguna parte. Se oculta en
        // vez de pintar un enlace muerto en la pagina publica.
        return null;
      }
      const texto = String(props.mensaje ?? "").trim() || `Hola ${tienda.name}`;
      const href = `https://wa.me/${tienda.whatsapp}?text=${encodeURIComponent(texto)}`;
      return (
        <Seccion estilo={props.estilo}>
          {props.titulo && <p className="text-2xl font-semibold sm:text-3xl">{props.titulo}</p>}
          {props.subtitulo && (
            <p className="mx-auto mt-2 max-w-xl text-sm" style={{ color: "var(--suave)" }}>
              {props.subtitulo}
            </p>
          )}
          <div className={`mt-6 flex ${filaAlineada(props.estilo)}`}>
            <a
              href={href}
              target="_blank"
              rel="noreferrer"
              className="inline-flex rounded-lg bg-white px-6 py-3 text-sm font-medium"
              style={{ color: "var(--acento)" }}
            >
              {props.boton || "WhatsApp"}
            </a>
          </div>
        </Seccion>
      );
    },
  },

  HtmlLibre: {
    tipo: "HtmlLibre",
    nombre: "HTML / Tailwind",
    descripcion: "Pega HTML completo (Lovable, v0) o un fragmento con Tailwind.",
    categoria: "codigo",
    icono: Code,
    campos: {
      aviso: {
        tipo: "nota",
        etiqueta: "Como usarlo",
        texto:
          "1) Copia el prompt o JSON y generalo en Lovable/v0. 2) Pega SOLO esa pagina aqui (no el HTML del panel). 3) No uses iframes a /admin ni /t/... dentro del HTML.",
      },
      datosIA: {
        tipo: "contextoHtml",
        etiqueta: "Datos para IA",
        simple: true,
      },
      modo: {
        tipo: "select",
        etiqueta: "Modo",
        simple: true,
        opciones: [
          { valor: "AUTO", texto: "Automatico (recomendado)" },
          { valor: "PAGINA_COMPLETA", texto: "Pagina completa (JS + Tailwind CDN)" },
          { valor: "FRAGMENTO", texto: "Solo fragmento HTML (sin script)" },
        ],
      },
      conectarTienda: {
        tipo: "siNo",
        etiqueta: "Conectar con productos y carrito",
        simple: true,
      },
      uiCarrito: {
        tipo: "select",
        etiqueta: "Carrito",
        simple: true,
        opciones: [
          { valor: "HTML", texto: "Del diseno HTML (recomendado)" },
          { valor: "PLATAFORMA", texto: "Panel lateral de la plataforma" },
        ],
      },
      html: {
        tipo: "codigo",
        etiqueta: "Codigo HTML",
        simple: true,
        filas: 22,
        ayuda: "No hace falta borrar los productos del codigo: con Conectar tienda, se sustituyen por los tuyos.",
      },
      clasesContenedor: {
        tipo: "texto",
        etiqueta: "Clases del contenedor (solo fragmento)",
        simple: true,
        ayuda: "Solo en modo Fragmento. Tailwind del sitio.",
      },
      estilo: CAMPO_ESTILO,
    },
    porDefecto: {
      modo: "AUTO",
      conectarTienda: true,
      uiCarrito: "HTML",
      html: "",
      clasesContenedor: "w-full",
      estilo: estiloPor({ espacio: "NINGUNO", aireLados: "NINGUNO", ancho: "COMPLETO" }),
    },
    Render: ({ props, tienda, sitio, vista }: PropsDeRender) => {
      const raw = String(props.html ?? "");
      if (!raw.trim()) {
        // El aviso es para quien edita: al publico no se le muestra nada.
        if (vista !== "editor") return null;
        return (
          <Seccion estilo={props.estilo}>
            <Hueco>Pega tu HTML en el panel de la derecha</Hueco>
          </Seccion>
        );
      }

      if (usarIframe(raw, String(props.modo ?? "AUTO"))) {
        const mezzi = props.conectarTienda !== false;
        const uiCarrito = String(props.uiCarrito ?? "HTML") as "HTML" | "PLATAFORMA";
        return (
          <div className={vista === "editor" ? "relative isolate w-full overflow-hidden" : "w-full"}>
            <HtmlIframe
              html={raw}
              tienda={tienda}
              sitio={sitio}
              mezzi={mezzi}
              uiCarrito={uiCarrito}
              vista={vista}
            />
          </div>
        );
      }

      const html = sanitizarHtml(raw);
      return (
        <Seccion estilo={props.estilo}>
          <div
            className={`tienda-html-libre ${props.clasesContenedor ?? ""}`.trim()}
            dangerouslySetInnerHTML={{ __html: html }}
          />
        </Seccion>
      );
    },
  },

  Separador: {
    tipo: "Separador",
    nombre: "Separador",
    descripcion: "Una linea entre secciones.",
    categoria: "espacio",
    icono: Minus,
    campos: { estilo: CAMPO_ESTILO },
    porDefecto: { estilo: estiloPor({ espacio: "COMPACTO" }) },
    Render: ({ props }: PropsDeRender) => (
      <Seccion estilo={props.estilo}>
        <hr style={{ borderColor: "var(--linea)" }} />
      </Seccion>
    ),
  },

  Espaciador: {
    tipo: "Espaciador",
    nombre: "Espaciador",
    descripcion: "Aire en blanco.",
    categoria: "espacio",
    icono: UnfoldVertical,
    campos: {
      alto: {
        tipo: "select",
        etiqueta: "Alto",
        simple: true,
        opciones: [
          { valor: "24", texto: "Poco" },
          { valor: "48", texto: "Normal" },
          { valor: "96", texto: "Mucho" },
        ],
      },
    },
    porDefecto: { alto: "48" },
    Render: ({ props }: PropsDeRender) => <div style={{ height: `${Number(props.alto ?? 48)}px` }} aria-hidden />,
  },

  Footer: {
    tipo: "Footer",
    nombre: "Pie de pagina",
    descripcion: "La ultima linea, con enlaces.",
    categoria: "estructura",
    icono: PanelBottom,
    campos: {
      texto: { tipo: "texto", etiqueta: "Texto", simple: true },
      enlaces: {
        tipo: "lista",
        etiqueta: "Enlaces",
        simple: true,
        nuevo: { texto: "Instagram", accion: { ...ACCION_DEFECTO } },
        resumen: (i) => String(i.texto ?? "Enlace"),
        campos: {
          texto: { tipo: "texto", etiqueta: "Texto" },
          accion: { tipo: "enlace", etiqueta: "A donde lleva" },
        },
      },
      estilo: CAMPO_ESTILO,
    },
    porDefecto: { texto: "", enlaces: [], estilo: estiloPor({ alineacion: "CENTRO", espacio: "COMPACTO" }) },
    Render: ({ props, tienda }: PropsDeRender) => (
      <Seccion estilo={props.estilo} comoEtiqueta="footer">
        <div className="border-t pb-4 pt-8" style={{ borderColor: "var(--linea)" }}>
          {(props.enlaces ?? []).length > 0 && (
            <nav className={`mb-4 flex flex-wrap gap-4 text-sm ${filaAlineada(props.estilo)}`}>
              {(props.enlaces ?? []).map((e: any, i: number) =>
                e.texto ? (
                  <Enlace
                    key={i}
                    texto={e.texto}
                    accion={e.accion ?? e.url}
                    tienda={tienda}
                    className="hover:opacity-70"
                  />
                ) : null,
              )}
            </nav>
          )}
          <p className="text-xs" style={{ color: "var(--suave)" }}>
            {props.texto || tienda.name}
          </p>
        </div>
      </Seccion>
    ),
  },
};

export const LISTA_BLOQUES = Object.values(BLOQUES);
