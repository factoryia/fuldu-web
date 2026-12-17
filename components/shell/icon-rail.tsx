"use client";

import { useCallback, useEffect, useId, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  Bot,
  Boxes,
  ClipboardList,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  Warehouse,
  Stethoscope,
  CalendarCheck,
  CalendarDays,
  Images,
  Megaphone,
  MessagesSquare,
  ShoppingBag,
  Ticket,
  Users,
} from "lucide-react";

import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { hasModule, type ProductModule } from "@/lib/modulos";
import { recordarRail } from "@/lib/shell-sidebar";

import { SUPERADMIN_INICIO, SUPERADMIN_NAV, seccionActiva } from "@/lib/superadmin/nav";
import type { Role } from "@/types";
import { esBandeja, esAdmin } from "@/lib/shell";
import { BrandMark } from "@/components/layout/brand-mark";
import { RAIL_ACCOUNT_LINKS, RailAccountMenu } from "./rail-account-menu";
import { TIENDA_GET, primerAjuste, puedeAlguno } from "@/lib/pantallas";

/**
 * Sidebar principal con las areas del producto, contraible a solo iconos.
 *
 * Arranca abierto por defecto (216 px) y se contrae a 56 px con el boton de la
 * cabecera o con Ctrl+B / Cmd+B. La eleccion se recuerda en la cookie
 * `shell-sidebar` para que el primer pintado ya salga con el ancho elegido.
 *
 * Aqui van las pantallas generales: bandeja, asistente, publicaciones, tienda,
 * equipo, agenda, conocimiento, analitica. Lo que se usa DENTRO de un chat
 * (plantillas, agentes, notas) vive en el sidebar secundario, no aqui.
 *
 * Inicio vive en la marca de arriba. Tema, soporte, avisos, ajustes y salir
 * viven en la cuenta de abajo.
 */
// `soon` marca lo que todavia no tiene pantalla: se pinta apagado y no se
// puede pulsar, en vez de llevar a un 404.
const ARRIBA = [
  { href: "/inbox", label: "Bandeja", icon: MessagesSquare },
  { href: "/asistente", label: "Asistente", icon: Bot },
  { href: "/publicaciones", label: "Publicaciones", icon: Images, permission: ["GET_PUBLICACIONES"] as const },
  { href: "/admin", label: "Tienda", icon: ShoppingBag, module: "CATALOG" as const, permission: TIENDA_GET },
  // Reservas vivia solo en el menu movil: se encendia el modulo y en
  // escritorio no aparecia por ningun lado. El rail es donde estan los
  // demas modulos -Tienda, Agenda-, asi que es donde tiene que estar.
  { href: "/reservas", label: "Reservas", icon: CalendarCheck, module: "RESERVATIONS" as const, permission: ["GET_RESERVAS"] as const },
  { href: "/eventos", label: "Eventos", icon: Ticket, module: "EVENTS" as const, permission: ["GET_EVENTOS"] as const },
  { href: "/campanas", label: "Campañas", icon: Megaphone, module: "CAMPAIGNS" as const, permission: ["GET_CAMPANAS"] as const },
  { href: "/stock", label: "Stock", icon: Boxes, module: "SUPPLY" as const, permission: ["GET_LIMITES_STOCK"] as const },
  { href: "/abastecimiento", label: "Abastecimiento", icon: ClipboardList, module: "SUPPLY" as const, permission: ["GET_ABASTECIMIENTO"] as const },
  { href: "/control", label: "Control", icon: ShieldCheck, module: "SUPPLY" as const, permission: ["GET_PEDIDOS_ABASTECIMIENTO"] as const },
  { href: "/bodega", label: "Bodega", icon: Warehouse, module: "SUPPLY" as const, permission: ["GET_PEDIDOS_ABASTECIMIENTO"] as const },
  { href: "/profesiogramas", label: "Profesiogramas", icon: Stethoscope, module: "PROFESIOGRAMAS" as const, permission: ["GET_PROFESIOGRAMAS", "PUT_PROFESIOGRAMAS"] as const },
  { href: "/equipo", label: "Equipo", icon: Users, permission: ["GET_EQUIPO"] as const },
  { href: "/agenda", label: "Agenda", icon: CalendarDays, module: "AGENDA" as const, permission: ["GET_AGENDA"] as const },
  { href: "/conocimiento", label: "Conocimiento", icon: BookOpen, permission: ["GET_CONOCIMIENTO"] as const },
  { href: "/analitica", label: "Analítica", icon: BarChart3, permission: ["GET_ANALITICA"] as const },
] as const;

const BOTON =
  "flex h-9 w-full items-center gap-2.5 overflow-hidden rounded-lg px-[9px] text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground";

/** Tamano y trazo del rail: mas chicos y finos que el contenido del sidebar. */
const ICONO = "size-[18px] shrink-0";
const TRAZO = 1.5;

