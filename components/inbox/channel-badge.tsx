import { cn } from "@/lib/utils";
import { canalLogo, INBOX_CANALES, type InboxCanal } from "@/lib/cuentas";

/**
 * Logo del canal en la esquina del avatar.
 *
 * Sin el, dos hilos del mismo contacto por WhatsApp e Instagram se ven
 * iguales. El punto de "sin leer" vive arriba a la derecha; este va abajo
 * para no pelearse.
 */
export function ChannelBadge({
  canal,
  className,
}: {
  canal: InboxCanal;
  className?: string;
}) {
  const src = canalLogo(canal);
  const label = INBOX_CANALES.find((c) => c.value === canal)?.label ?? "WhatsApp";

  return (
    <span
      title={label}
      aria-label={label}
      className={cn(
        "absolute -bottom-0.5 -right-0.5 flex size-4 items-center justify-center overflow-hidden rounded-full bg-white ring-2 ring-card",
        className,
      )}
    >
      <img src={src} alt="" width={16} height={16} className="size-full object-contain p-px" />
    </span>
  );
}
