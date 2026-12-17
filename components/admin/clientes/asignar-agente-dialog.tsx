"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Bot, UserX } from "lucide-react";

import { asignarAgenteAction } from "@/lib/actions/clientes";
import { solicitudDeSeleccion, type SeleccionDeClientes } from "@/lib/admin/clientes";
import { formatNumero } from "@/lib/format";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import type { CustomerAgentOption, CustomerFilters } from "@/types";

/** "Quitar el agente asignado": la opcion que no es ningun agente. */
const QUITAR = "__quitar__";

/**
 * Asignar un agente de IA a los clientes elegidos, o quitarselo (V269).
 *
 * Dos pasos: elegir y confirmar. Cuando uno de esos clientes escriba por
 * WhatsApp, lo atiende ese agente desde su siguiente atencion; una
 * conversacion en curso con otro agente no cambia. No toca el tipo de cliente
 * ni ningun otro dato.
 */
export function AsignarAgenteDialog({
  businessId,
  seleccion,
  filtros,
  elegidos,
  agentes,
  onClose,
  onHecho,
}: {
  businessId: string;
  seleccion: SeleccionDeClientes;
  filtros: CustomerFilters;
  elegidos: number;
  agentes: CustomerAgentOption[];
  onClose: () => void;
  /** Despues de asignar: quien lo abrio limpia la seleccion. */
  onHecho: () => void;
}) {
  const router = useRouter();
  const [elegido, setElegido] = useState<string | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [trabajando, startTrabajo] = useTransition();
  const enCurso = useRef(false);

  const agente = agentes.find((a) => a.agent.id === elegido)?.agent ?? null;
  const quitar = elegido === QUITAR;
  const clientes = `${formatNumero(elegidos)} ${elegidos === 1 ? "cliente" : "clientes"}`;

  function aplicar() {
    if (enCurso.current || elegido === null) return;
    enCurso.current = true;
    startTrabajo(async () => {
      try {
        setError(null);
        const r = await asignarAgenteAction(businessId, solicitudDeSeleccion(seleccion, filtros),
          quitar ? null : elegido);
        if (!r.ok) {
          setError(r.mensaje);
          setConfirmando(false);
          return;
        }
        const n = formatNumero(r.valor.customers);
        toast(
          r.valor.agent
            ? `${r.valor.agent.name} quedo asignado a ${n} ${r.valor.customers === 1 ? "cliente" : "clientes"}.`
            : `Se quito el agente asignado a ${n} ${r.valor.customers === 1 ? "cliente" : "clientes"}.`,
          "success",
        );
        onHecho();
        router.refresh();
        onClose();
      } finally {
        enCurso.current = false;
      }
    });
  }

  return (
    <Dialog
      title="Asignar agente"
      description={`${clientes} ${elegidos === 1 ? "elegido" : "elegidos"}.`}
      onClose={onClose}
      size="lg"
    >
      <div className="space-y-4">
        {error && <Alert variant="error">{error}</Alert>}

        {confirmando ? (
          <div className="space-y-4">
            <Alert variant="info" title={quitar ? "Quitar el agente asignado" : `Asignar a ${agente?.name ?? ""}`}>
              {quitar ? (
                <p>
                  {clientes} quedaran sin agente asignado: sus mensajes se enrutaran como siempre.
                </p>
              ) : (
                <p>
                  Cuando {elegidos === 1 ? "este cliente escriba" : "estos clientes escriban"} por WhatsApp, los
                  atendera {agente?.name} desde su siguiente atencion. Una conversacion en curso con otro agente no
                  cambia, y el tipo de cliente no se modifica.
                </p>
              )}
            </Alert>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setConfirmando(false)} disabled={trabajando}>
                Volver
              </Button>
              <Button onClick={aplicar} loading={trabajando} variant={quitar ? "destructive" : "primary"}>
                {quitar ? `Quitar a ${clientes}` : `Asignar a ${clientes}`}
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {agentes.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
                Tu negocio no tiene agentes de IA que atiendan WhatsApp. Crealos en Agentes para poder asignarlos.
              </p>
            ) : (
              <fieldset className="space-y-2">
                <legend className="sr-only">Agente</legend>
                {agentes.map((a) => (
                  <Opcion
                    key={a.agent.id}
                    valor={a.agent.id}
                    elegido={elegido}
                    onElegir={setElegido}
                    icono={<Bot className="size-4" aria-hidden />}
                    titulo={a.agent.name}
                    detalle={
                      `${formatNumero(a.customers)} ${a.customers === 1 ? "cliente asignado" : "clientes asignados"}` +
                      (a.agent.active ? "" : " · apagado o sin respuesta automatica: no atendera hasta encenderlo")
                    }
                    aviso={!a.agent.active}
                  />
                ))}
              </fieldset>
            )}
            <Opcion
              valor={QUITAR}
              elegido={elegido}
              onElegir={setElegido}
              icono={<UserX className="size-4" aria-hidden />}
              titulo="Quitar el agente asignado"
              detalle="Sus mensajes se enrutan como siempre."
            />
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={onClose}>
                Cancelar
              </Button>
              <Button onClick={() => setConfirmando(true)} disabled={elegido === null}>
                Continuar
              </Button>
            </div>
          </div>
        )}
      </div>
    </Dialog>
  );
}

function Opcion({
  valor,
  elegido,
  onElegir,
  icono,
  titulo,
  detalle,
  aviso,
}: {
  valor: string;
  elegido: string | null;
  onElegir: (v: string) => void;
  icono: React.ReactNode;
  titulo: string;
  detalle: string;
  aviso?: boolean;
}) {
  const marcado = elegido === valor;
  return (
    <label
      className={cn(
        "flex cursor-pointer items-start gap-3 rounded-xl border px-3 py-2.5 text-sm transition-colors",
        marcado ? "border-primary bg-primary/5" : "border-border hover:bg-accent/50",
      )}
    >
      <input
        type="radio"
        name="agente"
        value={valor}
        checked={marcado}
        onChange={() => onElegir(valor)}
        className="mt-1 accent-[var(--primary)]"
      />
      <span className="mt-0.5 text-muted-foreground">{icono}</span>
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{titulo}</span>
        <span className={cn("block text-xs", aviso ? "text-amber-700 dark:text-amber-400" : "text-muted-foreground")}>
          {detalle}
        </span>
      </span>
    </label>
  );
}
