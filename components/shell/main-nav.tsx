"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import {
  Archive,
  Bell,
  Building2,
  Cable,
  ChevronDown,
  CircleUserRound,
  CreditCard,
  FileCheck2,
  FileText,
  FlaskConical,
  GraduationCap,
  KeyRound,
  LifeBuoy,
  Mail,
  Mails,
  MessageCircle,
  Palette,
  Plug,
  ScrollText,
  Send,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Wallet,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { CHANNEL_LOGO, INBOX_FILTROS, type InboxCanal } from "@/lib/cuentas";
import { hasModule, type ProductModule } from "@/lib/modulos";
import { ARCHIVADAS, enPruebas, estadoDe, inboxListHref, PRUEBAS } from "@/lib/inbox-nav";
import { hasPermission, type Permission } from "@/lib/permissions";
import { puedeVerAjuste } from "@/lib/pantallas";
import { esAjustes, esCuentas } from "@/lib/shell";
import type { Role } from "@/types";
import { NavBadge } from "./nav-badge";

/**
 * Barra de ~200 px. Cambia de contenido segun el rail:
 *
 *  - En Bandeja: navegacion de atender, filtros de canal, y un solo acceso a
 *    Canales (conectar WhatsApp / IG / FB sin salir del contexto).
 *  - En Ajustes: Negocio, Integraciones, Datos y correo, Conversaciones, Ayuda.
 *
 * Lo general (conocimiento, analitica, agenda, equipo) va en el rail, no
 * aqui: si esta en los dos, nadie sabe cual de los dos es el bueno.
 *
 * Los canales llevan el logo de marca, no un icono generico: sin el, Gmail y
 * WhatsApp se leen igual en gris. No se listan otra vez en Cuentas: eso
 * parecia un menu duplicado.
 */
interface Item {
  href: string;
  label: string;
  icon?: LucideIcon;
  /** Logo de marca en /public. Si llega, sustituye al icono. */
  logo?: string;
  badge?: number;
  tone?: "brand" | "warn";
  soon?: boolean;
}

const PRUEBAS_HREF = inboxListHref({ pruebas: PRUEBAS });

const SIDEBAR_W = "w-[200px]";

