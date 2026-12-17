"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, LogIn, LogOut, KeyRound, ShieldAlert, MailWarning } from "lucide-react";

import { cn } from "@/lib/utils";
import { ACCION_LABEL, describir, fallo, fechaDeEvento, resultado } from "@/lib/access-log";
import type { PlatformAuthEvent, PlatformAuthEventPage } from "@/types";

/**
 * El registro de accesos, en filas que se leen.
 *
 * Misma forma que la tabla de auditoria -es la pantalla de al lado y dos
 * maquetaciones distintas se leerian como un error- pero con otros datos: aqui
 * lo que importa es el correo, si entro o no, desde donde y con que
 * dispositivo. No hay panel de detalle porque no hay nada mas que contar: la
 * fila ya trae el evento entero.
 *
 * La paginacion son enlaces con la pagina en la URL y no estado del navegador:
 * el servidor trae solo las filas de esa pagina, y volver atras o compartir el
 * enlace lleva al mismo sitio.
 *
 * <b>Sirve a las dos bitacoras de accesos</b>: la del negocio
 * (/ajustes/registro) y la de plataforma (/superadmin/accesos). Por eso pide
 * {@code PlatformAuthEventPage}, que es lo que las dos comparten: una pagina
 * del negocio encaja porque solo anade `userId` y `actors`, que esta tabla no
 * lee. Dos tablas identicas para dos endpoints habrian sido dos sitios donde
 * arreglar el mismo detalle.
 */
export function AccessLogTable({ pagina }: { pagina: PlatformAuthEventPage }) {
  return (
    <div className="space-y-3">
      <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
        {pagina.items.map((e) => (
          <Fila key={e.id} evento={e} />
        ))}
      </div>

      <Paginacion pagina={pagina} />
    </div>
  );
}

function Fila({ evento }: { evento: PlatformAuthEvent }) {
  const malo = fallo(evento);

  return (
    <div className="flex items-start gap-3 px-4 py-3">
      <span
        className={cn(
          "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg border border-border",
          malo ? "bg-red-500/10 text-red-700" : "bg-muted text-muted-foreground",
        )}
        aria-hidden
      >
        <IconoDeAccion evento={evento} />
      </span>

      <div className="min-w-0 flex-1">
        <p className="text-[13px] leading-relaxed">{describir(evento)}</p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-subtle">
          <span>{fechaDeEvento(evento.occurredAt)}</span>
          <span aria-hidden>·</span>
          <span>{ACCION_LABEL[evento.action]}</span>
          {evento.ip && (
            <>
              <span aria-hidden>·</span>
              <span className="font-mono">{evento.ip}</span>
            </>
          )}
          {evento.userAgent && (
            <>
              <span aria-hidden>·</span>
              {/* El User-Agent entero ocupa mas que la fila. Se recorta a la
                  vista y queda completo en el title, que es donde alguien
                  investigando de verdad va a mirar. */}
              <span className="max-w-[18rem] truncate" title={evento.userAgent}>
                {evento.userAgent}
              </span>
            </>
          )}
        </p>
      </div>

      <span
        className={cn(
          "mt-0.5 shrink-0 rounded-md px-2 py-0.5 text-[11px] font-medium",
          malo ? "bg-red-500/10 text-red-700" : "bg-muted text-muted-foreground",
        )}
      >
        {resultado(evento)}
      </span>
    </div>
  );
}

/**
 * Un icono por clase de evento.
 *
 * Es lo que deja barrer la lista con la vista y ver de un vistazo una racha de
 * intentos fallidos sin leer cada frase, que es justo para lo que sirve esta
 * pantalla.
 */
function IconoDeAccion({ evento }: { evento: PlatformAuthEvent }) {
  switch (evento.action) {
    case "LOGIN_FAILED":
      return <ShieldAlert className="size-3.5" />;
    case "LOGIN_SUCCEEDED":
      return <LogIn className="size-3.5" />;
    case "LOGOUT":
      return <LogOut className="size-3.5" />;
    case "INVITATION_EXPIRED":
      return <MailWarning className="size-3.5" />;
    default:
      return <KeyRound className="size-3.5" />;
  }
}

/**
 * "Mostrando 1-25 de 4.821", con paso de pagina.
 *
 * La pagina va en la URL, junto al resto de filtros: pulsar Siguiente vuelve a
 * pedir al servidor sin perder lo que ya estaba puesto -en el negocio, tambien
 * la pestana-.
 *
 * El destino sale de {@code usePathname} y no de una ruta escrita aqui: la
 * misma tabla pinta dos pantallas, y una ruta fija habria mandado a la de
 * plataforma al registro del negocio al pasar de pagina.
 */
function Paginacion({ pagina }: { pagina: PlatformAuthEventPage }) {
  const router = useRouter();
  const params = useSearchParams();
  const pathname = usePathname();

  const paginas = Math.max(1, Math.ceil(pagina.total / pagina.size));
  const desde = pagina.total === 0 ? 0 : pagina.page * pagina.size + 1;
  const hasta = Math.min((pagina.page + 1) * pagina.size, pagina.total);

  function ir(destino: number) {
    const siguiente = new URLSearchParams(params.toString());
    if (destino === 0) siguiente.delete("page");
    else siguiente.set("page", String(destino));
    router.push(`${pathname}?${siguiente}`, { scroll: false });
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-1">
      <p className="text-[12px] text-subtle">
        Mostrando {desde.toLocaleString("es-CO")}-{hasta.toLocaleString("es-CO")} de{" "}
        {pagina.total.toLocaleString("es-CO")}
      </p>

      {paginas > 1 && (
        <div className="flex items-center gap-1">
          <Paso
            etiqueta="Anterior"
            icono={ChevronLeft}
            disabled={pagina.page === 0}
            onClick={() => ir(pagina.page - 1)}
          />
          <span className="px-2 text-[12px] text-muted-foreground">
            Pagina {(pagina.page + 1).toLocaleString("es-CO")} de{" "}
            {paginas.toLocaleString("es-CO")}
          </span>
          <Paso
            etiqueta="Siguiente"
            icono={ChevronRight}
            disabled={pagina.page + 1 >= paginas}
            onClick={() => ir(pagina.page + 1)}
          />
        </div>
      )}
    </div>
  );
}

function Paso({
  etiqueta,
  icono: Icono,
  disabled,
  onClick,
}: {
  etiqueta: string;
  icono: typeof ChevronLeft;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={etiqueta}
      className="flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-[13px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
    >
      <Icono className="size-3.5" aria-hidden />
      <span className="hidden sm:inline">{etiqueta}</span>
    </button>
  );
}
