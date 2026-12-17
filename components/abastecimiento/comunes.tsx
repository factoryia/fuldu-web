import { soloNumeros } from "@/lib/pedido-de-abastecimiento";
import { cn } from "@/lib/utils";
import type {
  EstadoDelPedido,
  InsumoDelPedido,
  ModalidadDelInsumo,
} from "@/types";

/** Lo que comparten las vistas del pedido de la sede: fechas, modalidades y los campos de cantidad. */

export const fechaLarga = (iso: string | null | undefined) =>
  iso
    ? new Date(`${iso}T12:00:00`).toLocaleDateString("es-CO", {
        weekday: "long",
        day: "numeric",
        month: "short",
      })
    : "—";

export const diaDeLaSemana = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString("es-CO", { weekday: "long" });

export const fechaCorta = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString("es-CO", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });

/** Como se llama cada estado del pedido en Control y con que color. */
export const ESTADO_DEL_PEDIDO: Record<
  EstadoDelPedido,
  { texto: string; variante: "warning" | "success" | "danger" }
> = {
  ENVIADO: { texto: "Por aprobar", variante: "warning" },
  APROBADO: { texto: "Aprobado", variante: "success" },
  DEVUELTO: { texto: "Devuelto", variante: "danger" },
  // Tarea 7: los pasos del traslado entre aprobar y despachar, y la entrega.
  TRASLADO_GUARDADO: { texto: "Traslado guardado", variante: "warning" },
  ALISTADO: { texto: "Alistado", variante: "warning" },
  DESPACHADO: { texto: "Enviado a la sede", variante: "success" },
  RECIBIDO: { texto: "Recibido", variante: "success" },
};

/** Como se llama cada modalidad en pantalla: de donde sale lo que se sugiere. */
export const MODALIDAD: Record<
  ModalidadDelInsumo,
  { titulo: string; clase: string }
> = {
  KARDEX: {
    titulo: "Del POS",
    clase: "bg-sky-500/10 text-sky-700 dark:text-sky-300",
  },
  MANUAL: {
    titulo: "Contado",
    clase: "bg-violet-500/10 text-violet-700 dark:text-violet-300",
  },
  FRECUENCIA: {
    titulo: "Por fecha",
    clase: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  },
};

export const modalidadDe = (i: InsumoDelPedido): ModalidadDelInsumo =>
  i.modalidad ?? "KARDEX";

/** Un boton de un toque: una razon, un filtro. */
export function Pastilla({
  activa = false,
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { activa?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={activa}
      className={cn(
        "inline-flex h-9 items-center rounded-full border px-4 text-sm transition-colors disabled:opacity-50",
        activa
          ? "border-foreground bg-foreground text-background"
          : "border-border bg-background hover:bg-muted",
        className,
      )}
      {...props}
    />
  );
}

/** Un campo de cantidad: solo numeros (digitos y un separador decimal). */
export function CampoDeCantidad({
  value,
  onCambio,
  alerta = false,
  className,
  ...props
}: Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange" | "value"> & {
  value: string;
  onCambio: (v: string) => void;
  alerta?: boolean;
}) {
  return (
    <input
      inputMode="decimal"
      autoComplete="off"
      value={value}
      onChange={(e) => onCambio(soloNumeros(e.target.value))}
      className={cn(
        "h-9 w-20 rounded-md border bg-background px-2 text-right text-sm font-semibold tabular-nums placeholder:font-normal placeholder:text-muted-foreground/70 disabled:opacity-60",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]",
        alerta ? "border-amber-600" : "border-border",
        className,
      )}
      {...props}
    />
  );
}
