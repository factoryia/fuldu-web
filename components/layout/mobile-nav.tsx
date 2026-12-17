"use client";

import { Suspense, useState } from "react";
import { Menu, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Brand, NavLinks } from "./nav-links";
import type { ProductModule } from "@/lib/modulos";
import type { Role } from "@/types";
import type { InboxCanal } from "@/lib/cuentas";

/** Navegacion en movil: la barra lateral se oculta y se abre bajo demanda. */
export function MobileNav({
  role,
  permissions = [],
  modules = [],
  sinLeer = 0,
  sinLeerPorCanal = {},
  archivadas = 0,
  correoConectado = false,
  logoUrl,
  brandName,
}: {
  role: Role;
  permissions?: readonly string[];
  modules?: readonly ProductModule[];
  sinLeer?: number;
  sinLeerPorCanal?: Partial<Record<InboxCanal, number>>;
  archivadas?: number;
  correoConectado?: boolean;
  logoUrl?: string | null;
  brandName?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="lg:hidden">
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setOpen(true)}
        aria-label="Abrir navegacion"
      >
        <Menu aria-hidden />
      </Button>

      {open && (
        <div className="fixed inset-0 z-50 flex">
          <button
            className="absolute inset-0 bg-black/40"
            onClick={() => setOpen(false)}
            aria-label="Cerrar navegacion"
            tabIndex={-1}
          />
          <aside className="relative flex h-full max-h-dvh w-72 flex-col border-r border-border bg-background">
            <div className="flex shrink-0 items-center justify-between gap-2 px-4 py-4">
              <Brand logoUrl={logoUrl} name={brandName} />
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setOpen(false)}
                aria-label="Cerrar navegacion"
              >
                <X aria-hidden />
              </Button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-6">
              <Suspense fallback={null}>
                <NavLinks
                  role={role}
                  permissions={permissions}
                  modules={modules}
                  sinLeer={sinLeer}
                  sinLeerPorCanal={sinLeerPorCanal}
                  archivadas={archivadas}
                  correoConectado={correoConectado}
                  onNavigate={() => setOpen(false)}
                />
              </Suspense>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
