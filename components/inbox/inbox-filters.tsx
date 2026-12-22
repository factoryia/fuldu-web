import Link from "next/link";
import { Fragment } from "react";

import { ScrollRow } from "@/components/ui/scroll-row";
import { inboxListHref, PRUEBAS, type InboxEstado } from "@/lib/inbox-nav";
import { cn } from "@/lib/utils";
import type { Conversation, Tag } from "@/types";

/**
 * Los filtros de la bandeja: "Todos", y lo que el negocio decida.
 *
 * <h3>Por que ya no hay cuatro botones fijos</h3>
 *
 * Habia "Sin leer", "Sin asignar" y "Asignadas", y las tres contestaban
 * preguntas del sistema -si alguien abrio el hilo, si tiene dueno- y no del
 * negocio. Ahora los filtros son ETIQUETAS: cada empresa marca en Seguimiento
 * cuales quiere tener a mano ("Lead caliente", "Cliente potencial") y esas son
 * las que salen aqui, junto a "Todos", que es el unico fijo.
 *
 * <h3>Lo que viaja en la URL</h3>
 *
 * El id de la etiqueta, no su nombre: renombrar "Lead caliente" no puede
 * romper un enlace guardado, y es el mismo criterio que sigue `?numero=` con
 * el canal. Por comodidad se acepta TAMBIEN el nombre en forma de slug al
 * leer -`?filtro=lead-caliente` encuentra su etiqueta- pero los enlaces que
 * se pintan llevan el id.
 *
 * "Todos" no escribe parametro: `/inbox` a secas es la bandeja entera, como
 * siempre.
 *
 * <h3>La etiqueta filtra DENTRO de lo que se este mirando</h3>
 *
 * Esta barra es un solo eje -que etiqueta- y no dice si se miran los hilos
 * abiertos o los archivados: eso lo dice `?estado=`, que es de donde sale el
 * {@link InboxEstado} que recibe. Los enlaces conservan ese estado, igual que
 * ya conservaban el canal, el numero y la busqueda, asi que pulsar "Lead
 * caliente" desde Archivados da los ARCHIVADOS de esa etiqueta y no devuelve a
 * la bandeja. Antes los dos ejes compartian `?filtro=` y por eso se pisaban.
 *
 * Van como enlaces y no como botones: el filtro viaja en la URL, asi que el
 * resultado se puede compartir, sobrevive a un refresco y funciona sin
 * JavaScript.
 */

/** Que etiqueta se esta mirando. */
export type InboxFilter =
  | { tipo: "todas" }
  | { tipo: "etiqueta"; id: string; nombre: string };

/** El filtro por defecto: sin recortar por etiqueta. */
export const TODAS: InboxFilter = { tipo: "todas" };

/** El valor con el que el filtro viaja en `?filtro=`. */
export function valorDeFiltro(filtro: InboxFilter): string {
  return filtro.tipo === "etiqueta" ? filtro.id : filtro.tipo;
}

/**
 * El nombre de una etiqueta escrito como se escribe en una URL.
 *
 * Mismo criterio que usa el servidor para comparar nombres de etiqueta: sin
 * tildes, en minusculas y con un solo separador entre palabras. Solo sirve
 * para RECONOCER un `?filtro=` escrito a mano o heredado; lo que se pinta en
 * los enlaces es el id.
 */
