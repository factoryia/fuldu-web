"use client";

import { useState } from "react";
import { Bell, Menu, Settings } from "lucide-react";

import type { Session } from "@/types";
import { Drawer } from "@/components/ui/drawer";
import { SuperadminSidebar } from "@/components/superadmin/superadmin-sidebar";
import { SuperadminBreadcrumb } from "@/components/superadmin/superadmin-breadcrumb";

export function SuperadminShell({
  user,
  children,
}: {
  user: Session;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="sa-shell flex h-dvh min-h-0 w-full overflow-hidden bg-page">
      <div className="hidden lg:flex">
        <SuperadminSidebar userName={user.name} userRole={user.role} />
      </div>

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-[var(--sa-border-soft)] bg-background px-6">
          <button
            type="button"
            className="inline-flex size-9 items-center justify-center rounded-full border border-[var(--sa-border-soft)] bg-background text-[var(--sa-icon)] shadow-[var(--sa-shadow-circle)] transition-colors hover:bg-[var(--accent)] lg:hidden"
            aria-label="Abrir menú"
            onClick={() => setOpen(true)}
          >
            <Menu className="size-4" aria-hidden />
          </button>

          <SuperadminBreadcrumb />

          <div className="flex items-center gap-2">
            <button
              type="button"
              className="inline-flex size-9 items-center justify-center rounded-full border border-[var(--sa-border-soft)] bg-background text-[var(--sa-icon)] shadow-[var(--sa-shadow-circle)] transition-colors hover:bg-[var(--accent)]"
              aria-label="Notificaciones"
            >
              <Bell className="size-[18px]" aria-hidden strokeWidth={1.6} />
            </button>
            <button
              type="button"
              className="inline-flex size-9 items-center justify-center rounded-full border border-[var(--sa-border-soft)] bg-background text-[var(--sa-icon)] shadow-[var(--sa-shadow-circle)] transition-colors hover:bg-[var(--accent)]"
              aria-label="Configuración"
              title={user.name}
            >
              <Settings className="size-[18px]" aria-hidden strokeWidth={1.6} />
            </button>
          </div>
        </header>

        <main className="min-h-0 flex-1 overflow-y-auto bg-page px-8 py-8">{children}</main>
      </div>

      <Drawer open={open} onClose={() => setOpen(false)} title="Menu" side="left">
        <div className="h-full">
          <SuperadminSidebar userName={user.name} userRole={user.role} onNavigate={() => setOpen(false)} />
        </div>
      </Drawer>
    </div>
  );
}
