"use client";

import { useCallback, useEffect, useId, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Bell,
  Blocks,
  Briefcase,
  Building2,
  Bus,
  CornerUpRight,
  House,
  MapPin,
  NotebookPen,
  Plug,
  Settings2,
  BookOpen,
  Bot,
  Boxes,
  ClipboardList,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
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

import { abrirBuscador, type Accion } from "@/lib/buscador";
import { hasPermission, type Permission } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import { hasModule, type ProductModule } from "@/lib/modulos";
import { recordarRail } from "@/lib/shell-sidebar";

import { SUPERADMIN_INICIO, SUPERADMIN_NAV, seccionActiva } from "@/lib/superadmin/nav";
import type { Role } from "@/types";
import { esBandeja, esAdmin, esAjustes, esCanales } from "@/lib/shell";
import { BuscadorDeAcciones } from "./buscador-de-acciones";
import { RAIL_ACCOUNT_LINKS, RailAccountMenu } from "./rail-account-menu";
import { FLOTA_GET, TIENDA_GET, primerAjuste, puedeAlguno, puedeVerAjuste } from "@/lib/pantallas";

/**
 * Menu lateral, el mismo de la app de Mac: la marca arriba, las areas del
 * producto, los modulos del negocio y abajo avisos, ajustes y la cuenta.
 *
 * Arranca abierto (220 px) y se pliega a solo iconos (64 px) con el boton de la
 * cabecera o con Ctrl+B / Cmd+B. La eleccion se recuerda en la cookie
 * `shell-sidebar` para que el primer pintado ya salga con el ancho elegido.
 *
 * Lo que solo sirve DENTRO de la bandeja (canales, plantillas, archivadas)
 * vive en el sidebar secundario, no aqui.
 */
const PRINCIPALES = [
  { href: "/inicio", label: "Inicio", icon: House },
  { href: "/inbox", label: "Bandeja", icon: MessagesSquare },
  { href: "/ajustes/cuentas", label: "Canales", icon: Plug, permission: ["GET_CANALES"] as const },
  { href: "/seguimiento", label: "Seguimiento", icon: CornerUpRight, permission: ["GET_SEGUIMIENTO"] as const },
  { href: "/notas", label: "Notas e historial", icon: NotebookPen },
  { href: "/agentes", label: "Agentes", icon: Bot, permission: ["GET_AGENTES"] as const },
  { href: "/publicaciones", label: "Publicaciones", icon: Images, permission: ["GET_PUBLICACIONES"] as const },
  { href: "/equipo", label: "Equipo", icon: Users, permission: ["GET_EQUIPO"] as const },
  { href: "/agenda", label: "Agenda", icon: CalendarDays, module: "AGENDA" as const, permission: ["GET_AGENDA"] as const },
  { href: "/conocimiento", label: "Conocimiento", icon: BookOpen, permission: ["GET_CONOCIMIENTO"] as const },
  { href: "/analitica", label: "Analítica", icon: BarChart3, module: "ANALYTICS" as const, permission: ["GET_ANALITICA"] as const },
  { href: "/ajustes/complementos", label: "Complementos", icon: Blocks },
] as const;

/** Lo que el negocio enciende aparte: sale bajo "Módulos" y solo si esta activo. */
const MODULOS = [
  { href: "/admin", label: "Tienda", icon: ShoppingBag, module: "CATALOG" as const, permission: TIENDA_GET },
  { href: "/reservas", label: "Reservas", icon: CalendarCheck, module: "RESERVATIONS" as const, permission: ["GET_RESERVAS"] as const },
  { href: "/pqrs", label: "PQRS", icon: ClipboardList, module: "PQRS" as const, permission: ["GET_PQRS"] as const },
  { href: "/sedes", label: "Sedes", icon: Building2, module: "BRANCHES" as const, permission: ["GET_SEDES"] as const },
  { href: "/vacantes", label: "Vacantes", icon: Briefcase, module: "VACANCIES" as const, permission: ["GET_VACANTES"] as const },
  { href: "/eventos", label: "Eventos", icon: Ticket, module: "EVENTS" as const, permission: ["GET_EVENTOS"] as const },
  { href: "/campanas", label: "Campañas", icon: Megaphone, module: "CAMPAIGNS" as const, permission: ["GET_CAMPANAS"] as const },
  { href: "/stock", label: "Stock", icon: Boxes, module: "SUPPLY" as const, permission: ["GET_LIMITES_STOCK"] as const },
  { href: "/abastecimiento", label: "Abastecimiento", icon: MapPin, module: "SUPPLY" as const, permission: ["GET_ABASTECIMIENTO"] as const },
  { href: "/control", label: "Control", icon: ShieldCheck, module: "SUPPLY" as const, permission: ["GET_PEDIDOS_ABASTECIMIENTO"] as const },
  { href: "/bodega", label: "Bodega", icon: Warehouse, module: "SUPPLY" as const, permission: ["GET_PEDIDOS_ABASTECIMIENTO"] as const },
  { href: "/profesiogramas", label: "Profesiogramas", icon: Stethoscope, module: "PROFESIOGRAMAS" as const, permission: ["GET_PROFESIOGRAMAS", "PUT_PROFESIOGRAMAS"] as const },
  { href: "/flota", label: "Flota", icon: Bus, module: "FLEET" as const, permission: FLOTA_GET },
] as const;

/** Lo que el buscador de acciones deja crear, con el permiso de crear (no el de ver). */
const CREAR = [
  { href: "/agentes/nuevo", label: "Crear agente", alias: "bot ia", permiso: "POST_AGENTES" },
  { href: "/admin/productos/nuevo", label: "Crear producto", alias: "articulo catalogo", permiso: "POST_PRODUCTOS", module: "CATALOG" },
  { href: "/admin/promociones/nueva", label: "Crear promoción", alias: "descuento oferta", permiso: "POST_PROMOCIONES", module: "CATALOG" },
] as const satisfies readonly {
  href: string;
  label: string;
  alias: string;
  permiso: Permission;
  module?: ProductModule;
}[];

/** Otras palabras con las que se busca una pantalla. */
const ALIAS: Record<string, string> = {
  "/inbox": "chats mensajes conversaciones whatsapp",
  "/ajustes/cuentas": "whatsapp instagram facebook conectar numero",
  "/agentes": "bots ia",
  "/equipo": "usuarios asesores permisos",
  "/agenda": "citas calendario",
  "/conocimiento": "documentos aprender",
  "/analitica": "reportes metricas numeros",
  "/admin": "pedidos productos clientes ventas inventario",
  "/notificaciones": "avisos",
};

/** Las pantallas con fila propia que cuentan como bandeja para el sidebar secundario. */
const FUERA_DE_BANDEJA = ["/agentes", "/notas", "/seguimiento", "/pqrs", "/vacantes"];

type Fila = { href: string; label: string; icon: LucideIcon; contador?: number };

const BOTON =
  "flex h-9 w-full items-center gap-3 overflow-hidden rounded-full px-[13px] text-sm text-foreground/80 transition-colors hover:bg-foreground/5 hover:text-foreground";
const ELEGIDO = "bg-foreground/[0.07] font-medium text-foreground hover:bg-foreground/[0.07]";

/** Trazo fino, como los iconos de la app de Mac. */
const ICONO = "size-[18px] shrink-0";
const TRAZO = 1.4;

export function IconRail({
  modules = [],
  logoUrl,
  brandName = "Inicio",
  role,
  permissions = [],
  avisosSinLeer = 0,
  sinLeer = 0,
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
  /** Chats sin leer: el numero junto a Bandeja. */
  sinLeer?: number;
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

  const visible = (i: { module?: ProductModule; permission?: readonly string[]; href: string }) => {
    if (i.module && !hasModule(modules, i.module)) return false;
    // Cada fila con los GET que la abren: alcanza con uno.
    if (i.permission && !puedeAlguno(role, permissions, i.permission as Parameters<typeof puedeAlguno>[2])) return false;
    if (i.href === "/ajustes/complementos" && !puedeVerAjuste(role, permissions, i.href)) return false;
    return true;
  };

  const principales: Fila[] = superAdmin
    ? [...SUPERADMIN_NAV]
    : PRINCIPALES.filter(visible).map((i) =>
        i.href === "/inbox" ? { ...i, contador: sinLeer } : i,
      );
  const modulos: Fila[] = superAdmin ? [] : MODULOS.filter(visible);

  // Avisos y ajustes van a la vista, abajo. Soporte se queda en el menu de cuenta.
  const rutaAjustes = superAdmin ? null : primerAjuste(role, permissions);
  const abajo: Fila[] = superAdmin
    ? []
    : [
        { href: "/notificaciones", label: "Notificaciones", icon: Bell, contador: avisosSinLeer },
        ...(rutaAjustes ? [{ href: rutaAjustes, label: "Ajustes", icon: Settings2 }] : []),
      ];
  const enlacesCuenta = superAdmin
    ? []
    : RAIL_ACCOUNT_LINKS.filter(
        (i) => "permission" in i && i.href === "/ajustes/soporte" && puedeAlguno(role, permissions, i.permission),
      ).map((i) => ({ href: i.href, label: i.label, icon: i.icon }));

  const aAccion = ({ href, label, icon }: Fila): Accion => ({ id: href, href, label, icon, alias: ALIAS[href] });
  const pantallas = [...principales, ...modulos, ...abajo, ...enlacesCuenta].map(aAccion);
  const crear: Accion[] = superAdmin
    ? []
    : CREAR.filter(
        (c) => hasPermission(role, permissions, c.permiso) && (!("module" in c) || hasModule(modules, c.module)),
      ).map(({ href, label, alias }) => ({ id: href, href, label, alias, icon: Plus }));

  // La marca es el boton de "a mi inicio"; el de un super admin es Plataforma.
  const inicio = superAdmin ? SUPERADMIN_INICIO : "/inicio";

  const estaEn = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  const activoEn = (label: string, href: string) => {
    if (superAdmin) return seccionActiva(pathname, href);
    if (label === "Ajustes") {
      return (
        esAjustes(pathname) &&
        !pathname.startsWith("/ajustes/complementos") &&
        !pathname.startsWith("/ajustes/soporte")
      );
    }
    if (href === "/ajustes/cuentas") return esCanales(pathname);
    if (href === "/inbox") {
      return esBandeja(pathname) && !esCanales(pathname) && !FUERA_DE_BANDEJA.some((r) => pathname.startsWith(r));
    }
    if (href === "/admin") return esAdmin(pathname);
    return estaEn(href);
  };

  const item = ({ href, label, icon: Icon, contador = 0 }: Fila) => {
    const activo = activoEn(label, href);
    return (
      <RailTip key={label} label={label} mostrar={contraido}>
        <Link
          href={href}
          aria-current={activo ? "page" : undefined}
          aria-label={contador > 0 ? `${label}, ${contador} sin leer` : undefined}
          className={cn(BOTON, "relative", activo && ELEGIDO)}
        >
          <Icon className={ICONO} strokeWidth={TRAZO} aria-hidden />
          <span
            className={cn(
              "min-w-0 flex-1 truncate transition-opacity duration-200 motion-reduce:transition-none",
              contraido && "opacity-0",
            )}
          >
            {label}
          </span>
          {contador > 0 &&
            (contraido ? (
              <span aria-hidden className="absolute right-2.5 top-1.5 size-2 rounded-full bg-[#ff593c]" />
            ) : (
              <span aria-hidden className="shrink-0 text-xs tabular-nums text-muted-foreground">
                {contador > 99 ? "99+" : contador}
              </span>
            ))}
        </Link>
      </RailTip>
    );
  };

  // z-30 y no z-20: en /admin el sidebar de Tienda va despues en el DOM con
  // z-20 (para sus propios tooltips) y, a igual z-index, tapaba el menu de
  // cuenta y los tooltips que salen del rail hacia la derecha.
  return (
    <>
    <BuscadorDeAcciones
      crear={crear}
      pantallas={pantallas}
      puedePreguntar={!superAdmin && hasPermission(role, permissions, "POST_ASISTENTE")}
      puedeBuscarChats={!superAdmin}
    />
    <nav
      aria-label="Navegacion principal"
      data-contraido={contraido ? "" : undefined}
      className={cn(
        "relative z-30 hidden h-full min-h-0 shrink-0 flex-col overflow-visible px-2.5 py-3 transition-[width,min-width] duration-200 ease-out motion-reduce:transition-none lg:flex",
        contraido ? "w-[64px] min-w-[64px]" : "w-[220px] min-w-[220px]",
      )}
    >
      <div
        className={cn(
          "flex shrink-0 items-center",
          contraido ? "mb-3 flex-col gap-2" : "mb-4 justify-between gap-2 pl-3",
        )}
      >
        <Link href={inicio} aria-label="fuldu, ir al inicio" className="flex min-w-0 items-center gap-1.5">
          {/* El logo solo en carbon o en blanco, como pide el manual. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/marca/isotipo.png" alt="" className="h-5 w-auto dark:invert" />
          {!contraido && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src="/marca/palabra.png" alt="" className="h-5 w-auto dark:invert" />
          )}
        </Link>

        <RailTip label={contraido ? "Expandir menú (Ctrl+B)" : "Contraer menú (Ctrl+B)"}>
          <button
            type="button"
            onClick={alternar}
            aria-expanded={!contraido}
            aria-controls={navId}
            aria-label={contraido ? "Expandir menú" : "Contraer menú"}
            className="flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-foreground"
          >
            {contraido ? (
              <PanelLeftOpen className="size-4" strokeWidth={TRAZO} aria-hidden />
            ) : (
              <PanelLeftClose className="size-4" strokeWidth={TRAZO} aria-hidden />
            )}
          </button>
        </RailTip>
      </div>

      <RailTip label="Buscar (Ctrl+K)" mostrar={contraido} className="mb-2">
        <button
          type="button"
          onClick={abrirBuscador}
          aria-label="Buscar o pedir algo"
          aria-keyshortcuts="Control+K Meta+K"
          className={cn(BOTON, "border border-foreground/10 bg-background/60")}
        >
          <Search className={ICONO} strokeWidth={TRAZO} aria-hidden />
          {!contraido && (
            <>
              <span className="min-w-0 flex-1 truncate text-left text-muted-foreground">Buscar o pedir</span>
              <kbd className="shrink-0 font-sans text-[11px] text-muted-foreground">Ctrl K</kbd>
            </>
          )}
        </button>
      </RailTip>

      <div
        id={navId}
        className={cn(
          "scrollbar-none flex min-h-0 flex-1 flex-col gap-0.5 py-0.5",
          contraido ? "overflow-y-auto" : "overflow-y-auto overflow-x-hidden overscroll-y-contain",
        )}
      >
        {principales.map(item)}
        {modulos.length > 0 && (
          <>
            {contraido ? (
              <hr className="mx-2 my-2 border-border" />
            ) : (
              <p className="px-[13px] pb-1 pt-4 text-[13px] text-muted-foreground">Módulos</p>
            )}
            {modulos.map(item)}
          </>
        )}
      </div>

      <div className="mt-2 flex shrink-0 flex-col gap-0.5">
        {abajo.map(item)}
        <div className="mt-2">
          <RailAccountMenu
            name={userName}
            email={userEmail}
            detalle={superAdmin ? userEmail : brandName}
            logoUrl={logoUrl}
            enlaces={enlacesCuenta}
            contraido={contraido}
          />
        </div>
      </div>
    </nav>
    </>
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
