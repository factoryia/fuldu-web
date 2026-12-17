import Link from "next/link";

import { cn } from "@/lib/utils";

/**
 * Las secciones de /plantillas: la lista de plantillas, el seguimiento
 * automatico, su historial de envios y la segmentacion de chats.
 *
 * <b>Enlaces y no estado del navegador</b>, por lo mismo que en la ficha de un
 * negocio: cada seccion pide al servidor solo lo suyo. El historial lleva
 * telefonos de clientes y no tiene por que salir del servidor mientras se
 * mira la lista de plantillas. Ademas la seccion vive en la URL: sobrevive a
 * recargar y el boton de atras hace lo que se espera.
 *
 * Es navegacion entre paginas, no un tablist: por eso `nav` y `aria-current`.
 * En el telefono van los nombres cortos; con cuatro o cinco, la fila se desplaza
 * de lado en vez de empujar la pagina entera. Por eso la linea de abajo es una
 * sombra interior y no un borde: con el desplazamiento, la pestana activa ya no
 * puede montarse 1 px sobre el borde sin que aparezca una barra vertical.
 */
export function PlantillasTabs({ activa, vistas }: { activa: Vista; vistas: Vista[] }) {
  return (
    <nav
      className="mb-6 flex gap-1 overflow-x-auto overflow-y-hidden scrollbar-none shadow-[inset_0_-1px_0_var(--border)]"
      aria-label="Secciones de plantillas"
    >
      {PESTANAS.filter((p) => vistas.includes(p.id)).map((p) => (
        <Link
          key={p.id}
          href={rutaDe(p.id)}
          aria-current={activa === p.id ? "page" : undefined}
          className={cn(
            "relative whitespace-nowrap px-3 pb-2.5 pt-1 text-sm font-medium transition-colors",
            activa === p.id
              ? "text-foreground after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-foreground"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          <span className="sm:hidden">{p.corto}</span>
          <span className="hidden sm:inline">{p.label}</span>
        </Link>
      ))}
    </nav>
  );
}

export type Vista = "plantillas" | "seguimiento" | "historial" | "listas" | "segmentacion" | "envios";

const PESTANAS: { id: Vista; label: string; corto: string }[] = [
  { id: "plantillas", label: "Plantillas", corto: "Plantillas" },
  { id: "seguimiento", label: "Seguimiento automatico", corto: "Seguimiento" },
  { id: "historial", label: "Historial de envios", corto: "Historial" },
  { id: "listas", label: "Listas de difusión", corto: "Listas" },
  { id: "segmentacion", label: "Segmentar chats", corto: "Segmentar" },
  { id: "envios", label: "Envios segmentados", corto: "Envios" },
];

export function rutaDe(vista: Vista): string {
  return vista === "plantillas" ? "/plantillas" : `/plantillas?vista=${vista}`;
}

/**
 * Las secciones que ve esta persona en este negocio.
 *
 * El seguimiento y su historial, solo si el negocio tiene el seguimiento
 * automatico de Crea Patrimonio (`estado.available`, que el backend decide con
 * `app.skandia.business-ids`). Es la regla de 197e0ed6 y no cambia con la
 * segmentacion. Un backend sin SKANDIA_BUSINESS_IDS -el local, si no se le
 * pone- no reconoce a MvL y por eso no le ofrece esas dos: es configuracion
 * del entorno, no algo que la pantalla deba tapar.
 *
 * La segmentacion de chats y los envios segmentados (sus campanas) van aparte:
 * no dependen del cotizador ni del estado del seguimiento, y no quitan ni
 * anaden ninguna de las otras.
 *
 * El historial, la segmentacion y los envios, solo para quien gestiona
 * plantillas (listan contactos de clientes, y el backend tambien lo exige: esto
 * es para no ofrecer lo que no se puede abrir).
 *
 * @param seguimiento si el negocio tiene el seguimiento automatico.
 */
export function vistasDisponibles(
  seguimiento: boolean,
  puede: boolean | { historial: boolean; listas: boolean; segmentacion: boolean; envios: boolean },
): Vista[] {
  // Desde permisos v2 cada pestana tiene su permiso: el historial del seguimiento es
  // de la automatizacion, las listas de LISTAS_DIFUSION y la segmentacion y
  // los envios de ENVIOS_MASIVOS. Un booleano es "todas o ninguna".
  const p = typeof puede === "boolean"
    ? { historial: puede, listas: puede, segmentacion: puede, envios: puede }
    : puede;
  const vistas: Vista[] = ["plantillas"];
  if (seguimiento) vistas.push("seguimiento");
  if (seguimiento && p.historial) vistas.push("historial");
  // Las listas de difusion (la base de clientes importada) van con la
  // segmentacion y los envios: son con quien se hace una campana.
  if (p.listas) vistas.push("listas");
  if (p.segmentacion) vistas.push("segmentacion");
  if (p.envios) vistas.push("envios");
  return vistas;
}

/** La seccion pedida, o la lista de plantillas si no existe o no esta disponible. */
export function vistaDe(valor: string | undefined, disponibles: Vista[]): Vista {
  return disponibles.includes(valor as Vista) ? (valor as Vista) : "plantillas";
}