export function MainNav({
  sinLeer,
  sinLeerPorCanal = {},
  archivadas,
  modules = [],
  role,
  permissions = [],
  correoConectado = false,
}: {
  sinLeer: number;
  /** Pendientes de cada canal. WhatsApp no hereda el total: eso mezclaba el correo. */
  sinLeerPorCanal?: Partial<Record<InboxCanal, number>>;
  archivadas: number;
  modules?: readonly ProductModule[];
  role: Role;
  /**
   * El pack del asesor. El dueno no lleva: puede todo, y hasPermission ya lo
   * resuelve por el rol.
   */
  permissions?: readonly string[];
  /** El correo es un complemento: solo se filtra en la bandeja si esta instalado. */
  correoConectado?: boolean;
}) {
  const pathname = usePathname();
  const params = useSearchParams();
  const enAjustes = esAjustes(pathname);
  const enInbox = pathname.startsWith("/inbox");
  const enCuentas = esCuentas(pathname);
  // Archivadas cuelga de Chats. Se abre sola al entrar a la bandeja, igual
  // que la seccion activa de Ajustes; fuera de ella la abre el chevron.
  const [chatsAbierto, setChatsAbierto] = useState(enInbox);
  const [enInboxAntes, setEnInboxAntes] = useState(enInbox);
  if (enInbox !== enInboxAntes) {
    setEnInboxAntes(enInbox);
    if (enInbox) setChatsAbierto(true);
  }

  if (enAjustes) {
    return <SettingsNav pathname={pathname} modules={modules} role={role} permissions={permissions} />;
  }

  const verArchivadas = estadoDe(params) === "archivadas";
  const canal = params.get("canal");
  const verPruebas = enPruebas(params);
  // Archivadas es otro ESTADO de la misma lista, no otra lista: se conservan
  // la etiqueta y el canal desde los que se pulsa, igual que la barra de
  // filtros conserva el estado al cambiar de etiqueta.
  const filtro = params.get("filtro");

  // Las areas y los modulos viven en el menu principal. Aqui queda solo lo que
  // se usa al contestar.
  const puede = (p: Permission) => hasPermission(role, permissions, p);
  const puedeCuentas = puede("GET_CANALES");

  const principales: Item[] = [
    { href: "/inbox", label: "Chats", icon: MessageCircle, badge: sinLeer, tone: "warn" },
    // Los chats de prueba del agente, aparte de los de clientes y solo para
    // quien puede probarlo. Sin insignia: nadie espera al otro lado.
    ...(puede("PUT_AGENTES")
      ? [{ href: PRUEBAS_HREF, label: "Pruebas", icon: FlaskConical }]
      : []),
    // Sitios vive bajo Tienda (/admin/sitios), no en la bandeja.
    // Se ocultan en vez de llevar a un 403: una fila que no se puede pulsar
    // solo sirve para recordarle al asesor lo que no le dejan hacer.
    ...(puede("GET_PLANTILLAS")
      ? [{ href: "/plantillas", label: "Plantillas", icon: FileText }]
      : []),
  ];

  const archivadasItem: Item = {
    href: inboxListHref({
      estado: ARCHIVADAS,
      filtro: filtro && filtro !== ARCHIVADAS ? filtro : undefined,
      canal: canal ?? undefined,
    }),
    label: "Archivadas",
    icon: Archive,
    badge: archivadas,
  };

  const canales: Item[] = INBOX_FILTROS.map(({ value, label }) => {
    const n = sinLeerPorCanal[value] ?? 0;
    return {
      href: `/inbox?canal=${value}`,
      label,
      logo: CHANNEL_LOGO[value],
      ...(n > 0 ? { badge: n, tone: "warn" as const } : {}),
    };
  });

  const fila = (item: Item, activo: boolean) => <NavRow key={item.href} item={item} activo={activo} />;

  return (
    <nav
      className={cn(
        "scrollbar-none hidden h-full min-h-0 shrink-0 flex-col overflow-y-auto overscroll-y-contain border-r border-border bg-card px-3 py-4 lg:flex",
        SIDEBAR_W,
      )}
    >
      <p className="px-2.5 pb-2 text-[13px] font-medium uppercase tracking-[0.06em] text-subtle">
        Bandeja
      </p>

      <ul className="space-y-0.5">
        {principales.map((item) => {
          const esChats = item.href === "/inbox";
          if (item.href === PRUEBAS_HREF) return fila(item, enInbox && verPruebas);
          if (!esChats) {
            return fila(item, pathname === item.href || pathname.startsWith(`${item.href}/`));
          }
          // Sin archivadas no hay submenu: el chevron solo abriria aire.
          const hayArchivadas = archivadas > 0;
          return (
            <NavRow
              key={item.href}
              item={item}
              activo={enInbox && !verArchivadas && !canal && !verPruebas}
              accion={
                hayArchivadas ? (
                  <button
                    type="button"
                    onClick={() => setChatsAbierto((v) => !v)}
                    aria-expanded={chatsAbierto}
                    aria-controls="nav-chats-sub"
                    aria-label={chatsAbierto ? "Ocultar Archivadas" : "Mostrar Archivadas"}
                    className="flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground"
                  >
                    <ChevronDown
                      className={cn(
                        "size-3.5 transition-transform duration-150",
                        chatsAbierto ? "rotate-0" : "-rotate-90",
                      )}
                      aria-hidden
                    />
                  </button>
                ) : undefined
              }
            >
              {hayArchivadas && chatsAbierto && (
                <ul id="nav-chats-sub" className="ml-4 mt-0.5 space-y-0.5 border-l border-border pl-1.5">
                  {fila(archivadasItem, verArchivadas && enInbox)}
                </ul>
              )}
            </NavRow>
          );
        })}
      </ul>

      <hr className="my-3 border-border" />

      <p className="px-2.5 pb-2 text-[13px] font-medium uppercase tracking-[0.06em] text-subtle">
        Filtrar por
      </p>

      <ul className="space-y-0.5">
        {canales.map((item) => {
          const value = new URL(item.href, "http://local").searchParams.get("canal");
          const activo = pathname.startsWith("/inbox") && canal === value;
          return fila(item, activo);
        })}
      </ul>

      {correoConectado && (
        <>
          <p className="px-2.5 pb-2 pt-4 text-[13px] font-medium uppercase tracking-[0.06em] text-subtle">
            Complementos
          </p>
          <ul className="space-y-0.5">
            {fila(
              {
                href: "/inbox?canal=gmail",
                label: "Correo",
                logo: CHANNEL_LOGO.gmail,
                ...((sinLeerPorCanal.gmail ?? 0) > 0
                  ? { badge: sinLeerPorCanal.gmail, tone: "warn" as const }
                  : {}),
              },
              pathname.startsWith("/inbox") && canal === "gmail",
            )}
          </ul>
        </>
      )}

      {puedeCuentas && (
        <>
          <hr className="my-3 border-border" />
          <ul className="space-y-0.5">
            {fila(
              {
                href: "/ajustes/cuentas",
                label: "Canales",
                icon: Plug,
              },
              enCuentas,
            )}
          </ul>
        </>
      )}
    </nav>
  );
}

