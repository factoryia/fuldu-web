"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

/** Que partes ve quien entra (`verFlota`). */
export interface PartesDeFlota {
  vehiculos: boolean;
  conductores: boolean;
  contratos: boolean;
  programacion: boolean;
  misServicios: boolean;
}

/** Las pantallas de la flota. Son enlaces: cada una tiene su direccion y su permiso. */
export function PestanasDeFlota({ vehiculos, conductores, contratos, programacion, misServicios }: PartesDeFlota) {
  const pathname = usePathname();
  const pestanas = [
    { href: "/flota", label: "Vencimientos", ver: vehiculos || conductores },
    { href: "/flota/mis-servicios", label: "Mis servicios", ver: misServicios },
    { href: "/flota/programacion", label: "Programación", ver: programacion },
    { href: "/flota/mensual", label: "Asignación mensual", ver: programacion },
    { href: "/flota/vehiculos", label: "Vehículos", ver: vehiculos },
    { href: "/flota/conductores", label: "Conductores", ver: conductores },
    // Dice quien reviso que vehiculo: hacen falta los dos permisos.
    { href: "/flota/preoperacionales", label: "Preoperacional", ver: vehiculos && conductores },
    { href: "/flota/mantenimiento", label: "Mantenimiento", ver: vehiculos },
    { href: "/flota/clientes", label: "Clientes", ver: contratos },
    { href: "/flota/contratos", label: "Contratos", ver: contratos },
    { href: "/flota/requisitos", label: "Requisitos", ver: contratos },
    { href: "/flota/listas", label: "Listas", ver: vehiculos || conductores },
  ].filter((p) => p.ver);

  // La ficha de uno sigue siendo de su lista. La de un servicio, de la que lo trajo.
  const lista = pathname.startsWith("/flota/servicios/") ? (programacion ? "/flota/programacion" : "/flota/mis-servicios") : pathname;
  const actual = (href: string) => lista === href || (href !== "/flota" && lista.startsWith(`${href}/`));

  return (
    <nav aria-label="Flota" className="mb-6 flex gap-1 overflow-x-auto border-b border-border">
      {pestanas.map((p) => (
        <Link
          key={p.href}
          href={p.href}
          aria-current={actual(p.href) ? "page" : undefined}
          className={cn(
            "relative shrink-0 px-3 pb-2.5 pt-1 text-sm font-medium transition-colors",
            actual(p.href)
              ? "text-foreground after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-foreground"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {p.label}
        </Link>
      ))}
    </nav>
  );
}
