"use client";

import { useState, useTransition } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { crearEnlaceDeConexionAction } from "@/lib/actions/conexion";

/** Para que otra persona conecte el numero sin entrar al panel. */
export function EnlaceDeConexion({ businessId }: { businessId: string }) {
  const [enlace, setEnlace] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);
  const [creando, crear] = useTransition();

  return (
    <div className="mb-4 rounded-xl border border-border p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm">
          <span className="font-medium">¿Lo conecta otra persona?</span>{" "}
          <span className="text-muted-foreground">Mándale un enlace: sirve una vez y dura 48 horas.</span>
        </p>
        <Button
          type="button"
          variant="secondary"
          disabled={creando}
          onClick={() =>
            crear(async () => {
              setError(null);
              setCopiado(false);
              const r = await crearEnlaceDeConexionAction(businessId);
              if (r.token) setEnlace(`${window.location.origin}/conectar/${r.token}`);
              else setError(r.error ?? "No se pudo crear el enlace");
            })
          }
        >
          {creando ? "Creando..." : enlace ? "Crear otro" : "Crear enlace"}
        </Button>
      </div>
      {error && <div className="mt-3"><Alert variant="error">{error}</Alert></div>}
      {enlace && (
        <div className="mt-3 flex gap-2">
          <Input readOnly value={enlace} aria-label="Enlace de conexión" onFocus={(e) => e.target.select()} />
          <Button type="button" onClick={() => void navigator.clipboard.writeText(enlace).then(() => setCopiado(true))}>
            {copiado ? "Copiado" : "Copiar"}
          </Button>
        </div>
      )}
    </div>
  );
}
