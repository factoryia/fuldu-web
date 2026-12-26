"use client";

import Link from "next/link";
import { useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import {
  Archive,
  BarChart3,
  BellRing,
  Blocks,
  BookOpen,
  Bot,
  Boxes,
  Brain,
  Briefcase,
  Building2,
  Bus,
  Cable,
  CalendarCheck,
  CalendarDays,
  ChevronDown,
  ClipboardList,
  CornerUpRight,
  Cpu,
  FileLock2,
  FileText,
  FlaskConical,
  GraduationCap,
  Images,
  KeyRound,
  Layers,
  LayoutDashboard,
  LifeBuoy,
  type LucideIcon,
  Mails,
  MapPin,
  Megaphone,
  MessageCircle,
  MessageSquareQuote,
  NotebookPen,
  Palette,
  Plug,
  ScrollText,
  Send,
  ShieldCheck,
  Warehouse,
  Stethoscope,
  ShoppingBag,
  Smartphone,
  Ticket,
  Users,
  Wallet,
} from "lucide-react";

import { hasPermission, type Permission } from "@/lib/permissions";
import { FLOTA_GET, TIENDA_GET, primerAjuste, puedeAlguno, puedeVerAjuste } from "@/lib/pantallas";
import { cn } from "@/lib/utils";
import { CHANNEL_LOGO, INBOX_FILTROS, type InboxCanal } from "@/lib/cuentas";
import { hasModule, type ProductModule } from "@/lib/modulos";
import { ARCHIVADAS, enPruebas, estadoDe, inboxListHref, PRUEBAS } from "@/lib/inbox-nav";
import { esCanales } from "@/lib/shell";
import { SUPERADMIN_NAV, seccionActiva } from "@/lib/superadmin/nav";
import type { Role } from "@/types";
import { BrandMark } from "./brand-mark";

/**
 * En escritorio las areas generales viven en el rail; el sidebar de Chats
 * solo tiene lo de atender. En movil no hay rail, asi que este menu es las
 * dos cosas, agrupadas igual: Principal = rail, Navegacion = sidebar.
 */
const PRODUCTO: ReadonlyArray<{
  href: string;
  label: string;
  icon: LucideIcon;
  module?: ProductModule;
  /** Sin el, la fila no se pinta. Chats y notas son de cualquiera del equipo. */
  permission?: Permission;
}> = [
  { href: "/inbox", label: "Chats", icon: MessageCircle },
  { href: "/pqrs", label: "PQRS", icon: ClipboardList, module: "PQRS", permission: "GET_PQRS" },
  {
    href: "/vacantes",
    label: "Trabaja con nosotros",
    icon: Briefcase,
    module: "VACANCIES",
    permission: "GET_VACANTES",
  },
  { href: "/sedes", label: "Sedes", icon: MapPin, module: "BRANCHES", permission: "GET_SEDES" },
  // Sitios vive bajo Tienda (/admin/sitios), no en la bandeja.
  { href: "/plantillas", label: "Plantillas", icon: FileText, permission: "GET_PLANTILLAS" },
  { href: "/agentes", label: "Agentes", icon: Bot, permission: "GET_AGENTES" },
  { href: "/seguimiento", label: "Seguimiento", icon: CornerUpRight, permission: "GET_SEGUIMIENTO" },
  { href: "/notas", label: "Notas e historial", icon: NotebookPen },
];

function activoRuta(pathname: string, href: string) {
  const path = href.split("?")[0];
  if (path === "/ajustes") return pathname === "/ajustes";
  return pathname === path || pathname.startsWith(`${path}/`);
}

function Fila({
  href,
  label,
  icon: Icon,
  logo,
  soon,
  current,
  badge,
  onNavigate,
}: {
  href: string;
  label: string;
  icon?: LucideIcon;
  logo?: string;
  soon?: boolean;
  current: boolean;
  badge?: number;
  onNavigate?: () => void;
}) {
  const marca = logo ? (
    <img src={logo} alt="" width={16} height={16} className="size-4 shrink-0 object-contain" />
  ) : Icon ? (
    <Icon className="size-4 shrink-0" aria-hidden />
  ) : null;

  if (soon) {
    return (
      <span className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-subtle">
        {marca}
        <span className="flex-1 truncate">{label}</span>
        <span className="rounded border border-border px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.04em]">
          Pronto
        </span>
      </span>
    );
  }

  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={current ? "page" : undefined}
      className={cn(
        "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150",
        current
          ? "bg-primary/8 font-medium text-foreground"
          : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
      )}
    >
      {marca}
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {badge != null && badge > 0 && (
        <span className="shrink-0 rounded-full bg-primary-solid px-1.5 py-0.5 text-[10px] font-semibold leading-none text-primary-foreground">
          {badge}
        </span>
      )}
    </Link>
  );
}

