"use client";

import { useState, useTransition } from "react";
import { RefreshCw, X } from "lucide-react";

import { connectAction } from "@/lib/actions/businesses";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

/**
 * Lo unico que este boton lee del negocio.
 *
 * Se declara asi y no como `Business` entero porque la fila del listado es mas
 * pequena que aquel -no lleva logo, ni color, ni modulos- y pedirle el agregado
 * completo obligaria a devolver campos que esa pantalla no pinta. `managed` es
 * opcional porque hoy ningun proveedor lo es: el backend lo devuelve siempre en
 * false y el listado ya no lo manda.
 */
type Conectable = {
  id: string;
  senderRef: string | null;
  managed?: boolean;
};

/**
 * Reintenta la conexion de un negocio que quedo en PENDING.
 *
 * El comportamiento cambia segun quien sea el dueno de la cuenta:
 *  - Gestionado (Chatwoot): un clic, la plataforma tiene todo lo que necesita.
 *  - Del cliente (YCloud): hay que volver a pedir las credenciales, porque el
 *    backend no las guarda hasta haberlas validado y por tanto no puede
 *    reintentar solo.
 *
 * La operacion es idempotente en el backend: pulsar dos veces no duplica nada.
 */
export function ConnectButton({ business }: { business: Conectable }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [apiKey, setApiKey] = useState("");
  const [senderPhone, setSenderPhone] = useState(business.senderRef ?? "");

  function run(credentials?: { apiKey?: string; senderPhone?: string }) {
    startTransition(async () => {
      setError(null);
      const result = await connectAction(business.id, credentials);
      if (result.ok) setOpen(false);
      else setError(result.message);
    });
  }

  if (business.managed) {
    return (
      <div className="flex flex-col items-end gap-1">
        <Button variant="outline" size="sm" loading={pending} onClick={() => run()}>
          {!pending && <RefreshCw aria-hidden />}
          {pending ? "Conectando..." : "Reintentar"}
        </Button>
        {error && <p className="max-w-56 text-right text-xs text-destructive">{error}</p>}
      </div>
    );
  }

  if (!open) {
    return (
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <RefreshCw aria-hidden />
        Conectar
      </Button>
    );
  }

  return (
    <div className="w-full max-w-xs space-y-3 rounded-xl border border-border bg-muted/40 p-3 text-left">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium">Credenciales de YCloud</p>
        <Button variant="ghost" size="icon" onClick={() => setOpen(false)} aria-label="Cancelar">
          <X aria-hidden />
        </Button>
      </div>

      <Field label="API key" htmlFor={`apiKey-${business.id}`}>
        <Input
          type="password"
          autoComplete="off"
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          className="font-mono text-xs"
        />
      </Field>

      <Field label="Numero remitente" htmlFor={`sender-${business.id}`}>
        <Input
          type="tel"
          placeholder="+573001112233"
          value={senderPhone}
          onChange={(e) => setSenderPhone(e.target.value)}
          className="font-mono text-xs"
        />
      </Field>

      {error && <p className="text-xs text-destructive">{error}</p>}

      <Button
        size="sm"
        className="w-full"
        loading={pending}
        disabled={!apiKey || !senderPhone}
        onClick={() => run({ apiKey, senderPhone })}
      >
        {pending ? "Validando..." : "Conectar"}
      </Button>
    </div>
  );
}
