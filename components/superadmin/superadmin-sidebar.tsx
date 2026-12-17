"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";
import { SUPERADMIN_NAV, seccionActiva, type SuperAdminNavItem } from "@/lib/superadmin/nav";
import { LogoutButton } from "@/components/layout/logout-button";

/*
  Las secciones salen de SUPERADMIN_NAV y no de dos listas escritas aqui.

  Estaban escritas aqui, y paso lo de siempre: la lista de lib/superadmin/nav.ts
  -que existe justo para ser la unica- dejo de pintar nada cuando el layout
  empezo a devolver este shell antes de llegar al rail, y a partir de ahi una
  seccion nueva habia que acordarse de anadirla en dos sitios. Ahora el sidebar
  solo decide como se agrupa, con el `grupo` que trae cada fila.
*/
const PRINCIPAL = SUPERADMIN_NAV.filter((s) => s.grupo === "principal");
const ADMINISTRACION = SUPERADMIN_NAV.filter((s) => s.grupo === "administracion");

function SidebarItem({ item, active }: { item: SuperAdminNavItem; active: boolean }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex h-10 items-center gap-2.5 rounded-[var(--radius-sm)] px-3 text-[14px] font-medium transition-colors duration-150",
        active
          ? "bg-background text-[var(--sa-text-primary)] shadow-[var(--sa-shadow-card)]"
          : "text-[var(--sa-text-secondary)] hover:bg-[var(--sa-surface-selected)] hover:text-[var(--sa-text-primary)]",
      )}
    >
      <Icon
        className={cn("size-4 shrink-0", active ? "text-[var(--sa-text-primary)]" : "text-[var(--sa-icon)]")}
        strokeWidth={1.7}
        aria-hidden
      />
      <span className="truncate">{item.label}</span>
    </Link>
  );
}

function SidebarSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-5">
      <p className="mb-2 px-3 text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--sa-text-tertiary)]">
        {title}
      </p>
      <div className="space-y-0.5">{children}</div>
    </div>
  );
}

function OrganizationSwitcher({ name, role }: { name: string; role: string }) {
  const initials = name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <div className="flex h-14 items-center gap-2.5 rounded-[var(--radius-md)] border border-[var(--sa-border-soft)] bg-[var(--sa-sidebar-card)] px-3">
      <div className="flex size-8 shrink-0 items-center justify-center rounded-[var(--radius-xs)] border border-[var(--sa-border-soft)] bg-background text-[11px] font-semibold text-[var(--sa-text-secondary)]">
        {initials}
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-[11px] text-[var(--sa-text-tertiary)]">{role}</div>
        <div className="truncate text-[13px] font-medium text-[var(--sa-text-title)]">{name}</div>
      </div>
    </div>
  );
}

export function SuperadminSidebar({
  userName,
  userRole,
  onNavigate,
}: {
  userName: string;
  userRole: string;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();

  return (
    <aside
      className="flex h-full min-h-0 w-[220px] shrink-0 flex-col border-r border-[var(--border)] bg-[var(--sa-sidebar)] px-3 py-3"
      aria-label="Sidebar superadmin"
    >
      <OrganizationSwitcher name={userName} role={userRole} />

      <nav className="mt-2 min-h-0 flex-1 overflow-y-auto">
        <SidebarSection title="Main Menu">
          {PRINCIPAL.map((item) => (
            <div key={item.href} onClick={onNavigate}>
              <SidebarItem item={item} active={seccionActiva(pathname, item.href)} />
            </div>
          ))}
        </SidebarSection>

        <SidebarSection title="Management">
          {ADMINISTRACION.map((item) => (
            <div key={item.href} onClick={onNavigate}>
              <SidebarItem item={item} active={seccionActiva(pathname, item.href)} />
            </div>
          ))}
        </SidebarSection>
      </nav>

      <div className="mt-4 border-t border-[var(--border)] pt-3">
        <LogoutButton label="Cerrar sesión" />
      </div>
    </aside>
  );
}
