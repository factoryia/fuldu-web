"use client";

import { Suspense } from "react";
import { usePathname } from "next/navigation";

import { muestraSidebar } from "@/lib/shell";
import { MainNav } from "./main-nav";
import type { ProductModule } from "@/lib/modulos";
import type { Role } from "@/types";
import type { InboxCanal } from "@/lib/cuentas";

/**
 * El sidebar de 235 px, solo donde toca.
 *
 * Sin este corte, Inicio heredaba el menu de Chats (canales, archivadas) y
 * el tablero quedaba aplastado. usePathname no suspende: se decide antes de
 * montar MainNav, que si lee searchParams.
 */
export function ShellNav({
  sinLeer,
  sinLeerPorCanal,
  archivadas,
  modules,
  role,
  permissions,
  correoConectado,
}: {
  sinLeer: number;
  sinLeerPorCanal?: Partial<Record<InboxCanal, number>>;
  archivadas: number;
  modules?: readonly ProductModule[];
  role: Role;
  permissions?: readonly string[];
  correoConectado?: boolean;
}) {
  const pathname = usePathname();

  /*
    El sidebar de 235 px es de un negocio: canales, plantillas, ajustes de la
    empresa. Un super admin no tiene negocio propio, asi que no le corresponde
    ninguno de los dos menus que sabe pintar MainNav.

    Se corta por ROL y no por ruta a proposito. Cortar por ruta dejaria la
    puerta abierta: bastaba con abrir /ajustes -que el rail le ofrecia hasta
    ahora- para que MainNav le montara el menu de Ajustes de cliente entero,
    porque MANAGE_SETTINGS lo cumple todo el que no sea asesor. Sus tres
    secciones viven en el rail y en el menu de movil.
  */
  if (role === "SUPER_ADMIN") return null;

  if (!muestraSidebar(pathname)) return null;

  return (
    <Suspense fallback={<div className="hidden w-[200px] shrink-0 border-r border-border lg:block" />}>
      <MainNav
        sinLeer={sinLeer}
        sinLeerPorCanal={sinLeerPorCanal}
        archivadas={archivadas}
        modules={modules}
        role={role}
        permissions={permissions}
        correoConectado={correoConectado}
      />
    </Suspense>
  );
}
