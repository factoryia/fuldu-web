"use client";

import { useState } from "react";

import { MetaSignupButton } from "@/components/cuentas/meta-signup-button";
import { Alert } from "@/components/ui/alert";
import type { MetaSetup } from "@/types";

const OPCIONES = [
  ["api", "Un número nuevo", "Que no esté en ningún WhatsApp y pueda recibir un SMS o una llamada."],
  ["coexistencia", "El de mi celular", "Ya lo usas en WhatsApp Business y el celular sigue funcionando."],
] as const;

export function ConectarConEnlace({ token, setup }: { token: string; setup: MetaSetup }) {
  const [listo, setListo] = useState<string | null>(null);

  if (listo) return <Alert variant="success">{listo} Ya puedes cerrar esta página.</Alert>;

  return (
    <div className="space-y-3">
      {OPCIONES.map(([modo, titulo, detalle]) => (
        <section key={modo} className="rounded-2xl border border-border bg-card p-4">
          <h2 className="font-semibold">{titulo}</h2>
          <p className="mb-3 mt-1 text-sm text-muted-foreground">{detalle}</p>
          <MetaSignupButton
            businessId=""
            conEnlace={token}
            setup={setup}
            modo={modo}
            etiqueta="Conectar con Facebook"
            compacto
            onConnected={() => setListo("Tu WhatsApp quedó conectado.")}
            onAmbiguous={() =>
              setListo("Tu cuenta quedó vinculada. Como tiene varios números, quien te envió el enlace elige cuál usar.")
            }
          />
        </section>
      ))}
    </div>
  );
}
