"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import {
  Archive,
  BellRing,
  Blocks,
  Bot,
  Briefcase,
  Building2,
  Cable,
  ChevronDown,
  ClipboardList,
  Clock,
  CornerUpRight,
  FileLock2,
  FileText,
  GraduationCap,
  KeyRound,
  Layers,
  LifeBuoy,
  Mail,
  Mails,
  MapPin,
  MessageCircle,
  NotebookPen,
  Palette,
  type LucideIcon,
  Plug,
  ScrollText,
  Send,
  ShieldCheck,
  Smartphone,
  Wallet,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { CHANNEL_LOGO, INBOX_FILTROS, type InboxCanal } from "@/lib/cuentas";
import { hasModule, type ProductModule } from "@/lib/modulos";
import { ARCHIVADAS, estadoDe, inboxListHref } from "@/lib/inbox-nav";
import { hasPermission, type Permission } from "@/lib/permissions";
import { primerAjuste, puedeVerAjuste } from "@/lib/pantallas";
import { esAjustes, esCuentas } from "@/lib/shell";
import type { Role } from "@/types";
import { NavBadge } from "./nav-badge";

/**
 * Barra de ~200 px. Cambia de contenido segun el rail:
 *
 *  - En Bandeja: navegacion de atender, filtros de canal, y un solo acceso a
 *    Cuentas conectadas (conectar WhatsApp / IG / FB sin salir del contexto).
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
  // Archivadas es otro ESTADO de la misma lista, no otra lista: se conservan
  // la etiqueta y el canal desde los que se pulsa, igual que la barra de
  // filtros conserva el estado al cambiar de etiqueta.
  const filtro = params.get("filtro");

  // Inicio, Equipo, Agenda, Conocimiento y Analitica viven en el rail.
  // Plantillas y agentes se quedan aqui: se usan al contestar, no para
  // cambiar de area del producto.
  const puede = (p: Permission) => hasPermission(role, permissions, p);
  const puedeCuentas = puede("GET_CANALES");

  const principales: Item[] = [
    { href: "/inbox", label: "Chats", icon: MessageCircle, badge: sinLeer, tone: "warn" },
    ...(hasModule(modules, "PQRS") && puede("GET_PQRS")
      ? [{ href: "/pqrs", label: "PQRS", icon: ClipboardList }]
      : []),
    ...(hasModule(modules, "VACANCIES") && puede("GET_VACANTES")
      ? [{ href: "/vacantes", label: "Trabaja con nosotros", icon: Briefcase }]
      : []),
    ...(hasModule(modules, "BRANCHES") && puede("GET_SEDES")
      ? [{ href: "/sedes", label: "Sedes", icon: MapPin }]
      : []),
    // Sitios vive bajo Tienda (/admin/sitios), no en la bandeja.
    // Se ocultan en vez de llevar a un 403: una fila que no se puede pulsar
    // solo sirve para recordarle al asesor lo que no le dejan hacer.
    ...(puede("GET_PLANTILLAS")
      ? [{ href: "/plantillas", label: "Plantillas", icon: FileText }]
      : []),
    ...(puede("GET_AGENTES") ? [{ href: "/agentes", label: "Agentes", icon: Bot }] : []),
    ...(puede("GET_SEGUIMIENTO")
      ? [{ href: "/seguimiento", label: "Seguimiento", icon: CornerUpRight }]
      : []),
    { href: "/notas", label: "Notas e historial", icon: NotebookPen },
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
        Navegacion
      </p>

      <ul className="space-y-0.5">
        {principales.map((item) => {
          const esChats = item.href === "/inbox";
          if (!esChats) {
            return fila(item, pathname === item.href || pathname.startsWith(`${item.href}/`));
          }
          // Sin archivadas no hay submenu: el chevron solo abriria aire.
          const hayArchivadas = archivadas > 0;
          return (
            <NavRow
              key={item.href}
              item={item}
              activo={enInbox && !verArchivadas && !canal}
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
                label: "Cuentas conectadas",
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
  const ver = (ruta: string) => puedeVerAjuste(role, permissions, ruta);
  const conPqrs = hasModule(modules, "PQRS");
  const activa = seccionAjustesActiva(pathname);
  const [abiertas, setAbiertas] = useState<Set<SeccionAjustes>>(() => new Set([activa]));

  useEffect(() => {
    setAbiertas((prev) => {
      if (prev.has(activa)) return prev;
      const next = new Set(prev);
      next.add(activa);
      return next;
    });
  }, [activa]);

  // Sin ninguna pantalla de Ajustes del negocio, el menu no tiene ninguna
  // fila que pueda pulsar (la seguridad de su cuenta sola no lo justifica).
  if (!primerAjuste(role, permissions)) return null;

  function toggle(id: SeccionAjustes) {
    setAbiertas((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <nav
      className={cn(
        "scrollbar-none hidden h-full min-h-0 shrink-0 flex-col overflow-y-auto overscroll-y-contain border-r border-border bg-card px-3 py-4 lg:flex",
        SIDEBAR_W,
      )}
    >
      <div className="space-y-3">
        {["/ajustes", "/ajustes/planes", "/ajustes/saldo", "/ajustes/apariencia", "/ajustes/seguridad"].some(ver) && (
        <NavSeccion
          titulo="Negocio"
          abierta={abiertas.has("negocio")}
          onToggle={() => toggle("negocio")}
        >
          {ver("/ajustes") && <NavRow item={{ href: "/ajustes", label: "Perfil", icon: Building2 }} activo={pathname === "/ajustes"} />}
          {ver("/ajustes/planes") && (
            <NavRow
              item={{ href: "/ajustes/planes", label: "Planes", icon: Layers }}
              activo={pathname === "/ajustes/planes"}
            />
          )}
          {ver("/ajustes/saldo") && (
            <NavRow
              item={{ href: "/ajustes/saldo", label: "Saldo", icon: Wallet }}
              activo={pathname === "/ajustes/saldo"}
            />
          )}
          {ver("/ajustes/apariencia") && (
            <NavRow
              item={{ href: "/ajustes/apariencia", label: "Apariencia", icon: Palette }}
              activo={pathname === "/ajustes/apariencia"}
            />
          )}
          {/* La seguridad es de la cuenta de quien mira, no del negocio: va
              aqui porque es donde la gente busca sus ajustes, pero no pide
              ningun permiso y un asesor tambien la tiene. */}
          {ver("/ajustes/seguridad") && (
            <NavRow
              item={{ href: "/ajustes/seguridad", label: "Seguridad", icon: ShieldCheck }}
              activo={pathname === "/ajustes/seguridad"}
            />
          )}
        </NavSeccion>
        )}

        {["/ajustes/complementos", "/ajustes/mcp", "/ajustes/llaves"].some(ver) && (
        <NavSeccion
          titulo="Integraciones"
          abierta={abiertas.has("integraciones")}
          onToggle={() => toggle("integraciones")}
        >
          {ver("/ajustes/complementos") && (
            <NavRow
              item={{ href: "/ajustes/complementos", label: "Complementos", icon: Blocks }}
              activo={pathname.startsWith("/ajustes/complementos")}
            />
          )}
          {ver("/ajustes/mcp") && (
            <NavRow
              item={{ href: "/ajustes/mcp", label: "Servidor MCP", icon: Cable }}
              activo={pathname === "/ajustes/mcp"}
            />
          )}
          {ver("/ajustes/llaves") && (
            <NavRow
              item={{ href: "/ajustes/llaves", label: "Llaves de API", icon: KeyRound }}
              activo={pathname === "/ajustes/llaves"}
            />
          )}
        </NavSeccion>
        )}

        {["/ajustes/tratamiento-de-datos", "/ajustes/correos-enviados", "/ajustes/correos-pqrs"].some(ver) && (
        <NavSeccion
          titulo="Datos y correo"
          abierta={abiertas.has("datos")}
          onToggle={() => toggle("datos")}
        >
          {ver("/ajustes/tratamiento-de-datos") && (
            <NavRow
              item={{
                href: "/ajustes/tratamiento-de-datos",
                label: "Tratamiento de datos",
                icon: FileLock2,
              }}
              activo={pathname === "/ajustes/tratamiento-de-datos"}
            />
          )}
          {ver("/ajustes/correos-enviados") && (
            <NavRow
              item={{ href: "/ajustes/correos-enviados", label: "Correos enviados", icon: Send }}
              activo={pathname === "/ajustes/correos-enviados"}
            />
          )}
          {conPqrs && ver("/ajustes/correos-pqrs") && (
            <NavRow
              item={{ href: "/ajustes/correos-pqrs", label: "Correos PQRS", icon: Mails }}
              activo={pathname === "/ajustes/correos-pqrs"}
            />
          )}
        </NavSeccion>
        )}

        {["/ajustes/conversaciones", "/ajustes/aprendizaje", "/ajustes/asistente", "/ajustes/avisos", "/ajustes/registro"].some(ver) && (
        <NavSeccion
          titulo="Conversaciones"
          abierta={abiertas.has("conversaciones")}
          onToggle={() => toggle("conversaciones")}
        >
          {ver("/ajustes/conversaciones") && (
            <NavRow
              item={{ href: "/ajustes/conversaciones", label: "Cierre automatico", icon: Clock }}
              activo={pathname === "/ajustes/conversaciones"}
            />
          )}
          {ver("/ajustes/aprendizaje") && (
            <NavRow
              item={{ href: "/ajustes/aprendizaje", label: "Aprendizaje automatico", icon: GraduationCap }}
              activo={pathname === "/ajustes/aprendizaje"}
            />
          )}
          {ver("/ajustes/asistente") && (
            <NavRow
              item={{ href: "/ajustes/asistente", label: "Asistente por WhatsApp", icon: Smartphone }}
              activo={pathname === "/ajustes/asistente"}
            />
          )}
          {ver("/ajustes/avisos") && (
            <NavRow
              item={{ href: "/ajustes/avisos", label: "Avisos", icon: BellRing }}
              activo={pathname === "/ajustes/avisos"}
            />
          )}
          {ver("/ajustes/registro") && (
            <NavRow
              item={{ href: "/ajustes/registro", label: "Registro de actividad", icon: ScrollText }}
              activo={pathname === "/ajustes/registro"}
            />
          )}
        </NavSeccion>
        )}

        {["/ajustes/soporte"].some(ver) && (
        <NavSeccion titulo="Ayuda" abierta={abiertas.has("ayuda")} onToggle={() => toggle("ayuda")}>
          {ver("/ajustes/soporte") && (
            <NavRow
              item={{ href: "/ajustes/soporte", label: "Soporte tecnico", icon: LifeBuoy }}
              activo={pathname === "/ajustes/soporte"}
            />
          )}
        </NavSeccion>
        )}
      </div>
    </nav>
  );
}

