"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

import { Button } from "@/components/ui/button";

/**
 * Valor de solo lectura con boton de copiar.
 *
 * Se usa para la URL del webhook: es larga, lleva un token dentro y escribirla
 * a mano es una fuente segura de errores.
 */
export function CopyField({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);

  return (
    <div className="space-y-1.5">
      <p className="text-sm font-medium">{label}</p>
      <div className="flex items-center gap-2">
        {/*
          `min-w-0` es lo que hace que `truncate` funcione de verdad: un item
          flexible no baja de su contenido minimo por defecto, y una URL sin
          espacios no tiene donde partirse, asi que empujaba el boton de copiar
          fuera del contenedor.
        */}
        <code className="min-w-0 flex-1 truncate rounded-lg border border-border bg-muted px-3 py-2 text-xs">
          {value}
        </code>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(value);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            } catch {
              // Sin permiso de portapapeles: el valor sigue siendo
              // seleccionable a mano, asi que no se muestra un error.
            }
          }}
        >
          {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
          {copied ? "Copiado" : "Copiar"}
        </Button>
      </div>
    </div>
  );
}
