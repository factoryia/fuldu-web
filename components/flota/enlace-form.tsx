"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Check, Copy, MessageCircle } from "lucide-react";

import { crearEnlaceAction } from "@/lib/actions/preoperacional";
import { fechaYHora, whatsappCon } from "@/lib/flota";
import { CodigoQr } from "@/components/ajustes/codigo-qr";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button-variants";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SelectNative } from "@/components/ui/select-native";
import type { EnlaceDePreoperacional } from "@/types";

/** Pedirle el preoperacional a alguien sin cuenta: se crea el enlace y se muestra una sola vez. */
export function EnlaceForm({
  businessId,
  vehiculo,
  onCerrar,
}: {
  businessId: string;
  vehiculo: { id: string; placa: string };
  onCerrar: () => void;
}) {
  const [creado, setCreado] = useState<EnlaceDePreoperacional | null>(null);
  const [copiado, setCopiado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [creando, startTransition] = useTransition();

  function crear(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    const texto = (campo: string) => String(datos.get(campo) ?? "").trim() || null;
    setError(null);
    startTransition(async () => {
      const r = await crearEnlaceAction(businessId, {
        vehiculoId: vehiculo.id,
        horas: Number(datos.get("horas")),
        destinatario: texto("destinatario"),
        contacto: texto("contacto"),
        notas: texto("notas"),
      });
      if (r.ok) setCreado(r.datos);
      else setError(r.message);
    });
  }

  if (creado) {
    const url = `${window.location.origin}/preoperacional/${creado.token}`;
    const mensaje = `Hola${creado.destinatario ? ` ${creado.destinatario}` : ""}, haz aquí la inspección preoperacional del vehículo ${vehiculo.placa}: ${url}`;
    return (
      <Dialog title="Enlace listo" description={`${vehiculo.placa} · sirve una vez, hasta el ${fechaYHora(creado.vence)}`} onClose={onCerrar}>
        <div className="flex flex-col items-center gap-4">
          <CodigoQr enlace={url} descripcion="Código QR del enlace" />
          <p className="w-full break-all rounded-lg bg-secondary p-3 text-xs">{url}</p>
          <Alert>Guárdalo o envíalo ahora: por seguridad no se vuelve a mostrar.</Alert>
          <div className="flex w-full flex-wrap justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                void navigator.clipboard.writeText(url).then(
                  () => setCopiado(true),
                  () => setCopiado(false),
                )
              }
            >
              {copiado ? <Check aria-hidden /> : <Copy aria-hidden />}
              {copiado ? "Copiado" : "Copiar"}
            </Button>
            <a className={buttonVariants()} href={whatsappCon(mensaje, creado.contacto)} target="_blank" rel="noreferrer">
              <MessageCircle aria-hidden />
              Enviar por WhatsApp
            </a>
          </div>
        </div>
      </Dialog>
    );
  }

  return (
    <Dialog
      title="Pedir el preoperacional a un tercero"
      description={`${vehiculo.placa} · quien reciba el enlace lo llena sin cuenta`}
      onClose={onCerrar}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" type="button" onClick={onCerrar}>
            Cancelar
          </Button>
          <Button type="submit" form="flota-enlace" loading={creando}>
            Crear enlace
          </Button>
        </div>
      }
    >
      <form id="flota-enlace" onSubmit={crear} aria-label="Enlace de preoperacional" className="grid gap-4 sm:grid-cols-2">
        {error && (
          <Alert variant="error" className="sm:col-span-2">
            {error}
          </Alert>
        )}
        <Field label="Nombre" htmlFor="enlace-destinatario">
          <Input className="h-10" name="destinatario" maxLength={120} />
        </Field>
        <Field label="Celular o correo" htmlFor="enlace-contacto">
          <Input className="h-10" name="contacto" maxLength={120} />
        </Field>
        <Field label="Sirve durante" htmlFor="enlace-horas">
          <SelectNative name="horas" defaultValue="24">
            <option value="24">24 horas</option>
            <option value="168">7 días</option>
            <option value="720">30 días</option>
          </SelectNative>
        </Field>
        <Field label="Notas" htmlFor="enlace-notas" className="sm:col-span-2" hint="Solo las ve tu equipo.">
          <textarea name="notas" rows={2} maxLength={500} className="admin-control h-auto w-full py-2" />
        </Field>
      </form>
    </Dialog>
  );
}
