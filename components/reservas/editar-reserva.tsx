"use client";

import { createContext, useContext, useState, useTransition } from "react";
import { Armchair, Copy, PartyPopper, Pencil } from "lucide-react";

import { asignarMesaAction, editarReservaAction, resumenDeReservaAction } from "@/lib/actions/reservas";
import { fechaYHoraLocales, pesos } from "@/lib/reservas-decoracion";
import { toast } from "@/lib/toast";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { DecorationPackage, Reservation } from "@/types";

/**
 * Lo que las tarjetas de reserva necesitan y no es de la reserva: los
 * paquetes de decoracion y si quien mira puede editar. Va en contexto para no
 * pasarlo por el tablero, el calendario y la lista.
 */
export const ReservasContexto = createContext<{
  businessId: string;
  paquetes: DecorationPackage[];
  puedeEditar: boolean;
  /** STATUS_RESERVAS (permisos v2): mover de estado, marcar que no vino, cancelar. */
  puedeEstado?: boolean;
  onCambio?: (r: Reservation) => void;
}>({ businessId: "", paquetes: [], puedeEditar: false, puedeEstado: true });

/** Motivo y decoracion de la reserva, en una linea corta. */
export function DetallesDeReserva({ r }: { r: Reservation }) {
  if (!r.occasion && !r.decorationName) return null;
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
      {r.occasion && <span>🎊 {r.occasion}</span>}
      {r.decorationName && (
        <span className="inline-flex items-center gap-1 text-pink-600 dark:text-pink-400">
          <PartyPopper className="size-3" aria-hidden />
          {r.decorationName} · {pesos(r.decorationPriceCents)}
          {r.decorationDepositCents ? ` (abono ${pesos(r.decorationDepositCents)})` : ""}
        </span>
      )}
    </p>
  );
}

/**
 * La mesa o zona de la reserva ("Mesa 16", "Party 1", "Malecón"). La asigna el
 * equipo, como en la columna del formulario de Google que usaba Pachamama:
 * sin asignar dice "Por asignar". Se edita en la misma tarjeta: Enter o salir
 * del campo guarda, Escape deshace.
 */
export function MesaDeReserva({ r }: { r: Reservation }) {
  const { businessId, onCambio } = useContext(ReservasContexto);
  const [editando, setEditando] = useState(false);
  const [valor, setValor] = useState(r.table ?? "");
  const [guardando, startTransition] = useTransition();

  function guardar() {
    const nueva = valor.trim();
    setEditando(false);
    if (nueva === (r.table ?? "")) return;
    startTransition(async () => {
      const res = await asignarMesaAction(businessId, r.id, nueva);
      if (!res.ok) {
        toast.error(res.message);
        setValor(r.table ?? "");
        return;
      }
      onCambio?.(res.reservation);
    });
  }

  if (editando) {
    return (
      <input
        autoFocus
        aria-label={`Mesa o zona de ${r.displayName}`}
        value={valor}
        maxLength={60}
        placeholder="Mesa 16, Party 1…"
        onChange={(e) => setValor(e.target.value)}
        onBlur={guardar}
        onKeyDown={(e) => {
          if (e.key === "Enter") guardar();
          if (e.key === "Escape") {
            setValor(r.table ?? "");
            setEditando(false);
          }
        }}
        className="h-6 w-32 rounded-md border border-border bg-background px-1.5 text-xs"
      />
    );
  }

  return (
    <button
      type="button"
      onClick={() => setEditando(true)}
      disabled={guardando}
      aria-label={`Mesa de ${r.displayName}: ${r.table ?? "por asignar"}. Cambiar`}
      className={
        r.table
          ? "inline-flex items-center gap-1 rounded-md bg-emerald-50 px-1.5 py-0.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950 dark:text-emerald-300"
          : "inline-flex items-center gap-1 rounded-md border border-dashed border-border px-1.5 py-0.5 text-xs text-muted-foreground hover:text-foreground"
      }
    >
      <Armchair className="size-3" aria-hidden />
      {guardando ? "Guardando…" : (r.table ?? "Por asignar")}
    </button>
  );
}

/**
 * Editar una reserva que ya existe: cuando el cliente pide el cambio por
 * telefono o por fuera del chat. Cambia la MISMA reserva y queda en la
 * bitacora. Solo para quien tiene el permiso "Editar reservas".
 */
export function EditarReserva({ r }: { r: Reservation }) {
  const { businessId, paquetes, puedeEditar, onCambio } = useContext(ReservasContexto);
  const [abierto, setAbierto] = useState(false);

  if (!puedeEditar || r.status !== "CONFIRMED") return null;

  return (
    <>
      <Button variant="ghost" size="sm" onClick={() => setAbierto(true)} aria-label={`Editar la reserva de ${r.displayName}`}>
        <Pencil aria-hidden />
        Editar
      </Button>
      {abierto && (
        <FormularioDeEdicion
          businessId={businessId}
          r={r}
          paquetes={paquetes}
          onCerrar={() => setAbierto(false)}
          onGuardada={(nueva) => {
            onCambio?.(nueva);
            setAbierto(false);
          }}
        />
      )}
    </>
  );
}