function SettingsNav({
  pathname,
  modules,
  role,
  permissions,
}: {
  pathname: string;
  modules: readonly ProductModule[];
  role: Role;
  permissions: readonly string[];
}) {
  // Cada fila con su permiso (lib/pantallas.ts), la misma regla que la pagina.
  // Cada fila con su permiso (lib/pantallas.ts), la misma regla que la pagina.
  const ver = (ruta: string) => puedeVerAjuste(role, permissions, ruta);
  const conPqrs = hasModule(modules, "PQRS");
  const visibles = (filas: Item[]) => filas.filter((f) => f.href === "/ajustes/cuenta" || ver(f.href));
  const activo = (href: string) => pathname === href;

  const paraTi = visibles([
    { href: "/ajustes/cuenta", label: "Mi cuenta", icon: CircleUserRound },
    { href: "/ajustes/apariencia", label: "Apariencia", icon: Palette },
    { href: "/ajustes/avisos", label: "Avisos", icon: Bell },
    { href: "/ajustes/seguridad", label: "Seguridad", icon: ShieldCheck },
  ]);
  const tuNegocio = visibles([
    { href: "/ajustes", label: "Mi negocio", icon: Building2 },
    { href: "/ajustes/cuentas", label: "Canales", icon: Plug },
    { href: "/ajustes/planes", label: "Plan", icon: CreditCard },
    { href: "/ajustes/saldo", label: "Saldo", icon: Wallet },
    { href: "/ajustes/modelo", label: "Inteligencia artificial", icon: Sparkles },
  ]);
  // Lo que la web tiene y la app no: recogido, para no ensuciar el menu.
  const mas = visibles([
    { href: "/ajustes/asistente", label: "Asistente por WhatsApp", icon: Smartphone },
    { href: "/ajustes/aprendizaje", label: "Aprendizaje automatico", icon: GraduationCap },
    { href: "/ajustes/registro", label: "Registro de actividad", icon: ScrollText },
    { href: "/ajustes/tratamiento-de-datos", label: "Tratamiento de datos", icon: FileCheck2 },
    { href: "/ajustes/correos-enviados", label: "Correos enviados", icon: Send },
    ...(conPqrs ? [{ href: "/ajustes/correos-pqrs", label: "Correos PQRS", icon: Mails }] : []),
    { href: "/ajustes/mcp", label: "Servidor MCP", icon: Cable },
    { href: "/ajustes/llaves", label: "Llaves de API", icon: KeyRound },
    { href: "/ajustes/soporte", label: "Soporte tecnico", icon: LifeBuoy },
  ]);
  const enMas = mas.some((f) => activo(f.href));
  const [masAbierto, setMasAbierto] = useState(enMas);

  const grupo = (titulo: string, filas: Item[]) =>
    filas.length > 0 && (
      <div>
        <p className="px-2.5 pb-1 pt-2.5 text-[11px] text-muted-foreground">{titulo}</p>
        <ul className="space-y-0.5">
          {filas.map((f) => (
            <FilaDeAjuste key={f.href} item={f} activo={activo(f.href)} />
          ))}
        </ul>
      </div>
    );

  return (
    <nav
      aria-label="Ajustes"
      className="scrollbar-none hidden h-full min-h-0 w-[232px] shrink-0 flex-col overflow-y-auto overscroll-y-contain border-r border-border px-3.5 py-8 lg:flex"
    >
      <p className="px-2.5 pb-3 text-[19px] font-semibold tracking-tight">Ajustes</p>
      {grupo("Para ti", paraTi)}
      {grupo("Tu negocio", tuNegocio)}
      {mas.length > 0 && (
        <div className="pt-2.5">
          <button
            type="button"
            aria-expanded={masAbierto || enMas}
            onClick={() => setMasAbierto((v) => !v)}
            className="flex w-full items-center gap-1 px-2.5 py-1 text-[11px] text-muted-foreground hover:text-foreground"
          >
            Más
            <ChevronDown
              className={cn("size-3 transition-transform", masAbierto || enMas ? "" : "-rotate-90")}
              aria-hidden
            />
          </button>
          {(masAbierto || enMas) && (
            <ul className="mt-0.5 space-y-0.5">
              {mas.map((f) => (
                <FilaDeAjuste key={f.href} item={f} activo={activo(f.href)} />
              ))}
            </ul>
          )}
        </div>
      )}
    </nav>
  );
}

