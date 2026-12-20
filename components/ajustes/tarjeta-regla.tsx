import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { CajaModal } from "@/components/ui/caja-modal";

/**
 * Una respuesta automatica de la bandeja: se entiende cerrada (que hace y si
 * esta activada) y sus opciones solo aparecen al abrirla.
 */
export function TarjetaRegla({
  icono: Icono,
  titulo,
  para,
  activa,
  children,
}: {
  icono: LucideIcon;
  titulo: string;
  para: string;
  activa: boolean;
  children: React.ReactNode;
}) {
  return (
    <CajaModal
      titulo={titulo}
      icono={<Icono className="size-4" aria-hidden />}
      resumen={
        <span
          className={cn(
            "rounded-full px-2 py-0.5 text-[11px] font-medium",
            activa ? "bg-primary/10 text-primary" : "bg-foreground/[0.06] text-muted-foreground",
          )}
        >
          {activa ? "Activado" : "Apagado"}
        </span>
      }
    >
      <p className="mb-4 text-[13px] text-muted-foreground">{para}</p>
      {children}
    </CajaModal>
  );
}