function Titulo({ children }: { children: string }) {
  return (
    <p className="px-3 pb-1.5 pt-4 text-[11px] font-medium uppercase tracking-[0.06em] text-subtle first:pt-0">
      {children}
    </p>
  );
}

/** Cliente porque necesita la ruta y los query params para marcar el activo. */
export function NavLinks({
  role,
  permissions = [],
  modules = [],
  sinLeer = 0,
  sinLeerPorCanal = {},
  archivadas = 0,
  correoConectado = false,
  onNavigate,
}: {
  role: Role;
  permissions?: readonly string[];
  modules?: readonly ProductModule[];
  sinLeer?: number;
  sinLeerPorCanal?: Partial<Record<InboxCanal, number>>;
  archivadas?: number;
  correoConectado?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const params = useSearchParams();
  const filtro = params.get("filtro");
  const canal = params.get("canal");
  const verArchivadas = estadoDe(params) === "archivadas";
  const verPruebas = enPruebas(params);
  // El mismo enlace que en el menu de escritorio: cambia el estado y respeta
  // la etiqueta y el canal desde los que se pulsa.
  const archivadasHref = inboxListHref({
    estado: ARCHIVADAS,
    filtro: filtro && filtro !== ARCHIVADAS ? filtro : undefined,
    canal: canal ?? undefined,
  });
  const enInbox = pathname.startsWith("/inbox");
  // Archivadas cuelga de Chats, igual que en la barra de escritorio.
  const [chatsAbierto, setChatsAbierto] = useState(enInbox);
  const [enInboxAntes, setEnInboxAntes] = useState(enInbox);
  if (enInbox !== enInboxAntes) {
    setEnInboxAntes(enInbox);
    if (enInbox) setChatsAbierto(true);
  }

  /*
    Quien administra la plataforma tiene su propio menu y no ve ni una fila del
    de un cliente: no tiene bandeja, ni equipo, ni ajustes de negocio.

    Las secciones salen de SUPERADMIN_NAV, la misma lista que pinta el rail de
    escritorio. Antes estaban escritas aqui a mano y por eso movil y escritorio
    ensenaban cosas distintas.
  */
  if (role === "SUPER_ADMIN") {
    return (
      <nav aria-label="Principal">
        <Titulo>Plataforma</Titulo>
        <div className="space-y-0.5">
          {SUPERADMIN_NAV.map((seccion) => (
            <Fila
              key={seccion.href}
              href={seccion.href}
              label={seccion.label}
              icon={seccion.icon}
              current={seccionActiva(pathname, seccion.href)}
              onNavigate={onNavigate}
            />
          ))}
        </div>
      </nav>
    );
  }

  // Dos filtros y no uno: el modulo dice si el negocio compro esa pantalla,
  // el permiso si ESTA persona puede verla. Un asesor sin plantillas en su
  // pack no las ve aunque el negocio las tenga.
  const producto = PRODUCTO.filter(
    (p) =>
      (!p.module || hasModule(modules, p.module)) &&
      (!p.permission || hasPermission(role, permissions, p.permission)),
  );
  const pqrs = hasModule(modules, "PQRS");
  // Lo mismo que el rail de escritorio: modulo encendido Y permiso de la
  // pantalla. Antes aqui solo se miraba el modulo y el celular ofrecia
  // pantallas que el paquete no daba.
  const puede = (p: Permission) => hasPermission(role, permissions, p);
  const ver = (ruta: string) => puedeVerAjuste(role, permissions, ruta);

  return (
    <nav aria-label="Principal">
      <Titulo>Principal</Titulo>
      <div className="space-y-0.5">
        <Fila
          href="/inicio"
          label="Inicio"
          icon={LayoutDashboard}
          current={activoRuta(pathname, "/inicio")}
          onNavigate={onNavigate}
        />
        {ver("/ajustes/cuentas") && (
          <Fila
            href="/ajustes/cuentas"
            label="Canales"
            icon={Plug}
            current={esCanales(pathname)}
            onNavigate={onNavigate}
          />
        )}
        {puede("GET_PUBLICACIONES") && (
          <Fila
            href="/publicaciones"
            label="Publicaciones"
            icon={Images}
            current={activoRuta(pathname, "/publicaciones")}
            onNavigate={onNavigate}
          />
        )}
        {hasModule(modules, "RESERVATIONS") && puede("GET_RESERVAS") && (
          <Fila
            href="/reservas"
            label="Reservas"
            icon={CalendarCheck}
            current={activoRuta(pathname, "/reservas")}
            onNavigate={onNavigate}
          />
        )}
        {hasModule(modules, "EVENTS") && puede("GET_EVENTOS") && (
          <Fila
            href="/eventos"
            label="Eventos"
            icon={Ticket}
            current={activoRuta(pathname, "/eventos")}
            onNavigate={onNavigate}
          />
        )}
        {hasModule(modules, "CAMPAIGNS") && puede("GET_CAMPANAS") && (
          <Fila
            href="/campanas"
            label="Campañas"
            icon={Megaphone}
            current={activoRuta(pathname, "/campanas")}
            onNavigate={onNavigate}
          />
        )}
        {hasModule(modules, "SUPPLY") && (
          <>
            {puede("GET_LIMITES_STOCK") && (
              <Fila
                href="/stock"
                label="Stock"
                icon={Boxes}
                current={activoRuta(pathname, "/stock")}
                onNavigate={onNavigate}
              />
            )}
            {puede("GET_ABASTECIMIENTO") && (
              <Fila
                href="/abastecimiento"
                label="Abastecimiento"
                icon={ClipboardList}
                current={activoRuta(pathname, "/abastecimiento")}
                onNavigate={onNavigate}
              />
            )}
            {puede("GET_PEDIDOS_ABASTECIMIENTO") && (
              <Fila
                href="/control"
                label="Control"
                icon={ShieldCheck}
                current={activoRuta(pathname, "/control")}
                onNavigate={onNavigate}
              />
            )}
            {puede("GET_PEDIDOS_ABASTECIMIENTO") && (
              <Fila
                href="/bodega"
                label="Bodega"
                icon={Warehouse}
                current={activoRuta(pathname, "/bodega")}
                onNavigate={onNavigate}
              />
            )}
          </>
        )}
        {hasModule(modules, "PROFESIOGRAMAS") &&
          (puede("GET_PROFESIOGRAMAS") || puede("PUT_PROFESIOGRAMAS")) && (
            <Fila
              href="/profesiogramas"
              label="Profesiogramas"
              icon={Stethoscope}
              current={activoRuta(pathname, "/profesiogramas")}
              onNavigate={onNavigate}
            />
          )}
        {hasModule(modules, "FLEET") && puedeAlguno(role, permissions, FLOTA_GET) && (
          <Fila
            href="/flota"
            label="Flota"
            icon={Bus}
            current={activoRuta(pathname, "/flota")}
            onNavigate={onNavigate}
          />
        )}
        {hasModule(modules, "CATALOG") && puedeAlguno(role, permissions, TIENDA_GET) && (
          <Fila
            href="/admin"
            label="Tienda"
            icon={ShoppingBag}
            current={pathname.startsWith("/admin")}
            onNavigate={onNavigate}
          />
        )}
        {puede("GET_EQUIPO") && (
          <Fila
            href="/equipo"
            label="Equipo"
            icon={Users}
            current={activoRuta(pathname, "/equipo")}
            onNavigate={onNavigate}
          />
        )}
        {hasModule(modules, "PERSONAL_ASSISTANTS") && (
          <Fila href="/mi-asistente-personal" label="Mi asistente personal" icon={Bot}
            current={activoRuta(pathname, "/mi-asistente-personal")} onNavigate={onNavigate} />
        )}
        {hasModule(modules, "AGENDA") && puede("GET_AGENDA") && (
          <Fila
            href="/agenda"
            label="Agenda"
            icon={CalendarDays}
            current={activoRuta(pathname, "/agenda")}
            onNavigate={onNavigate}
          />
        )}
        {puede("GET_CONOCIMIENTO") && (
          <>
            <Fila
              href="/conocimiento"
              label="Conocimiento"
              icon={BookOpen}
              current={pathname === "/conocimiento"}
              onNavigate={onNavigate}
            />
            <Fila
              href="/conocimiento/aprendizajes"
              label="Lo que aprende"
              icon={Brain}
              current={activoRuta(pathname, "/conocimiento/aprendizajes")}
              onNavigate={onNavigate}
            />
            {/* Al lado de "Lo que aprende" porque son las dos mitades de lo mismo:
                que sabe el agente, y como lo dice. */}
            <Fila
              href="/conocimiento/como-hablamos"
              label="Como hablamos"
              icon={MessageSquareQuote}
              current={activoRuta(pathname, "/conocimiento/como-hablamos")}
              onNavigate={onNavigate}
            />
          </>
        )}
        {hasModule(modules, "ANALYTICS") && puede("GET_ANALITICA") && (
          <Fila
            href="/analitica"
            label="Analítica"
            icon={BarChart3}
            current={activoRuta(pathname, "/analitica")}
            onNavigate={onNavigate}
          />
        )}
      </div>

      <Titulo>Navegacion</Titulo>
      <div className="space-y-0.5">
        {producto.map((p) => {
          if (p.href !== "/inbox") {
            return (
              <Fila
                key={p.href}
                href={p.href}
                label={p.label}
                icon={p.icon}
                current={activoRuta(pathname, p.href)}
                onNavigate={onNavigate}
              />
            );
          }
          const hayArchivadas = archivadas > 0;
          return (
            <div key={p.href}>
              <div className="flex items-center gap-0.5">
                <div className="min-w-0 flex-1">
                  <Fila
                    href={p.href}
                    label={p.label}
                    icon={p.icon}
                    current={enInbox && !verArchivadas && !canal && !verPruebas}
                    badge={sinLeer}
                    onNavigate={onNavigate}
                  />
                </div>
                {hayArchivadas && (
                  <button
                    type="button"
                    onClick={() => setChatsAbierto((v) => !v)}
                    aria-expanded={chatsAbierto}
                    aria-controls="nav-movil-chats-sub"
                    aria-label={chatsAbierto ? "Ocultar Archivadas" : "Mostrar Archivadas"}
                    className="flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
                  >
                    <ChevronDown
                      className={cn(
                        "size-3.5 transition-transform duration-150",
                        chatsAbierto ? "rotate-0" : "-rotate-90",
                      )}
                      aria-hidden
                    />
                  </button>
                )}
              </div>
              {hayArchivadas && chatsAbierto && (
                <div id="nav-movil-chats-sub" className="ml-4 mt-0.5 space-y-0.5 border-l border-border pl-1.5">
                  <Fila
                    href={archivadasHref}
                    label="Archivadas"
                    icon={Archive}
                    current={verArchivadas && enInbox}
                    badge={archivadas}
                    onNavigate={onNavigate}
                  />
                </div>
              )}
              {/* Los chats de prueba del agente, aparte de los de clientes. */}
              {puede("PUT_AGENTES") && (
                <Fila
                  href={inboxListHref({ pruebas: PRUEBAS })}
                  label="Pruebas"
                  icon={FlaskConical}
                  current={enInbox && verPruebas}
                  onNavigate={onNavigate}
                />
              )}
            </div>
          );
        })}
      </div>

      <Titulo>Filtrar por</Titulo>
      <div className="space-y-0.5">
        {INBOX_FILTROS.map((c) => {
          const n = sinLeerPorCanal[c.value] ?? 0;
          return (
          <Fila
            key={c.value}
            href={`/inbox?canal=${c.value}`}
            label={c.label}
            logo={CHANNEL_LOGO[c.value]}
            current={pathname.startsWith("/inbox") && canal === c.value}
            badge={n > 0 ? n : undefined}
            onNavigate={onNavigate}
          />
          );
        })}
      </div>

      {correoConectado && (
        <>
          <Titulo>Complementos</Titulo>
          <div className="space-y-0.5">
            <Fila
              href="/inbox?canal=gmail"
              label="Correo"
              logo={CHANNEL_LOGO.gmail}
              current={pathname.startsWith("/inbox") && canal === "gmail"}
              badge={(sinLeerPorCanal.gmail ?? 0) > 0 ? sinLeerPorCanal.gmail : undefined}
              onNavigate={onNavigate}
            />
          </div>
        </>
      )}

      {/* Ajustes fila por fila, con el permiso de cada pantalla (lib/pantallas.ts).
          Antes este bloque era solo del dueno: un asesor con el paquete de
          configuracion no lo veia en el celular aunque si en escritorio. */}
      {primerAjuste(role, permissions) && (
        <>
          <Titulo>Ajustes · Negocio</Titulo>
          <div className="space-y-0.5">
            {ver("/ajustes") && (
              <Fila
                href="/ajustes"
                label="Perfil"
                icon={Building2}
                current={pathname === "/ajustes"}
                onNavigate={onNavigate}
              />
            )}
            {ver("/ajustes/planes") && (
              <Fila
                href="/ajustes/planes"
                label="Planes"
                icon={Layers}
                current={activoRuta(pathname, "/ajustes/planes")}
                onNavigate={onNavigate}
              />
            )}
            {ver("/ajustes/saldo") && (
              <Fila
                href="/ajustes/saldo"
                label="Saldo"
                icon={Wallet}
                current={activoRuta(pathname, "/ajustes/saldo")}
                onNavigate={onNavigate}
              />
            )}
            {ver("/ajustes/apariencia") && (
              <Fila
                href="/ajustes/apariencia"
                label="Apariencia"
                icon={Palette}
                current={activoRuta(pathname, "/ajustes/apariencia")}
                onNavigate={onNavigate}
              />
            )}
            {ver("/ajustes/seguridad") && (
              <Fila
                href="/ajustes/seguridad"
                label="Seguridad"
                icon={ShieldCheck}
                current={activoRuta(pathname, "/ajustes/seguridad")}
                onNavigate={onNavigate}
              />
            )}
          </div>

          <Titulo>Ajustes · Integraciones</Titulo>
          <div className="space-y-0.5">
            {ver("/ajustes/complementos") && (
              <Fila
                href="/ajustes/complementos"
                label="Complementos"
                icon={Blocks}
                current={activoRuta(pathname, "/ajustes/complementos")}
                onNavigate={onNavigate}
              />
            )}
            {ver("/ajustes/mcp") && (
              <Fila
                href="/ajustes/mcp"
                label="Servidor MCP"
                icon={Cable}
                current={activoRuta(pathname, "/ajustes/mcp")}
                onNavigate={onNavigate}
              />
            )}
            {ver("/ajustes/llaves") && (
              <Fila
                href="/ajustes/llaves"
                label="Llaves de API"
                icon={KeyRound}
                current={activoRuta(pathname, "/ajustes/llaves")}
                onNavigate={onNavigate}
              />
            )}
          </div>

          <Titulo>Ajustes · Datos y correo</Titulo>
          <div className="space-y-0.5">
            {ver("/ajustes/tratamiento-de-datos") && (
              <Fila
                href="/ajustes/tratamiento-de-datos"
                label="Tratamiento de datos"
                icon={FileLock2}
                current={activoRuta(pathname, "/ajustes/tratamiento-de-datos")}
                onNavigate={onNavigate}
              />
            )}
            {ver("/ajustes/correos-enviados") && (
              <Fila
                href="/ajustes/correos-enviados"
                label="Correos enviados"
                icon={Send}
                current={activoRuta(pathname, "/ajustes/correos-enviados")}
                onNavigate={onNavigate}
              />
            )}
            {pqrs && ver("/ajustes/correos-pqrs") && (
              <Fila
                href="/ajustes/correos-pqrs"
                label="Correos PQRS"
                icon={Mails}
                current={activoRuta(pathname, "/ajustes/correos-pqrs")}
                onNavigate={onNavigate}
              />
            )}
          </div>

          <Titulo>Ajustes · Conversaciones</Titulo>
          <div className="space-y-0.5">
            {ver("/ajustes/aprendizaje") && (
              <Fila
                href="/ajustes/aprendizaje"
                label="Aprendizaje automatico"
                icon={GraduationCap}
                current={activoRuta(pathname, "/ajustes/aprendizaje")}
                onNavigate={onNavigate}
              />
            )}
            {ver("/ajustes/asistente") && (
              <Fila
                href="/ajustes/asistente"
                label="Asistente por WhatsApp"
                icon={Smartphone}
                current={activoRuta(pathname, "/ajustes/asistente")}
                onNavigate={onNavigate}
              />
            )}
            {ver("/ajustes/avisos") && (
              <Fila
                href="/ajustes/avisos"
                label="Avisos"
                icon={BellRing}
                current={activoRuta(pathname, "/ajustes/avisos")}
                onNavigate={onNavigate}
              />
            )}
            {ver("/ajustes/modelo") && (
              <Fila
                href="/ajustes/modelo"
                label="Modelo de IA"
                icon={Cpu}
                current={activoRuta(pathname, "/ajustes/modelo")}
                onNavigate={onNavigate}
              />
            )}
            {ver("/ajustes/registro") && (
              <Fila
                href="/ajustes/registro"
                label="Registro de actividad"
                icon={ScrollText}
                current={activoRuta(pathname, "/ajustes/registro")}
                onNavigate={onNavigate}
              />
            )}
          </div>

          <Titulo>Ajustes · Ayuda</Titulo>
          <div className="space-y-0.5">
            {/*
              Al final del grupo y no entre los ajustes del negocio: los de
              arriba configuran la empresa, y esto es pedirnos ayuda a nosotros.
            */}
            {ver("/ajustes/soporte") && (
              <Fila
                href="/ajustes/soporte"
                label="Soporte tecnico"
                icon={LifeBuoy}
                current={activoRuta(pathname, "/ajustes/soporte")}
                onNavigate={onNavigate}
              />
            )}
          </div>
        </>
      )}
    </nav>
  );
}

export function Brand({
  logoUrl,
  name,
}: {
  logoUrl?: string | null;
  name?: string;
}) {
  return <BrandMark logoUrl={logoUrl} name={name} />;
}
