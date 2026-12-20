"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

import { Button } from "@/components/ui/button";
import { toast } from "@/lib/toast";

/**
 * Como conectar un cliente de IA a este negocio.
 *
 * <h3>Dos campos y ya</h3>
 *
 * La version anterior de esta pantalla le pedia al dueno clonar el
 * repositorio, instalar Node y arrancar un proceso con variables de entorno.
 * Eso vale para quien programa; un restaurante no lo va a hacer nunca, y
 * escribirlo en una pantalla de Ajustes es admitir que la funcion no existe.
 *
 * mezzi aloja el servidor. Lo unico que sale de aqui es una direccion y la
 * llave del negocio, que es lo maximo que se le puede pedir a alguien que solo
 * quiere que su asistente le conteste los chats.
 */
const URL_MCP = "https://api.mezzi.app/mcp";

export function ConexionMcp({ tieneLlave }: { tieneLlave: boolean }) {
  return (
    <div className="space-y-4">
      <Paso n={1} titulo="Copia esta direccion">
        <Bloque texto={URL_MCP} />
        <p className="mt-2 text-xs text-muted-foreground">
          Si el otro programa te pregunta el tipo de conexion, elige{" "}
          <strong>Streamable HTTP</strong>.
        </p>
      </Paso>

      <Paso n={2} titulo="Pega tu llave donde te la pida">
        <p className="text-sm text-muted-foreground">
          {tieneLlave
            ? "La que creaste en Llaves de API. Empieza por mzk_."
            : "Todavia no tienes ninguna: creala arriba, en Llaves de API."}
        </p>
        <div className="mt-3 space-y-3 rounded-lg border border-border p-3">
          <Opcion titulo="Si te deja poner una cabecera (mejor)">
            <Bloque texto={"Authorization: Bearer mzk_tu_llave"} />
          </Opcion>
          <Opcion titulo="Si solo te deja poner una direccion">
            <Bloque texto={`${URL_MCP}?key=mzk_tu_llave`} />
            <p className="mt-2 text-xs text-muted-foreground">
              Funciona igual, pero la llave queda escrita en los registros de
              cualquier servidor por el que pase. Usa la cabecera si puedes.
            </p>
          </Opcion>
        </div>
      </Paso>

      <p className="text-xs text-muted-foreground">
        No hay nada que instalar ni que dejar corriendo. El servidor lo aloja
        fuldu; tu llave es lo que le dice de que negocio hablar.
      </p>
    </div>
  );
}

function Paso({ n, titulo, children }: { n: number; titulo: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border border-border text-xs tabular-nums text-muted-foreground">
        {n}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{titulo}</p>
        <div className="mt-2">{children}</div>
      </div>
    </div>
  );
}

function Opcion({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs font-medium text-muted-foreground">{titulo}</p>
      <div className="mt-1.5">{children}</div>
    </div>
  );
}

function Bloque({ texto }: { texto: string }) {
  const [copiado, setCopiado] = useState(false);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      // Sin permiso de portapapeles el texto sigue en pantalla y se puede
      // seleccionar. Un error aqui sugeriria que algo mas grave fallo.
      toast.info("Copialo a mano: el navegador no dio permiso al portapapeles.");
    }
  }

  return (
    <div className="relative">
      <pre className="overflow-x-auto rounded-lg border border-border bg-muted/40 px-3 py-2.5 pr-12 font-mono text-xs leading-relaxed">
        {texto}
      </pre>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={copiar}
        className="absolute right-1.5 top-1.5"
        aria-label="Copiar"
      >
        {copiado ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
      </Button>
    </div>
  );
}