export function IconRail({
  modules = [],
  logoUrl,
  brandName = "Inicio",
  role,
  permissions = [],
  avisosSinLeer = 0,
  userName,
  userEmail,
  contraidoInicial = false,
}: {
  modules?: readonly ProductModule[];
  logoUrl?: string | null;
  brandName?: string;
  role?: Role;
  permissions?: readonly string[];
  /** Cuantos avisos sin leer tiene quien esta dentro. Cero = sin punto. */
  avisosSinLeer?: number;
  userName: string;
  userEmail: string;
  /** Lo que dice la cookie, leida en el layout. Por defecto abierto (false). */
  contraidoInicial?: boolean;
}) {
  const pathname = usePathname();
  const [contraido, setContraido] = useState(contraidoInicial);
  const navId = useId();

  const alternar = useCallback(() => {
    setContraido((actual) => {
      const nuevo = !actual;
      recordarRail(nuevo);
      return nuevo;
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.repeat) return;
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return;
      if (e.key.toLowerCase() !== "b") return;
      // En un editor enriquecido (contentEditable), Ctrl+B aplica negrita.
      if (e.target instanceof HTMLElement && e.target.isContentEditable) return;
      e.preventDefault();
      alternar();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [alternar]);

  /**
   * Quien administra la plataforma no usa el rail del cliente.
   *
   * Sin esta rama lo recibia entero, y no por un fallo del filtro sino por como
   * funciona: {@code hasPermission} deja pasar todo lo que no sea un asesor, asi
   * que el super admin cumplia el permiso de Equipo, Conocimiento, Analitica y
   * Ajustes. Le ofrecia siete pantallas de un negocio que no tiene -y Ajustes
   * ademas le abria el sidebar de cliente- y ninguna de las tres suyas.
   */
  const superAdmin = role === "SUPER_ADMIN";

  const arriba: readonly { href: string; label: string; icon: LucideIcon }[] = superAdmin
    ? SUPERADMIN_NAV
    : ARRIBA.filter((i) => {
        if ("module" in i && !hasModule(modules, i.module)) return false;
        // Cada fila con los GET que la abren: alcanza con uno (Tienda tiene
        // nueve secciones y cualquiera de ellas da entrada a /admin).
        if ("permission" in i && !puedeAlguno(role, permissions, i.permission)) return false;
        return true;
      });

  // Soporte, notificaciones y ajustes son del negocio. Un super admin no tiene
  // ninguno: su menu de cuenta solo ofrece tema y salir.
  const enlacesCuenta = superAdmin
    ? []
    : RAIL_ACCOUNT_LINKS.filter((i) => {
        if (i.href === "/ajustes") return primerAjuste(role, permissions) !== null;
        if ("permission" in i && !puedeAlguno(role, permissions, i.permission)) return false;
        return true;
      }).map((i) => ({
        href: i.href === "/ajustes" ? (primerAjuste(role, permissions) ?? i.href) : i.href,
        label: i.label,
        icon: i.icon,
        avisos: i.href === "/notificaciones" ? avisosSinLeer : 0,
      }));

  // La marca es el boton de "a mi inicio", y el inicio de un super admin es
  // Plataforma: /inicio es el tablero de un negocio y el no tiene ninguno.
  const inicio = superAdmin ? SUPERADMIN_INICIO : "/inicio";

  // El aro solo lo lleva el cliente. Plataforma ya tiene su propio icono en la
  // lista de arriba, y encender los dos a la vez haria que el rail dejara de
  // decir donde estas.
  const enInicio = !superAdmin && pathname.startsWith("/inicio");

  const item = ({
    href,
    label,
    icon: Icon,
    soon,
  }: {
    href: string;
    label: string;
    icon: LucideIcon;
    soon?: boolean;
    module?: ProductModule;
  }) => {
    const activo = superAdmin
      ? // Las tres secciones del super admin no se solapan entre si, asi que
        // basta la regla comun. Se llama a la compartida y no se reescribe
        // aqui para que el rail y el menu de movil no puedan encender
        // secciones distintas.
        seccionActiva(pathname, href)
      : href === "/inbox"
        ? esBandeja(pathname)
        : href === "/admin"
          ? esAdmin(pathname)
          : pathname === href || pathname.startsWith(`${href}/`);

    const texto = (
      <span
        className={cn(
          "min-w-0 truncate transition-opacity duration-200 motion-reduce:transition-none",
          contraido && "opacity-0",
        )}
      >
        {label}
      </span>
    );

    if (soon) {
      return (
        <RailTip key={href} label={`${label} (pronto)`} mostrar={contraido}>
          <span
            aria-label={`${label}, proximamente`}
            aria-disabled="true"
            className={cn(BOTON, "cursor-default text-subtle opacity-50 hover:bg-transparent hover:text-subtle")}
          >
            <Icon className={ICONO} strokeWidth={TRAZO} aria-hidden />
            {texto}
          </span>
        </RailTip>
      );
    }

    return (
      <RailTip key={href} label={label} mostrar={contraido}>
        <Link
          href={href}
          aria-current={activo ? "page" : undefined}
          className={cn(
            BOTON,
            "relative",
            activo && "bg-primary/10 font-medium text-primary hover:bg-primary/10 hover:text-primary",
          )}
        >
          <Icon
            className={ICONO}
            strokeWidth={TRAZO}
            fill={activo ? "currentColor" : "none"}
            fillOpacity={activo ? 0.12 : 0}
            aria-hidden
          />
          {texto}
        </Link>
      </RailTip>
    );
  };

  // z-30 y no z-20: en /admin el sidebar de Tienda va despues en el DOM con
  // z-20 (para sus propios tooltips) y, a igual z-index, tapaba el menu de
  // cuenta y los tooltips que salen del rail hacia la derecha.
  return (
    <nav
      aria-label="Navegacion principal"
      data-contraido={contraido ? "" : undefined}
      className={cn(
        "relative z-30 hidden h-full min-h-0 shrink-0 flex-col overflow-visible border-r border-border bg-card px-2.5 py-3 transition-[width,min-width] duration-200 ease-out motion-reduce:transition-none lg:flex",
        contraido ? "w-[56px] min-w-[56px]" : "w-[216px] min-w-[216px]",
      )}
    >
      <div
        className={cn(
          "flex shrink-0 items-center",
          contraido ? "mb-3 flex-col gap-2" : "mb-4 justify-between gap-2",
        )}
      >
        <RailTip label="Inicio" mostrar={contraido} className={cn(!contraido && "min-w-0 flex-1")}>
          <Link
            href={inicio}
            aria-label={contraido ? "Inicio" : undefined}
            aria-current={enInicio ? "page" : undefined}
            className={cn(
              "flex min-w-0 items-center gap-2.5 overflow-hidden rounded-xl transition-colors",
              !contraido && "w-full pr-1.5 hover:bg-accent/60",
              enInicio && logoUrl && contraido && "ring-2 ring-border",
              enInicio && !contraido && "bg-primary/10 text-primary hover:bg-primary/10",
            )}
          >
            <BrandMark logoUrl={logoUrl} name={brandName} size="md" showName={false} />
            {!contraido && (
              <span className="min-w-0 truncate text-sm font-semibold tracking-tight text-foreground">
                {brandName}
              </span>
            )}
          </Link>
        </RailTip>

        <RailTip label={contraido ? "Expandir menú (Ctrl+B)" : "Contraer menú (Ctrl+B)"}>
          <button
            type="button"
            onClick={alternar}
            aria-expanded={!contraido}
            aria-controls={navId}
            aria-label={contraido ? "Expandir menú" : "Contraer menú"}
            className={cn(
              "flex shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
              contraido ? "size-9" : "size-8",
            )}
          >
            {contraido ? (
              <PanelLeftOpen className="size-4" strokeWidth={1.6} aria-hidden />
            ) : (
              <PanelLeftClose className="size-4" strokeWidth={1.6} aria-hidden />
            )}
          </button>
        </RailTip>
      </div>

      <div
        id={navId}
        className={cn(
          "scrollbar-none flex min-h-0 flex-1 flex-col gap-1 py-0.5",
          contraido ? "overflow-visible" : "overflow-y-auto overflow-x-hidden overscroll-y-contain",
        )}
      >
        {arriba.map(item)}
      </div>

      <div className="mt-3 shrink-0 border-t border-border pt-2.5">
        <RailAccountMenu
          name={userName}
          email={userEmail}
          enlaces={enlacesCuenta}
          avisosSinLeer={avisosSinLeer}
          contraido={contraido}
        />
      </div>
    </nav>
  );
}

/**
 * El nombre al pasar el cursor. El `title` nativo tarda y casi no se ve;
 * esto sale al lado, encima de la barra de 235 px.
 */
export function RailTip({
  label,
  children,
  mostrar = true,
  className,
}: {
  label: string;
  children: ReactNode;
  /**
   * Sin el, solo queda el envoltorio. Lo usa el sidebar de Tienda: el nombre
   * sale solo cuando esta contraido, y el envoltorio no cambia al alternar
   * para que el enlace no se vuelva a montar y su texto pueda desvanecerse.
   */
  mostrar?: boolean;
  className?: string;
}) {
  return (
    <span className={cn("group relative flex", className)}>
      {children}
      {mostrar && (
        <span
          role="tooltip"
          className="pointer-events-none absolute left-[calc(100%+10px)] top-1/2 z-50 -translate-y-1/2 whitespace-nowrap rounded-md bg-foreground px-2 py-1 text-xs font-medium text-background opacity-0 shadow-sm transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100"
        >
          {label}
        </span>
      )}
    </span>
  );
}
