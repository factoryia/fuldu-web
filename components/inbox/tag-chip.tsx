import type { Tag } from "@/types";

/**
 * Etiqueta pintada.
 *
 * El color viene del negocio, asi que va por `style` y no por clase: Tailwind
 * genera su CSS leyendo el codigo, y un color que solo existe en la base de
 * datos nunca llegaria a compilarse.
 *
 * El fondo es el mismo color a baja opacidad. Asi cualquier color elegido
 * conserva contraste con su propio texto, sin obligar a nadie a pensar en
 * accesibilidad al elegir un tono.
 */
export function TagChip({ tag, onRemove }: { tag: Tag; onRemove?: () => void }) {
  return (
    <span
      style={{ color: tag.color, backgroundColor: `${tag.color}1f` }}
      className="inline-flex max-w-[140px] items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium"
    >
      <span className="truncate">{tag.name}</span>
      {onRemove && (
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onRemove();
          }}
          aria-label={`Quitar ${tag.name}`}
          className="shrink-0 opacity-60 transition-opacity hover:opacity-100"
        >
          ×
        </button>
      )}
    </span>
  );
}