function FilaDeAjuste({ item, activo }: { item: Item; activo: boolean }) {
  const Icon = item.icon!;
  return (
    <li>
      <Link
        href={item.href}
        aria-current={activo ? "page" : undefined}
        className={cn(
          "flex h-8 items-center gap-2.5 rounded-[9px] px-2.5 text-[13px] transition-colors",
          activo ? "bg-foreground/[0.07]" : "hover:bg-foreground/5",
        )}
      >
        <Icon className="size-4 shrink-0" strokeWidth={1.4} aria-hidden />
        <span className="truncate">{item.label}</span>
      </Link>
    </li>
  );
}

function NavRow({
  item,
  activo,
  accion,
  children,
}: {
  item: Item;
  activo: boolean;
  /** Boton al lado del enlace (el chevron de Chats). */
  accion?: ReactNode;
  /** Subfilas debajo de la fila. */
  children?: ReactNode;
}) {
  const { href, label, icon: Icon, logo, badge, tone, soon } = item;

  const marca = logo ? (
    <img src={logo} alt="" width={18} height={18} className="size-[18px] shrink-0 object-contain" />
  ) : Icon ? (
    <Icon className="size-[18px] shrink-0" strokeWidth={1.7} aria-hidden />
  ) : (
    <Mail className="size-[18px] shrink-0" strokeWidth={1.7} aria-hidden />
  );

  if (soon) {
    return (
      <li>
        <span
          aria-disabled="true"
          className="flex h-9 items-center gap-2 rounded-lg px-2.5 text-sm text-subtle"
        >
          {marca}
          <span className="flex-1 truncate">{label}</span>
          <span className="shrink-0 rounded border border-border px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.04em] text-subtle">
            Pronto
          </span>
        </span>
      </li>
    );
  }

  const enlace = (
    <Link
      href={href}
      aria-current={activo ? "page" : undefined}
      className={cn(
        "flex h-9 min-w-0 flex-1 items-center gap-2 rounded-lg px-2.5 text-sm transition-colors",
        activo
          ? "bg-primary/8 font-medium text-foreground"
          : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
      )}
    >
      {marca}
      <span className="flex-1 truncate">{label}</span>
      {badge != null && badge > 0 && <NavBadge tone={tone}>{badge}</NavBadge>}
    </Link>
  );

  return (
    <li>
      {accion ? (
        <div className="flex items-center gap-0.5">
          {enlace}
          {accion}
        </div>
      ) : (
        enlace
      )}
      {children}
    </li>
  );
}