type SeccionAjustes = "negocio" | "integraciones" | "datos" | "conversaciones" | "ayuda";

function seccionAjustesActiva(pathname: string): SeccionAjustes {
  if (
    pathname.startsWith("/ajustes/complementos") ||
    pathname.startsWith("/ajustes/mcp") ||
    pathname.startsWith("/ajustes/llaves")
  ) {
    return "integraciones";
  }
  if (
    pathname.startsWith("/ajustes/tratamiento-de-datos") ||
    pathname.startsWith("/ajustes/correos-enviados") ||
    pathname.startsWith("/ajustes/correos-pqrs")
  ) {
    return "datos";
  }
  if (
    pathname.startsWith("/ajustes/conversaciones") ||
    pathname.startsWith("/ajustes/aprendizaje") ||
    pathname.startsWith("/ajustes/asistente") ||
    pathname.startsWith("/ajustes/avisos") ||
    pathname.startsWith("/ajustes/registro")
  ) {
    return "conversaciones";
  }
  if (pathname.startsWith("/ajustes/soporte")) return "ayuda";
  return "negocio";
}

function NavSeccion({
  titulo,
  abierta,
  onToggle,
  children,
}: {
  titulo: string;
  abierta: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  const id = `ajustes-seccion-${titulo.toLowerCase().replace(/\s+/g, "-")}`;
  return (
    <div>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={abierta}
        aria-controls={id}
        className="flex w-full items-center gap-1 rounded-lg px-2.5 py-1.5 text-left text-[13px] font-semibold tracking-tight text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
      >
        <span className="min-w-0 flex-1 truncate">{titulo}</span>
        <ChevronDown
          className={cn(
            "size-3.5 shrink-0 text-muted-foreground transition-transform duration-150",
            abierta ? "rotate-0" : "-rotate-90",
          )}
          aria-hidden
        />
      </button>
      {abierta && (
        <ul id={id} className="mt-1 space-y-0.5">
          {children}
        </ul>
      )}
    </div>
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
