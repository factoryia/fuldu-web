import Link from "next/link";

import { cn } from "@/lib/utils";

/**
 * Las pestanas de la ficha de un negocio.
 *
 * <b>Enlaces y no estado del navegador</b>, por lo mismo que en el Registro del
 * negocio: Equipo y Registro traen sus propias filas del servidor -son otros
 * dos endpoints- y un `useState` obligaria a pedirlas siempre para ensenar
 * General. Ademas la pestana vive en la URL: soporte puede pegarle a un
 * companero el enlace de "los canales de este cliente" y abre donde debe.
 *
 * `page` no se conserva al cambiar de pestana a proposito: solo el Registro
 * pagina, y llegar a el en la pagina 7 porque asi quedo otra cosa ensenaria una
 * lista vacia sin explicar por que.
 */
export function FichaTabs({ businessId, activa }: { businessId: string; activa: Vista }) {
  return (
    <div
      className="mb-6 flex flex-wrap gap-1 border-b border-border"
      role="tablist"
      aria-label="Secciones de la ficha"
    >
      {PESTANAS.map((p) => (
        <Link
          key={p.id}
          href={rutaDe(businessId, p.id)}
          role="tab"
          aria-selected={activa === p.id}
          className={cn(
            "relative -mb-px px-3 pb-2.5 pt-1 text-sm font-medium transition-colors",
            activa === p.id
              ? "text-foreground after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-foreground"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {p.label}
        </Link>
      ))}
    </div>
  );
}

export type Vista =
  | "general"
  | "plan"
  | "modulos"
  | "herramientas-agentes"
  | "agentes"
  | "herramientas"
  | "ia"
  | "canales"
  | "equipo"
  | "registro";

const PESTANAS: { id: Vista; label: string }[] = [
  { id: "general", label: "General" },
  // Plan antes que Modulos: el plan dice que tiene contratado el cliente y los
  // modulos que le esta viendo. Se lee en ese orden cuando alguien reclama.
  { id: "plan", label: "Plan" },
  { id: "modulos", label: "Modulos" },
  // Que herramientas del catalogo tienen los agentes de CLIENTES de este negocio
  // (gobierno de herramientas, fase 3). Aparte de "Asistente", que es el
  // asistente interno del equipo: son dos configuraciones y dos tablas.
  { id: "herramientas-agentes", label: "Herramientas de agentes" },
  // Sus agentes, uno por uno: propiedades y herramientas asignadas (fase 4).
  // Aparte de la disponibilidad del negocio (arriba) y del asistente (abajo).
  { id: "agentes", label: "Agentes" },
  // Detras de Modulos porque es la misma pregunta un nivel mas abajo: alli se
  // decide que pantallas tiene el negocio y aqui que puede hacer su asistente.
  // Las dos son lo que la plataforma le vende, y se leen en ese orden.
  { id: "herramientas", label: "Asistente" },
  // Junto al Asistente: es lo que ese asistente gasta.
  { id: "ia", label: "Cupo de IA" },
  { id: "canales", label: "Canales" },
  { id: "equipo", label: "Equipo" },
  { id: "registro", label: "Registro" },
];

export function rutaDe(businessId: string, vista: Vista): string {
  return vista === "general"
    ? `/negocios/${businessId}`
    : `/negocios/${businessId}?vista=${vista}`;
}

/** La pestana pedida, o General si viene cualquier otra cosa en la URL. */
export function vistaDe(valor: string | undefined): Vista {
  return PESTANAS.some((p) => p.id === valor) ? (valor as Vista) : "general";
}
