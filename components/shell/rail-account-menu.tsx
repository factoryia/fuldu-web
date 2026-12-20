"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  ChevronsUpDown,
  Headset,
  Moon,
  Settings2,
  Sun,
  type LucideIcon,
} from "lucide-react";

import { applyTheme } from "@/lib/apariencia";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import { LogoutButton } from "@/components/layout/logout-button";

const RUTA_SOPORTE = "/ajustes/soporte";
const RUTA_AVISOS = "/notificaciones";
const RUTA_AJUSTES = "/ajustes";

function enSoporte(pathname: string) {
  return pathname === RUTA_SOPORTE || pathname.startsWith(`${RUTA_SOPORTE}/`);
}

type Enlace = {
  href: string;
  label: string;
  icon: LucideIcon;
  avisos?: number;
};

/**
 * Avatar al pie del rail con el menu de cuenta.
 *
 * Tema, soporte, avisos, ajustes y salir no son pantallas del producto: son
 * de la persona. Cinco iconos fijos al fondo robaban altura a la lista de
 * areas; un solo avatar las guarda detras de un clic y deja aire al rail.
 *
 * Se abre a la derecha y hacia arriba: el disparador esta en la esquina
 * inferior izquierda y un menu hacia abajo quedaria fuera de la ventana.
 */
export function RailAccountMenu({
  name,
  email,
  detalle,
  logoUrl,
  enlaces,
  avisosSinLeer = 0,
  contraido = true,
}: {
  name: string;
  email: string;
  /** Segunda linea del boton: el negocio en el que se esta. */
  detalle?: string;
  /** Logo del negocio: si lo hay, hace de avatar. */
  logoUrl?: string | null;
  /** Soporte / notificaciones / ajustes ya filtrados por permiso. */
  enlaces: readonly Enlace[];
  avisosSinLeer?: number;
  /** Si el sidebar principal esta contraido a solo iconos. */
  contraido?: boolean;
}) {
  const pathname = usePathname();
  const [abierto, setAbierto] = useState(false);
  const caja = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!abierto) return;

    const fuera = (e: MouseEvent) => {
      if (!caja.current?.contains(e.target as Node)) setAbierto(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      setAbierto(false);
    };

    document.addEventListener("mousedown", fuera);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", fuera);
      document.removeEventListener("keydown", escape);
    };
  }, [abierto]);

  // Al cambiar de ruta el menu se cierra solo: si no, el panel se queda
  // abierto encima de la pantalla nueva hasta el siguiente clic fuera.
  useEffect(() => {
    setAbierto(false);
  }, [pathname]);

  const alternarTema = () => {
    const oscuro = document.documentElement.classList.contains("dark");
    applyTheme(oscuro ? "light" : "dark");
  };

  return (
    <div ref={caja} className="relative w-full shrink-0">
      <button
        type="button"
        aria-label="Cuenta"
        aria-haspopup="menu"
        aria-expanded={abierto}
        title={contraido ? name : undefined}
        onClick={() => setAbierto((v) => !v)}
        className={cn(
          "relative flex h-10 w-full items-center gap-2.5 overflow-hidden rounded-xl p-1 text-left transition-colors hover:bg-accent",
          !contraido && "pr-2",
          (abierto || enSoporte(pathname)) && "bg-foreground/[0.07]",
        )}
      >
        <span className="relative flex size-7 shrink-0 items-center justify-center">
          {logoUrl ? (
            // URL firmada que caduca: next/image no aporta aqui.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoUrl} alt="" className="size-7 rounded-full border border-border bg-white object-contain p-px" />
          ) : (
            <Avatar name={name} size={28} />
          )}
          {avisosSinLeer > 0 && (
            <span
              aria-hidden
              className="absolute -right-0.5 -top-0.5 size-2 rounded-full bg-destructive ring-2 ring-card"
            />
          )}
        </span>
        <span
          aria-hidden={contraido || undefined}
          className={cn(
            "min-w-0 flex-1 transition-opacity duration-200 motion-reduce:transition-none",
            contraido && "opacity-0",
          )}
        >
          <span className="block truncate text-xs font-medium leading-tight text-foreground">
            {name}
          </span>
          <span className="block truncate text-[11px] leading-tight text-muted-foreground">
            {detalle ?? email}
          </span>
        </span>
        {!contraido && (
          <ChevronsUpDown className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
        )}
      </button>

      {abierto && (
        <div
          role="menu"
          className="absolute bottom-0 left-[calc(100%+10px)] z-50 w-56 overflow-hidden rounded-xl border border-border bg-popover py-1.5 shadow-md"
        >
          <div className="border-b border-border px-3 py-2.5">
            <p className="truncate text-sm font-medium text-foreground">{name}</p>
            <p className="truncate text-xs text-muted-foreground">{email}</p>
          </div>

          <div className="py-1">
            <button
              type="button"
              role="menuitem"
              onClick={alternarTema}
              className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm text-foreground transition-colors hover:bg-accent"
            >
              <Sun className="size-4 dark:hidden" strokeWidth={1.6} aria-hidden />
              <Moon className="hidden size-4 dark:block" strokeWidth={1.6} aria-hidden />
              Cambiar tema
            </button>

            {enlaces.map(({ href, label, icon: Icon, avisos = 0 }) => {
              const activo =
                href === RUTA_SOPORTE
                  ? enSoporte(pathname)
                  : href === RUTA_AJUSTES
                    ? (pathname.startsWith(RUTA_AJUSTES) ||
                        pathname.startsWith("/integracion")) &&
                      !enSoporte(pathname)
                    : pathname === href || pathname.startsWith(`${href}/`);

              return (
                <Link
                  key={href}
                  href={href}
                  role="menuitem"
                  aria-current={activo ? "page" : undefined}
                  onClick={() => setAbierto(false)}
                  className={cn(
                    "flex w-full items-center gap-2.5 px-3 py-2 text-sm transition-colors hover:bg-accent",
                    activo ? "bg-primary/10 text-primary" : "text-foreground",
                  )}
                >
                  <Icon className="size-4 shrink-0" strokeWidth={1.6} aria-hidden />
                  <span className="min-w-0 flex-1 truncate">{label}</span>
                  {avisos > 0 && (
                    <span className="rounded-md bg-destructive/12 px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-destructive">
                      {avisos > 99 ? "99+" : avisos}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>

          <div className="border-t border-border py-1">
            <LogoutButton label="Cerrar sesion" />
          </div>
        </div>
      )}
    </div>
  );
}

/** Enlaces de cuenta que puede llevar el menu, listos para filtrar. */
export const RAIL_ACCOUNT_LINKS = [
  {
    href: RUTA_SOPORTE,
    label: "Soporte",
    icon: Headset,
    permission: ["GET_SOPORTE"] as const,
  },
  {
    href: RUTA_AVISOS,
    label: "Notificaciones",
    icon: Bell,
  },
  {
    href: RUTA_AJUSTES,
    label: "Ajustes",
    icon: Settings2,
    // Se muestra si puede alguna pantalla de Ajustes y lleva a la primera
    // (icon-rail, con lib/pantallas.ts): no solo a Perfil.
  },
] as const;
