import type { LucideIcon } from "lucide-react";

import type { SitioGuardado } from "@/lib/editor/sitio";
import type { Estilo } from "@/lib/editor/estilos";
import type { Storefront } from "@/types";

/**
 * El modelo de una pagina de tienda. Sin ninguna libreria de por medio.
 *
 * <h3>El formato guardado NO cambia</h3>
 *
 * Se conserva tal cual estaba: {@code {root, content:[{type, props}], zones}}.
 * Cambiar la forma del JSON habria obligado a migrar las paginas ya guardadas,
 * a reescribir el generador de la IA en el backend y a tocar la tienda
 * publica; y no habria comprado nada, porque lo que estaba mal era el editor,
 * no el dato. Lo que se tira es la interfaz, no lo que el negocio ya escribio.
 */
export interface BloqueGuardado {
  type: string;
  props: Record<string, unknown> & { id: string };
}

export interface PaginaGuardada {
  root?: { props?: Record<string, unknown> };
  content: BloqueGuardado[];
  zones?: Record<string, unknown>;
}

/** Un campo del panel de ajustes. */
export type Campo =
  | { tipo: "texto"; etiqueta: string; ayuda?: string; simple?: boolean }
  | { tipo: "area"; etiqueta: string; ayuda?: string; simple?: boolean }
  | { tipo: "select"; etiqueta: string; opciones: OpcionCampo[]; simple?: boolean }
  | {
      tipo: "segmentos";
      etiqueta: string;
      opciones: OpcionSegmento[];
      columnas?: number;
      simple?: boolean;
    }
  | { tipo: "icono"; etiqueta: string; simple?: boolean }
  | { tipo: "fuente"; etiqueta: string; opciones: OpcionCampo[]; simple?: boolean }
  | { tipo: "siNo"; etiqueta: string; simple?: boolean }
  | { tipo: "foto"; etiqueta: string; simple?: boolean }
  | { tipo: "lista"; etiqueta: string; campos: Record<string, Campo>; nuevo: Record<string, unknown>; resumen: (i: Record<string, unknown>) => string; simple?: boolean }
  | { tipo: "grupo"; etiqueta: string; campos: Record<string, Campo>; simple?: boolean }
  | { tipo: "nota"; etiqueta: string; texto: string }
  | { tipo: "enlace"; etiqueta: string; ayuda?: string; simple?: boolean }
  | { tipo: "codigo"; etiqueta: string; ayuda?: string; simple?: boolean; filas?: number }
  | { tipo: "contextoHtml"; etiqueta: string; simple?: boolean };

export interface OpcionCampo {
  valor: string;
  texto: string;
}

/** Opcion de un control segmentado (estilo Auto Layout de Figma). */
export interface OpcionSegmento {
  valor: string;
  texto: string;
  /** Nombre corto bajo el icono; si falta, se usa texto. */
  label?: string;
  icono?: LucideIcon;
}

export interface PropsDeRender {
  props: Record<string, any>;
  tienda: Storefront;
  sitio?: SitioGuardado;
  /** En el editor se limita la vista previa del iframe HTML. */
  vista?: "editor" | "tienda";
  /** Pintado dentro de un Contenedor: menos aire y ancho completo. */
  anidado?: boolean;
}

export interface DefinicionBloque {
  tipo: string;
  nombre: string;
  descripcion: string;
  categoria: string;
  icono: LucideIcon;
  campos: Record<string, Campo>;
  porDefecto: Record<string, unknown>;
  Render: (p: PropsDeRender) => React.ReactNode;
}

export interface Categoria {
  clave: string;
  titulo: string;
}

export type { Estilo };
