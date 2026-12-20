"use client";

import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

/**
 * Reparte las dos columnas de la bandeja segun el ancho de la pantalla.
 *
 * En escritorio conviven: la lista a la izquierda y el hilo a la derecha. En un
 * telefono no caben dos columnas, asi que se ve solo una -la lista mientras no
 * hay conversacion abierta, el hilo en cuanto se abre alguna-, que es el patron
 * de cualquier aplicacion de mensajeria.
 *
 * La navegacion no cambia: cada conversacion sigue siendo la ruta
 * `/inbox/{id}`. Lo unico que decide este componente es cual de las dos
 * columnas ocupa la pantalla cuando solo cabe una.
 *
 * Es cliente por el mismo motivo que `ConversationRow`: un layout de servidor
 * no ve los parametros de su ruta hija, asi que hay que leer la ruta. Y va en
 * el layout, no en la pagina, porque la pagina solo es una de las dos columnas
 * y no puede esconder a la otra.
 *
 * Las dos se ocultan con CSS y ninguna se desmonta: asi la lista conserva su
 * scroll y su estado al volver del hilo, igual que en escritorio.
 */
export function InboxShell({
  list,
  thread,
}: {
  list: React.ReactNode;
  thread: React.ReactNode;
}) {
  const abierta = usePathname().startsWith("/inbox/");

  return (
    <div data-inbox className="flex min-h-0 flex-1">
      <aside
        className={cn(
          "flex min-h-0 w-full shrink-0 flex-col border-r border-border md:w-[292px] xl:w-[320px]",
          abierta ? "hidden md:flex" : "flex",
        )}
      >
        {list}
      </aside>

      <section
        className={cn(
          "flex min-h-0 min-w-0 flex-1 flex-col",
          abierta ? "flex" : "hidden md:flex",
        )}
      >
        {thread}
      </section>
    </div>
  );
}
