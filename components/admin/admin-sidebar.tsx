"use client";

import { useId, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, PanelLeftClose, PanelLeftOpen } from "lucide-react";

import { ADMIN_FOOTER, ADMIN_NAV } from "@/lib/admin/nav";
import { recordarSidebar } from "@/lib/admin/sidebar";
import { cn } from "@/lib/utils";
import { BrandMark } from "@/components/layout/brand-mark";
import { RailTip } from "@/components/shell/icon-rail";

function itemActive(pathname: string, href: string) {
  if (href === "/admin") return pathname === "/admin";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function groupOpen(pathname: string, href: string, children?: { href: string }[]) {
  if (itemActive(pathname, href)) return true;
  return children?.some((c) => itemActive(pathname, c.href)) ?? false;
}

const ENLACE = "flex w-full items-center gap-2.5 overflow-hidden rounded-lg px-2.5 py-2 text-sm";
const ENLACE_ACTIVO = "border border-border bg-background text-foreground shadow-[var(--admin-shadow-sm)]";
const ENLACE_INACTIVO = "text-muted-foreground hover:bg-accent hover:text-foreground";

/**
 * El sidebar de Tienda, al lado del rail principal.
 *
 * Se puede contraer a solo iconos (con su nombre al pasar el cursor) para darle
 * el ancho al contenido: el constructor de sitios lo necesita. El ancho se
 * anima y los textos se desvanecen sin salir del DOM, asi que los iconos no se
 * mueven y los lectores de pantalla siguen leyendo cada enlace. La eleccion se
 * recuerda en una cookie (lib/admin/sidebar). Debajo de `lg` no se pinta, como
 * antes: en el telefono la navegacion es la del menu movil.
 */
export function AdminSidebar({
  brandName,
  logoUrl,
  contraidoInicial = false,
}: {
  brandName: string;
  logoUrl?: string | null;
  /** Lo que dice la cookie, leida en el layout. */
  contraidoInicial?: boolean;
}) {
  const pathname = usePathname();
  // Grupos plegados a mano (Tienda y sus hijos), no el sidebar entero.
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [contraido, setContraido] = useState(contraidoInicial);
  const navId = useId();

  const footerActive = useMemo(
    () => ADMIN_FOOTER.some((item) => itemActive(pathname, item.href)),
    [pathname],
  );

  const alternar = () => {
    const nuevo = !contraido;
    setContraido(nuevo);
    recordarSidebar(nuevo);
  };

  // El texto de un enlace: invisible contraido, pero sigue siendo su nombre.
  const texto = (label: string, className?: string) => (
    <span
      className={cn(
        "min-w-0 truncate transition-opacity duration-200 motion-reduce:transition-none",
        contraido && "opacity-0",
        className,
      )}
    >
      {label}
    </span>
  );

  return (
    <aside
      data-contraido={contraido ? "" : undefined}
      className={cn(
        "relative z-20 hidden h-full shrink-0 flex-col border-r border-border bg-[var(--page)] transition-[width,min-width] duration-200 ease-out motion-reduce:transition-none lg:flex",
        contraido
          ? "w-[var(--admin-sidebar-w-contraido)] min-w-[var(--admin-sidebar-w-contraido)]"
          : "w-[var(--admin-sidebar-w)] min-w-[var(--admin-sidebar-w)]",
      )}
      aria-label="Navegacion de tienda"
    >
      <div
        className={cn(
          "flex h-14 shrink-0 items-center gap-2.5 border-b border-border",
          contraido ? "justify-center px-0" : "pl-4 pr-2.5",
        )}
      >
        {!contraido && (
          <div className="flex min-w-0 flex-1 items-center gap-2.5 overflow-hidden">
            <BrandMark logoUrl={logoUrl} name={brandName} showName={false} />
            <span className="truncate text-sm font-semibold">{brandName}</span>
          </div>
        )}
        <RailTip label={contraido ? "Expandir menu" : "Contraer menu"}>
          <button
            type="button"
            onClick={alternar}
            aria-expanded={!contraido}
            aria-controls={navId}
            aria-label={contraido ? "Expandir el menu de tienda" : "Contraer el menu de tienda"}
            className="flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            {contraido ? (
              <PanelLeftOpen className="size-4" aria-hidden />
            ) : (
              <PanelLeftClose className="size-4" aria-hidden />
            )}
          </button>
        </RailTip>
      </div>

      <nav
        id={navId}
        className={cn(
          "min-h-0 flex-1 px-3 py-4",
          // Contraido caben todos los iconos y los nombres salen por fuera.
          contraido ? "overflow-visible" : "overflow-y-auto overflow-x-hidden",
        )}
      >
        {ADMIN_NAV.map((section) => (
          <div key={section.title ?? "root"} className="mb-4">
            {section.title && (
              <p
                aria-hidden={contraido || undefined}
                className={cn(
                  "mb-2 overflow-hidden whitespace-nowrap px-2 text-[11px] font-medium tracking-wide text-subtle transition-opacity duration-200 motion-reduce:transition-none",
                  contraido && "opacity-0",
                )}
              >
                {section.title}
              </p>
            )}
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const hasChildren = Boolean(item.children?.length);
                const open =
                  collapsed[item.href] === undefined
                    ? groupOpen(pathname, item.href, item.children)
                    : !collapsed[item.href];
                const active = itemActive(pathname, item.href);

                // Contraido, un grupo es un enlace a su primera pantalla: no
                // hay donde desplegar los hijos.
                if (!hasChildren || contraido) {
                  const encendido = hasChildren ? groupOpen(pathname, item.href, item.children) : active;
                  return (
                    <li key={item.href}>
                      <RailTip label={item.label} mostrar={contraido}>
                        <Link
                          href={item.href}
                          aria-current={encendido ? "page" : undefined}
                          className={cn(
                            ENLACE,
                            "transition-all duration-150",
                            encendido ? ENLACE_ACTIVO : ENLACE_INACTIVO,
                          )}
                        >
                          <item.icon className="size-4 shrink-0" aria-hidden />
                          {texto(item.label)}
                        </Link>
                      </RailTip>
                    </li>
                  );
                }

                return (
                  <li key={item.href}>
                    <RailTip label={item.label} mostrar={false}>
                      <button
                        type="button"
                        aria-expanded={open}
                        onClick={() =>
                          setCollapsed((s) => ({
                            ...s,
                            [item.href]: s[item.href] === undefined ? open : !s[item.href],
                          }))
                        }
                        className={cn(ENLACE, "transition-colors", active ? ENLACE_ACTIVO : ENLACE_INACTIVO)}
                      >
                        <item.icon className="size-4 shrink-0" aria-hidden />
                        {texto(item.label, "flex-1 text-left")}
                        <ChevronDown
                          className={cn("size-4 shrink-0 transition-transform", open && "rotate-180")}
                          aria-hidden
                        />
                      </button>
                    </RailTip>
                    {open && (
                      <ul className="ml-3 mt-0.5 space-y-0.5 border-l border-border pl-3">
                        {item.children!.map((child) => (
                          <li key={child.href}>
                            <Link
                              href={child.href}
                              className={cn(
                                "block truncate rounded-lg px-2.5 py-1.5 text-sm transition-colors",
                                itemActive(pathname, child.href)
                                  ? "bg-background font-medium text-foreground shadow-[var(--admin-shadow-sm)]"
                                  : "text-muted-foreground hover:bg-accent hover:text-foreground",
                              )}
                            >
                              {child.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-border p-3">
        {ADMIN_FOOTER.map((item) => (
          <RailTip key={item.href} label={item.label} mostrar={contraido}>
            <Link
              href={item.href}
              className={cn(
                ENLACE,
                "transition-colors",
                footerActive || itemActive(pathname, item.href) ? ENLACE_ACTIVO : ENLACE_INACTIVO,
              )}
            >
              <item.icon className="size-4 shrink-0" aria-hidden />
              {texto(item.label)}
            </Link>
          </RailTip>
        ))}
      </div>
    </aside>
  );
}
