import Link from "next/link";
import { ChevronLeft } from "lucide-react";

import { cn } from "@/lib/utils";

/** "< Bandeja", el titulo y las pestanas de Ajustes de la bandeja, como en la app. */
export function CabeceraDeBandeja({
  activa,
  plantillas,
  automatico = false,
  acciones,
}: {
  activa: "canales" | "plantillas" | "automatico";
  /** Si quien mira puede cambiar lo que la bandeja hace sola. */
  automatico?: boolean;
  /** Si quien mira puede abrir las plantillas. */
  plantillas: boolean;
  acciones?: React.ReactNode;
}) {
  const pestanas = [
    { id: "canales", label: "Canales", href: "/ajustes/cuentas" },
    ...(automatico ? [{ id: "automatico", label: "Automático", href: "/ajustes/conversaciones" }] : []),
    { id: "avisos", label: "Avisos", href: "/ajustes/avisos" },
    ...(plantillas ? [{ id: "plantillas", label: "Plantillas", href: "/plantillas" }] : []),
  ];

  return (
    <div className="mb-6">
      {/* "Canales" tiene fila propia en el menu: no cuelga de la bandeja. */}
      {activa !== "canales" && (
        <Link href="/inbox" className="inline-flex items-center gap-0.5 text-[13px] font-medium hover:text-muted-foreground">
          <ChevronLeft className="size-4" aria-hidden />
          Bandeja
        </Link>
      )}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[28px] font-semibold tracking-[-0.02em]">
          {activa === "canales" ? "Canales" : "Ajustes de la bandeja"}
        </h1>
        {acciones}
      </div>
      <nav aria-label="Ajustes de la bandeja" className="mt-4 flex gap-2">
        {pestanas.map((p) => (
          <Link
            key={p.id}
            href={p.href}
            aria-current={p.id === activa ? "page" : undefined}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-[13px] transition-colors",
              p.id === activa
                ? "bg-foreground/[0.07] font-medium text-foreground"
                : "text-muted-foreground hover:bg-foreground/5",
            )}
          >
            {p.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