function FormularioDeEdicion({
  businessId,
  r,
  paquetes,
  onCerrar,
  onGuardada,
}: {
  businessId: string;
  r: Reservation;
  paquetes: DecorationPackage[];
  onCerrar: () => void;
  onGuardada: (r: Reservation) => void;
}) {
  const inicio = fechaYHoraLocales(r.startsAt);
  const [nombre, setNombre] = useState(r.guestName);
  const [fecha, setFecha] = useState(inicio.fecha);
  const [hora, setHora] = useState(inicio.hora);
  const [personas, setPersonas] = useState(String(r.partySize));
  const [decoracion, setDecoracion] = useState(
    r.decorationPackageId ?? (r.decoration ? "si" : ""),
  );
  const [motivo, setMotivo] = useState(r.occasion ?? "");
  const [notas, setNotas] = useState(r.notes ?? "");
  const [error, setError] = useState<string | null>(null);
  const [guardando, startGuardar] = useTransition();
  const [copiando, startCopiar] = useTransition();

  // Un paquete que ya no esta activo sigue apareciendo en la reserva que lo tiene.
  const opciones = paquetes.filter((p) => p.active || p.id === r.decorationPackageId);
  const elegido = paquetes.find((p) => p.id === decoracion);
  const sigueElDeAntes = decoracion === r.decorationPackageId && r.decorationName;

  const guardar = () =>
    startGuardar(async () => {
      setError(null);
      const res = await editarReservaAction(businessId, r.id, {
        guestName: nombre,
        fecha,
        hora,
        partySize: Number(personas),
        decoracion,
        occasion: motivo,
        notes: notas,
        eventId: null,
      });
      if (!res.ok) {
        setError(res.message);
        return;
      }
      toast.success("Reserva actualizada.");
      onGuardada(res.reservation);
    });

  const copiarResumen = () =>
    startCopiar(async () => {
      const res = await resumenDeReservaAction(businessId, r.id);
      if (!res.ok) {
        toast.error(res.message);
        return;
      }
      try {
        await navigator.clipboard.writeText(res.text);
        toast.success("Resumen copiado: pegalo en el chat del cliente.");
      } catch {
        toast.error("El navegador no dejo copiar.");
      }
    });

  return (
    <Dialog
      title={`Editar la reserva de ${r.displayName}`}
      description="Para los cambios que pide el cliente por telefono o por fuera del chat. Se cambia esta misma reserva."
      onClose={onCerrar}
      size="lg"
    >
      <div className="w-full space-y-4">
        {error && <Alert variant="error">{error}</Alert>}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nombre" htmlFor="editar-nombre">
            <Input id="editar-nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={255} />
          </Field>
          <Field label="Personas" htmlFor="editar-personas">
            <Input
              id="editar-personas"
              type="number"
              min={1}
              max={100}
              value={personas}
              onChange={(e) => setPersonas(e.target.value)}
            />
          </Field>
          <Field label="Dia" htmlFor="editar-fecha">
            <Input id="editar-fecha" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
          </Field>
          <Field label="Hora" htmlFor="editar-hora">
            <Input id="editar-hora" type="time" value={hora} onChange={(e) => setHora(e.target.value)} />
          </Field>
          <Field label="Decoracion" htmlFor="editar-decoracion">
            <select
              id="editar-decoracion"
              value={decoracion}
              onChange={(e) => setDecoracion(e.target.value)}
              className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
            >
              <option value="">Sin decoracion</option>
              <option value="si">Con decoracion (sin paquete elegido)</option>
              {opciones.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} · {pesos(p.priceCents)}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Motivo" htmlFor="editar-motivo" hint="Cumpleanos, aniversario... Sale como Tipo de evento.">
            <Input id="editar-motivo" value={motivo} onChange={(e) => setMotivo(e.target.value)} maxLength={80} />
          </Field>
        </div>

        {(elegido || sigueElDeAntes) && (
          <p className="rounded-lg bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
            {sigueElDeAntes
              ? `${r.decorationName}: ${pesos(r.decorationPriceCents)}, abono ${pesos(r.decorationDepositCents)} (el precio con el que se eligio).`
              : `${elegido!.name}: ${pesos(elegido!.priceCents)}, abono del ${elegido!.depositPercent} %: ${pesos(elegido!.depositCents)}.`}
          </p>
        )}

        <Field
          label="Indicaciones especiales"
          htmlFor="editar-notas"
          hint="Alergias, restricciones, algo que no puede comer, pedidos para la atencion."
        >
          <textarea
            id="editar-notas"
            value={notas}
            onChange={(e) => setNotas(e.target.value)}
            maxLength={1000}
            rows={3}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </Field>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <Button variant="ghost" size="sm" onClick={copiarResumen} loading={copiando}>
            {!copiando && <Copy aria-hidden />}
            Copiar resumen para el cliente
          </Button>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={onCerrar}>
              Cancelar
            </Button>
            <Button onClick={guardar} loading={guardando}>
              Guardar cambios
            </Button>
          </div>
        </div>
      </div>
    </Dialog>
  );
}
