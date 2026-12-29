"use client";

import { useState, useTransition, type FormEvent } from "react";

import { finalizarServicioAction, iniciarServicioAction } from "@/lib/actions/programacion";
import { camposDe, miles } from "@/lib/flota";
import { COMBUSTIBLE_DE_SERVICIO } from "@/lib/programacion";
import { Firma } from "@/components/flota/firma";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SelectNative } from "@/components/ui/select-native";
import type { CombustibleDeServicio, Servicio } from "@/types";

const SIN_CONEXION = "No se pudo enviar. Revisa tu conexión e intenta de nuevo.";
const AREA = "admin-control h-auto w-full py-2";

interface Props {
  businessId: string;
  servicio: Servicio;
  onCerrar: () => void;
}

const Pie = ({ form, enviando, accion, onCerrar }: { form: string; enviando: boolean; accion: string; onCerrar: () => void }) => (
  <div className="flex justify-end gap-2">
    <Button variant="ghost" type="button" onClick={onCerrar}>
      Cancelar
    </Button>
    <Button type="submit" form={form} loading={enviando}>
      {accion}
    </Button>
  </div>
);

/** Con cuanto sale. El kilometraje viene del preoperacional. */
export function IniciarServicio({ businessId, servicio, onCerrar }: Props) {
  const [error, setError] = useState<string | null>(null);
  const [enviando, startTransition] = useTransition();

  function iniciar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const campo = camposDe(e.currentTarget);
    setError(null);
    startTransition(async () => {
      const r = await iniciarServicioAction(businessId, servicio.id, {
        kilometraje: Number(campo("kilometraje")),
        combustible: campo("combustible") as CombustibleDeServicio,
        notas: campo("notas"),
      }).catch(() => ({ ok: false as const, message: SIN_CONEXION }));
      if (r.ok) onCerrar();
      else setError(r.message);
    });
  }

  return (
    <Dialog
      title={`Iniciar ${servicio.numero}`}
      onClose={onCerrar}
      footer={<Pie form="servicio-iniciar" enviando={enviando} accion="Iniciar servicio" onCerrar={onCerrar} />}
    >
      <form id="servicio-iniciar" aria-label="Iniciar servicio" onSubmit={iniciar} className="space-y-4">
        {error && <Alert variant="error">{error}</Alert>}
        <Field label="Kilometraje de inicio *" htmlFor="ini-km">
          <Input
            className="h-10"
            name="kilometraje"
            type="number"
            inputMode="numeric"
            required
            min={0}
            max={5_000_000}
            defaultValue={servicio.preoperacional?.kilometraje ?? ""}
          />
        </Field>
        <Field label="Tipo de combustible *" htmlFor="ini-combustible">
          <SelectNative name="combustible" required defaultValue="">
            <option value="">Elige uno</option>
            {Object.entries(COMBUSTIBLE_DE_SERVICIO).map(([valor, label]) => (
              <option key={valor} value={valor}>
                {label}
              </option>
            ))}
          </SelectNative>
        </Field>
        <Field label="Notas" htmlFor="ini-notas">
          <textarea name="notas" rows={2} maxLength={1000} className={AREA} />
        </Field>
      </form>
    </Dialog>
  );
}

/** Como termino, y la firma de quien lo recibio. */
export function FinalizarServicio({ businessId, servicio, onCerrar }: Props) {
  const [firma, setFirma] = useState<Blob | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [enviando, startTransition] = useTransition();
  const salio = servicio.inicio?.kilometraje ?? 0;

  function finalizar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const campo = camposDe(e.currentTarget);
    if (!firma) return setError("Falta la firma de quien recibe.");
    setError(null);
    const galones = campo("galones");
    const datos = {
      kilometraje: Number(campo("kilometraje")),
      galones: galones ? Number(galones) : null,
      origen: campo("origen") ?? "",
      origenDetalle: campo("origenDetalle"),
      destino: campo("destino") ?? "",
      destinoDetalle: campo("destinoDetalle"),
      recibe: campo("recibe") ?? "",
      recibeDocumento: campo("recibeDocumento") ?? "",
      notas: campo("notas"),
    };
    startTransition(async () => {
      const r = await finalizarServicioAction(businessId, servicio.id, datos, firma).catch(() => ({ ok: false as const, message: SIN_CONEXION }));
      if (r.ok) onCerrar();
      else setError(r.message);
    });
  }

  return (
    <Dialog
      title={`Finalizar ${servicio.numero}`}
      onClose={onCerrar}
      size="lg"
      footer={<Pie form="servicio-finalizar" enviando={enviando} accion="Finalizar servicio" onCerrar={onCerrar} />}
    >
      <form id="servicio-finalizar" aria-label="Finalizar servicio" onSubmit={finalizar} className="grid gap-4 sm:grid-cols-2">
        <Field label="Kilometraje final *" htmlFor="fin-km" hint={`Salió con ${miles(salio)} km.`}>
          <Input className="h-10" name="kilometraje" type="number" inputMode="numeric" required min={salio + 1} max={5_000_000} />
        </Field>
        <Field label="Galones consumidos" htmlFor="fin-galones">
          <Input className="h-10" name="galones" type="number" inputMode="decimal" min={0} max={1000} step="0.01" />
        </Field>
        <Field label="Ciudad de origen *" htmlFor="fin-origen">
          <Input className="h-10" name="origen" required maxLength={80} defaultValue={servicio.origen} />
        </Field>
        <Field label="Detalle del origen" htmlFor="fin-origen-detalle">
          <Input className="h-10" name="origenDetalle" maxLength={300} defaultValue={servicio.origenDireccion ?? ""} />
        </Field>
        <Field label="Ciudad de destino *" htmlFor="fin-destino">
          <Input className="h-10" name="destino" required maxLength={80} defaultValue={servicio.destino} />
        </Field>
        <Field label="Detalle del destino" htmlFor="fin-destino-detalle">
          <Input className="h-10" name="destinoDetalle" maxLength={300} defaultValue={servicio.destinoDireccion ?? ""} />
        </Field>
        <Field label="Nombre de quien recibe *" htmlFor="fin-recibe">
          <Input className="h-10" name="recibe" required maxLength={160} />
        </Field>
        <Field label="Documento de quien recibe *" htmlFor="fin-documento">
          <Input className="h-10" name="recibeDocumento" required maxLength={30} inputMode="numeric" />
        </Field>
        <Field label="Observaciones" htmlFor="fin-notas" className="sm:col-span-2">
          <textarea name="notas" rows={2} maxLength={1000} className={AREA} />
        </Field>
        <div className="sm:col-span-2">
          <Firma onFirma={setFirma} />
        </div>
        {error && (
          <Alert variant="error" className="sm:col-span-2">
            {error}
          </Alert>
        )}
      </form>
    </Dialog>
  );
}
