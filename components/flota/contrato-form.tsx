"use client";

import { useState, useTransition, type FormEvent } from "react";
import Link from "next/link";

import { saveContratoAction } from "@/lib/actions/flota";
import { camposDe, ESTADO_CONTRATO, TIPO_CONTRATO } from "@/lib/flota";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SelectNative } from "@/components/ui/select-native";
import type { ClienteDeTransporte, Contrato } from "@/types";

const Seccion = ({ titulo, children }: { titulo: string; children: React.ReactNode }) => (
  <fieldset className="grid gap-4 sm:grid-cols-2">
    <legend className="mb-3 text-sm font-semibold">{titulo}</legend>
    {children}
  </fieldset>
);

const AREA = "admin-control h-auto w-full py-2";

/** Un contrato nuevo o uno que se corrige. Sus vehiculos se ponen aparte, ya creado. */
export function ContratoForm({
  businessId,
  contrato,
  clientes,
  onCerrar,
}: {
  businessId: string;
  contrato: Contrato | null;
  clientes: readonly ClienteDeTransporte[];
  onCerrar: () => void;
}) {
  const [desde, setDesde] = useState(contrato?.desde ?? "");
  const [error, setError] = useState<string | null>(null);
  const [guardando, startTransition] = useTransition();
  // El que ya tiene sale aunque este inactivo: corregirlo no obliga a cambiarlo.
  const elegibles = clientes.filter((c) => c.activo || c.id === contrato?.clienteId);

  function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const campo = camposDe(e.currentTarget);
    setError(null);
    startTransition(async () => {
      const r = await saveContratoAction(businessId, contrato?.id ?? null, {
        clienteId: campo("clienteId") ?? "",
        numero: campo("numero") ?? "",
        tipo: campo("tipo") as Contrato["tipo"],
        origen: campo("origen") ?? "",
        destino: campo("destino") ?? "",
        ruta: campo("ruta"),
        desde,
        hasta: campo("hasta"),
        horario: campo("horario"),
        descripcion: campo("descripcion"),
        observaciones: campo("observaciones"),
        estado: (campo("estado") as Contrato["estado"] | null) ?? "ACTIVO",
      });
      if (r.ok) onCerrar();
      else setError(r.message);
    });
  }

  return (
    <Dialog
      title={contrato ? `Editar contrato ${contrato.numero}` : "Nuevo contrato"}
      onClose={onCerrar}
      size="lg"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" type="button" onClick={onCerrar}>
            Cancelar
          </Button>
          <Button type="submit" form="flota-contrato" loading={guardando}>
            {contrato ? "Guardar cambios" : "Crear contrato"}
          </Button>
        </div>
      }
    >
      <form id="flota-contrato" onSubmit={guardar} aria-label="Contrato" className="space-y-6">
        {error && <Alert variant="error">{error}</Alert>}
        {elegibles.length === 0 && (
          <Alert variant="error">
            Primero agrega un cliente en{" "}
            <Link href="/flota/clientes" className="underline">
              Clientes
            </Link>
            .
          </Alert>
        )}
        <Seccion titulo="Identificación del contrato">
          <Field label="N.° de contrato *" htmlFor="con-numero">
            <Input className="h-10" name="numero" required maxLength={40} placeholder="0001" defaultValue={contrato?.numero ?? ""} />
          </Field>
          <Field label="Tipo de contrato *" htmlFor="con-tipo">
            <SelectNative name="tipo" defaultValue={contrato?.tipo ?? "EMPRESARIAL"}>
              {Object.entries(TIPO_CONTRATO).map(([valor, label]) => (
                <option key={valor} value={valor}>
                  {label}
                </option>
              ))}
            </SelectNative>
          </Field>
          <Field label="Cliente o contratante *" htmlFor="con-cliente" className="sm:col-span-2">
            <SelectNative name="clienteId" required defaultValue={contrato?.clienteId ?? ""}>
              <option value="">Selecciona un cliente</option>
              {elegibles.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre} · {c.documento}
                  {c.activo ? "" : " (inactivo)"}
                </option>
              ))}
            </SelectNative>
          </Field>
          {contrato && (
            <Field label="Estado" htmlFor="con-estado" hint="Uno activo pasa a vencido solo, cuando llega su fecha de fin.">
              <SelectNative name="estado" defaultValue={contrato.estado === "VENCIDO" ? "ACTIVO" : contrato.estado}>
                {(["ACTIVO", "INACTIVO", "COMPLETADO"] as const).map((e) => (
                  <option key={e} value={e}>
                    {ESTADO_CONTRATO[e].label}
                  </option>
                ))}
              </SelectNative>
            </Field>
          )}
        </Seccion>
        <Seccion titulo="Ruta">
          <Field label="Ciudad de origen *" htmlFor="con-origen">
            <Input className="h-10" name="origen" required maxLength={80} defaultValue={contrato?.origen ?? ""} />
          </Field>
          <Field label="Ciudad de destino *" htmlFor="con-destino">
            <Input className="h-10" name="destino" required maxLength={80} defaultValue={contrato?.destino ?? ""} />
          </Field>
          <Field label="Descripción de la ruta" htmlFor="con-ruta" className="sm:col-span-2">
            <textarea name="ruta" rows={2} maxLength={1000} placeholder="El detalle, para la planeación interna" defaultValue={contrato?.ruta ?? ""} className={AREA} />
          </Field>
        </Seccion>
        <Seccion titulo="Vigencia">
          <Field label="Fecha de inicio *" htmlFor="con-desde">
            <Input className="h-10" type="date" required value={desde} onChange={(e) => setDesde(e.target.value)} />
          </Field>
          <Field label="Fecha de fin" htmlFor="con-hasta" hint="Vacía si no tiene fin.">
            <Input className="h-10" name="hasta" type="date" min={desde || undefined} defaultValue={contrato?.hasta ?? ""} />
          </Field>
          <Field label="Horarios o frecuencia" htmlFor="con-horario" className="sm:col-span-2">
            <textarea
              name="horario"
              rows={2}
              maxLength={500}
              placeholder="Lunes a viernes 6:00 a. m., sábados 7:00 a. m."
              defaultValue={contrato?.horario ?? ""}
              className={AREA}
            />
          </Field>
        </Seccion>
        <Seccion titulo="Información adicional">
          <Field label="Descripción" htmlFor="con-descripcion" className="sm:col-span-2">
            <textarea name="descripcion" rows={2} maxLength={1000} defaultValue={contrato?.descripcion ?? ""} className={AREA} />
          </Field>
          <Field label="Observaciones" htmlFor="con-observaciones" className="sm:col-span-2">
            <textarea name="observaciones" rows={2} maxLength={1000} defaultValue={contrato?.observaciones ?? ""} className={AREA} />
          </Field>
        </Seccion>
      </form>
    </Dialog>
  );
}