export function slugDeEtiqueta(nombre: string): string {
  return nombre
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Que etiqueta pide la URL, con las que este negocio ofrece.
 *
 * Todo lo que no se reconozca cae a "Todos", sin error y sin pantalla vacia:
 * un `?filtro=` inventado, uno de los tres filtros que se quitaron, el
 * `?filtro=archivadas` de cuando el estado compartia este parametro, una
 * etiqueta borrada, una que el dueno saco de la barra, o el id de la etiqueta
 * de otra empresa -que no esta en esta lista, porque el servidor solo manda
 * las del negocio de la sesion-. Caer a "Todos" es lo unico honesto que se
 * puede ensenar: lo que se este mirando sin recortar, que es lo que la URL ya
 * no sabe recortar.
 */
export function resolverFiltro(
  pedido: string | null | undefined,
  etiquetas: Tag[],
): InboxFilter {
  if (!pedido || pedido === "todas") return TODAS;

  const porId = etiquetas.find((t) => t.id === pedido);
  if (porId) return { tipo: "etiqueta", id: porId.id, nombre: porId.name };

  const slug = slugDeEtiqueta(pedido);
  const porNombre = etiquetas.find((t) => slugDeEtiqueta(t.name) === slug);
  if (porNombre) return { tipo: "etiqueta", id: porNombre.id, nombre: porNombre.name };

  return TODAS;
}

/**
 * Si el hilo entra en lo que se esta mirando.
 *
 * Son las dos preguntas, y hacen falta las dos: el ESTADO -bandeja o
 * archivados- y la ETIQUETA. Cruzarlas aqui, en un unico sitio, es lo que hace
 * que "Archivados + Lead caliente" exista de verdad y no sea la bandeja
 * abierta disfrazada.
 *
 * Los hilos de una etiqueta y los de cada estado los elige el SERVIDOR -su
 * pagina y su cursor son de ese filtro-, asi que esto no es el filtro: es la
 * segunda reja. El estado y la etiqueta se vuelven a comprobar por si la lista
 * que hay en pantalla es de otro momento -un hilo que se archivo despues de
 * cargarla-: mas vale una fila de menos que una que no pertenece al filtro.
 *
 * Hay un tercer estado, DEACTIVATED, que no cae en ninguna rama: es un hilo
 * abandonado que el servidor escondio y no va ni en la bandeja ni en
 * Archivados. Las consultas del servidor ya lo excluyen, asi que aqui no
 * deberia llegar ninguno; que ademas no encaje en ningun caso es la segunda
 * reja, por si la lista en pantalla se cargo antes del barrido. Se apoya en
 * comparaciones por igualdad -no en "distinto de RESOLVED"- justamente para
 * que un estado nuevo se caiga fuera solo.
 */
export function matchesFilter(
  c: Conversation,
  filtro: InboxFilter,
  estado: InboxEstado = "abiertas",
) {
  const enEstado = estado === "archivadas" ? c.status === "RESOLVED" : c.status === "OPEN";
  if (!enEstado) return false;
  return filtro.tipo === "etiqueta" ? c.tags.some((t) => t.id === filtro.id) : true;
}

const PASTILLA =
  "flex h-[27px] shrink-0 items-center gap-1.5 rounded-full px-[11px] text-xs font-semibold transition-colors";
const PASTILLA_ELEGIDA = "bg-[#3988e5] text-white";
const PASTILLA_SUELTA = "bg-foreground/[0.06] text-foreground hover:bg-foreground/10";

export function InboxFilters({
  active,
  estado = "abiertas",
  etiquetas,
  total,
  query,
  canal,
  numero,
  noLeidos,
  pruebas = false,
}: {
  active: InboxFilter;
  /** Bandeja o archivados. Los enlaces de la barra no lo cambian. */
  estado?: InboxEstado;
  /** Las etiquetas que este negocio ofrece como filtro. Vacio: solo "Todos". */
  etiquetas: Tag[];
  /** Cuantas conversaciones hay sin recortar por etiqueta. La insignia de "Todos". */
  total?: number;
  query?: string;
  canal?: string;
  /** El canal concreto, cuando el negocio tiene varios numeros. */
  numero?: string;
  /** El filtro "No leídos": vive en la pantalla porque el servidor no lo tiene. */
  noLeidos?: { activo: boolean; cuantos: number; cambiar: (activo: boolean) => void };
  /** Se miran los chats de prueba: los enlaces siguen dentro de esa lista. */
  pruebas?: boolean;
}) {
  const opciones: { filtro: InboxFilter; label: string; color?: string }[] = [
    { filtro: TODAS, label: "Todos" },
    ...etiquetas.map((t) => ({
      filtro: { tipo: "etiqueta", id: t.id, nombre: t.name } as InboxFilter,
      label: t.name,
      color: t.color,
    })),
  ];

  // La fila se recorre con flechas cuando no cabe; ScrollRow es solo la
  // presentacion, los enlaces y la URL son los mismos de siempre.
  return (
    <ScrollRow label="Filtros de la bandeja" activo={valorDeFiltro(active)}>
      {opciones.map(({ filtro, label, color }) => {
        const valor = valorDeFiltro(filtro);
        // Solo cambia la etiqueta: el estado, el canal, el numero y la
        // busqueda son de quien los puso y viajan intactos.
        const href = inboxListHref({
          estado: estado === "archivadas" ? estado : undefined,
          filtro: filtro.tipo === "todas" ? undefined : valor,
          canal,
          numero,
          q: query,
          pruebas: pruebas ? PRUEBAS : undefined,
        });

        const seleccionado = valor === valorDeFiltro(active) && !noLeidos?.activo;

        return (
          <Fragment key={valor}>
          <Link
            href={href}
            onClick={() => noLeidos?.cambiar(false)}
            aria-current={seleccionado ? "true" : undefined}
            className={cn(PASTILLA, seleccionado ? PASTILLA_ELEGIDA : PASTILLA_SUELTA)}
          >
            {color && (
              <span
                className="size-2 shrink-0 rounded-full"
                style={{ backgroundColor: color }}
                aria-hidden
              />
            )}
            {label}
            {/* Solo "Todos" lleva numero: es el unico que el servidor cuenta. */}
            {filtro.tipo === "todas" && (total ?? 0) > 0 && (
              <span className={cn("tabular-nums", "opacity-65")}>
                {total}
              </span>
            )}
          </Link>
          {filtro.tipo === "todas" && noLeidos && (
            <button
              type="button"
              aria-pressed={noLeidos.activo}
              onClick={() => noLeidos.cambiar(!noLeidos.activo)}
              className={cn(PASTILLA, noLeidos.activo ? PASTILLA_ELEGIDA : PASTILLA_SUELTA)}
            >
              No leídos
              {noLeidos.cuantos > 0 && <span className="tabular-nums opacity-65">{noLeidos.cuantos}</span>}
            </button>
          )}
          </Fragment>
        );
      })}
    </ScrollRow>
  );
}
