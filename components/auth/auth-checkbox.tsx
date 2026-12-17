import { Check } from "lucide-react";

/**
 * Casilla minimalista.
 *
 * Sigue siendo un <input type="checkbox"> real bajo el estilo: `appearance-none`
 * le quita el dibujo del navegador pero conserva el foco, la barra espaciadora
 * y el anuncio del lector de pantalla. La marca es un hermano posicionado que
 * aparece con `peer-checked`, no un icono controlado por estado de React.
 */
export function AuthCheckbox({
  name,
  label,
  defaultChecked,
}: {
  name: string;
  label: string;
  defaultChecked?: boolean;
}) {
  return (
    <label className="flex cursor-pointer select-none items-center gap-3">
      <span className="relative inline-flex size-5 shrink-0 items-center justify-center">
        <input
          type="checkbox"
          name={name}
          defaultChecked={defaultChecked}
          className="peer size-5 cursor-pointer appearance-none rounded-md border border-auth-line bg-auth-card transition-colors checked:border-auth-action checked:bg-auth-action"
        />
        <Check
          className="pointer-events-none absolute left-1/2 top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 text-auth-action-fg opacity-0 transition-opacity peer-checked:opacity-100"
          strokeWidth={3.5}
          aria-hidden
        />
      </span>
      <span className="text-[length:var(--auth-meta-size)] text-auth-subtle">{label}</span>
    </label>
  );
}
