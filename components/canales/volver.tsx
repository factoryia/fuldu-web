"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronLeft } from "lucide-react";

/** En la pantalla de un canal no hay segunda columna: esta es la salida. */
export function VolverACanales() {
  if (usePathname() === "/ajustes/cuentas") return null;
  return (
    <Link
      href="/ajustes/cuentas"
      className="inline-flex shrink-0 items-center gap-0.5 self-start px-5 pt-4 text-[13px] font-medium hover:text-muted-foreground"
    >
      <ChevronLeft className="size-4" aria-hidden />
      Ajustes de la bandeja
    </Link>
  );
}
