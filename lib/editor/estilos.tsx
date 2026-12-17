import type React from "react";

/**
 * Los controles que lleva TODO bloque: fondo, aire, ancho y alineacion.
 *
 * <h3>Por que viven aqui y no en cada bloque</h3>
 *
 * Es lo unico que separa un editor que se siente completo de uno que se
 * siente a medias. En WordPress cada bloque trae color, espaciado y
 * alineacion en la columna derecha; el nuestro traia "Mostrar logo: Si/No".
 * La diferencia no eran doscientos bloques: era esto.
 *
 * Escrito una vez y reutilizado, anadir un control nuevo lo reciben todos los
 * bloques a la vez. Copiado bloque a bloque, en dos meses hay siete formas
 * distintas de poner un fondo y ninguna se puede cambiar de golpe.
 *
 * <h3>Opciones cerradas, no un selector de color</h3>
 *
 * El fondo se elige entre cuatro, y las cuatro salen de los colores que el
 * negocio ya escogio. Un selector libre deja elegir gris sobre gris: el dueno
 * se lleva una pagina ilegible y la culpa se la lleva mezzi. Aqui cualquier
 * combinacion que pueda armar se lee.
 */

export type EstiloFondo = "NINGUNO" | "SUAVE" | "ACENTO" | "OSCURO";
export type EstiloEspacio = "NINGUNO" | "COMPACTO" | "NORMAL" | "AMPLIO";
export type EstiloAireLados = "NINGUNO" | "COMPACTO" | "NORMAL" | "AMPLIO" | "EXTRA";
export type EstiloAncho = "ANGOSTO" | "CONTENIDO" | "COMPLETO";
export type EstiloAlineacion = "IZQUIERDA" | "CENTRO";

export interface Estilo {
  fondo?: EstiloFondo;
  espacio?: EstiloEspacio;
  aireLados?: EstiloAireLados;
  ancho?: EstiloAncho;
  alineacion?: EstiloAlineacion;
}

export const ESTILO_POR_DEFECTO: Required<Estilo> = {
  fondo: "NINGUNO",
  espacio: "NORMAL",
  aireLados: "NORMAL",
  ancho: "CONTENIDO",
  alineacion: "IZQUIERDA",
};

/**
 * Cada fondo trae su juego completo de colores, no solo el de atras.
 *
 * Poner el fondo sin cambiar el resto es el error clasico: el texto gris
 * suave sobre el color de acento queda invisible. Al redefinir --suave,
 * --linea y --tarjeta dentro de la seccion, los bloques de dentro se
 * adaptan solos sin saber nada de esto.
 */
const FONDOS: Record<EstiloFondo, React.CSSProperties> = {
  NINGUNO: {},
  SUAVE: { backgroundColor: "var(--fondo-suave)" },
  ACENTO: {
    backgroundColor: "var(--acento)",
    color: "#ffffff",
    ["--tinta" as string]: "#ffffff",
    ["--suave" as string]: "rgba(255,255,255,.82)",
    ["--linea" as string]: "rgba(255,255,255,.28)",
    ["--tarjeta" as string]: "rgba(255,255,255,.12)",
  },
  OSCURO: {
    backgroundColor: "#0b0d12",
    color: "#f3f4f6",
    ["--tinta" as string]: "#f3f4f6",
    ["--suave" as string]: "#9ca3af",
    ["--linea" as string]: "#2a2f3a",
    ["--tarjeta" as string]: "#141821",
  },
};

const ESPACIOS: Record<EstiloEspacio, string> = {
  NINGUNO: "",
  COMPACTO: "py-4",
  NORMAL: "py-8 sm:py-10",
  AMPLIO: "py-14 sm:py-20",
};

const ANCHOS: Record<EstiloAncho, string> = {
  ANGOSTO: "mx-auto max-w-2xl",
  CONTENIDO: "mx-auto max-w-5xl",
  COMPLETO: "w-full",
};

const AIRE_LADOS: Record<EstiloAireLados, string> = {
  NINGUNO: "px-0",
  COMPACTO: "px-2 sm:px-3",
  NORMAL: "px-4 sm:px-6",
  AMPLIO: "px-6 sm:px-10",
  EXTRA: "px-8 sm:px-16",
};

/** Los campos tal cual los pinta Puck en la columna derecha. */
export const camposEstilo = {
  type: "object" as const,
  label: "Estilo",
  objectFields: {
    fondo: {
      type: "select" as const,
      label: "Fondo",
      options: [
        { label: "Ninguno", value: "NINGUNO" },
        { label: "Suave", value: "SUAVE" },
        { label: "Color de la marca", value: "ACENTO" },
        { label: "Oscuro", value: "OSCURO" },
      ],
    },
    espacio: {
      type: "select" as const,
      label: "Aire arriba y abajo",
      options: [
        { label: "Sin aire", value: "NINGUNO" },
        { label: "Compacto", value: "COMPACTO" },
        { label: "Normal", value: "NORMAL" },
        { label: "Amplio", value: "AMPLIO" },
      ],
    },
    aireLados: {
      type: "select" as const,
      label: "Padding de los lados",
      options: [
        { label: "Sin padding", value: "NINGUNO" },
        { label: "Compacto", value: "COMPACTO" },
        { label: "Normal", value: "NORMAL" },
        { label: "Amplio", value: "AMPLIO" },
        { label: "Muy amplio", value: "EXTRA" },
      ],
    },
    ancho: {
      type: "select" as const,
      label: "Ancho",
      options: [
        { label: "Angosto", value: "ANGOSTO" },
        { label: "Normal", value: "CONTENIDO" },
        { label: "Completo", value: "COMPLETO" },
      ],
    },
    alineacion: {
      type: "radio" as const,
      label: "Alineacion",
      options: [
        { label: "Izquierda", value: "IZQUIERDA" },
        { label: "Centro", value: "CENTRO" },
      ],
    },
  },
};

/**
 * El envoltorio que aplica el estilo. Todo bloque pinta dentro de uno.
 *
 * Tolera que falte el estilo entero o cualquiera de sus campos: los layouts
 * guardados antes de que esto existiera -y los que arma la IA- no lo traen,
 * y tienen que seguir abriendo.
 */
export function Seccion({
  estilo,
  children,
  className = "",
  comoEtiqueta: Etiqueta = "section",
}: {
  estilo?: Estilo;
  children: React.ReactNode;
  className?: string;
  comoEtiqueta?: "section" | "header" | "footer";
}) {
  const e = { ...ESTILO_POR_DEFECTO, ...(estilo ?? {}) };
  const fondo = FONDOS[e.fondo] ?? {};
  const espacio = ESPACIOS[e.espacio] ?? ESPACIOS.NORMAL;
  const ancho = ANCHOS[e.ancho] ?? ANCHOS.CONTENIDO;
  const lados = AIRE_LADOS[e.aireLados] ?? AIRE_LADOS.NORMAL;

  return (
    <Etiqueta style={fondo} className={espacio}>
      <div className={`${ancho} ${lados} ${e.alineacion === "CENTRO" ? "text-center" : ""} ${className}`}>
        {children}
      </div>
    </Etiqueta>
  );
}

/** Centrar el contenido no basta: los bloques en fila tambien tienen que ir al centro. */
export function filaAlineada(estilo?: Estilo) {
  return (estilo?.alineacion ?? ESTILO_POR_DEFECTO.alineacion) === "CENTRO"
    ? "justify-center"
    : "justify-start";
}
