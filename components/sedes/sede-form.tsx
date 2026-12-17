"use client";

import { useState, useTransition } from "react";

import { saveBranchAction } from "@/lib/actions/sedes";
import { separarBarrios } from "@/lib/sedes";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { Branch, BranchInput } from "@/types";

const TEXTAREA_CLASS =
  "w-full resize-y rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring aria-[invalid=true]:border-destructive";

/**
 * Alta y edicion de una sede: mismos campos, la diferencia es un id.
 *
 * Los barrios se escriben como texto libre -uno por linea o con ";"- porque
 * asi vienen del Excel, y se convierten en lista aqui, antes de mandar: lo
 * que llega al backend ya es ["Riomar", "Alto Prado"], sin vacios ni
 * espacios sobrantes.
 */
export function SedeForm({
  businessId,
  sede,
  onCerrar,
}: {
  businessId: string;
  sede: Branch | null;
  onCerrar: () => void;
}) {
  const [delivers, setDelivers] = useState(sede?.delivers ?? false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<"city" | "name", string>>>({});
  const [pending, startTransition] = useTransition();

  function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const texto = (k: string) => String(fd.get(k) ?? "").trim();
    const opcional = (k: string) => texto(k) || null;

    const input: BranchInput = {
      city: texto("city"),
      name: texto("name"),
      address: opcional("address"),
      neighborhoods: separarBarrios(String(fd.get("neighborhoods") ?? "")),
      main: fd.get("main") === "on",
      phone: opcional("phone"),
      mapUrl: opcional("mapUrl"),
      delivers,
      deliveryUrl: delivers ? opcional("deliveryUrl") : null,
      notes: opcional("notes"),
    };

    const faltan: Partial<Record<"city" | "name", string>> = {};
    if (!input.city) faltan.city = "Falta la ciudad.";
    if (!input.name) faltan.name = "Falta el nombre de la sede.";
    setFieldErrors(faltan);
    setError(null);
    if (Object.keys(faltan).length > 0) return;

    startTransition(async () => {
      const r = await saveBranchAction(businessId, sede?.id ?? null, input);
      if (r.ok) {
        onCerrar();
        return;
      }
      setError(r.message);
      setFieldErrors(r.fieldErrors ?? {});
    });
  }

  return (
    <form onSubmit={enviar} noValidate className="space-y-4">
      {error && <Alert variant="error">{error}</Alert>}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Ciudad" htmlFor="sede-city" error={fieldErrors.city}>
          <Input id="sede-city" name="city" placeholder="Barranquilla" defaultValue={sede?.city} />
        </Field>
        <Field label="Nombre de la sede" htmlFor="sede-name" error={fieldErrors.name}>
          <Input id="sede-name" name="name" placeholder="Viva Barranquilla" defaultValue={sede?.name} />
        </Field>
      </div>

      <Field label="Dirección" htmlFor="sede-address">
        <Input
          id="sede-address"
          name="address"
          placeholder="Cra 51 B # 87-50, Riomar"
          defaultValue={sede?.address ?? ""}
        />
      </Field>

      <Field
        label="Barrios que atiende"
        htmlFor="sede-neighborhoods"
        hint="Uno por línea o separados por punto y coma. Si atiende toda la ciudad, escribe Todos."
      >
        <textarea
          id="sede-neighborhoods"
          name="neighborhoods"
          rows={4}
          placeholder={"Riomar\nAlto Prado\nVilla Santos"}
          defaultValue={sede?.neighborhoods.join("\n") ?? ""}
          className={TEXTAREA_CLASS}
        />
      </Field>

      <label className="flex items-start gap-2 text-sm">
        <input
          type="checkbox"
          name="main"
          defaultChecked={sede?.main ?? false}
          className="mt-0.5 size-4 rounded border-border"
        />
        <span>
          Sede principal
          <span className="block text-xs text-muted-foreground">
            Se nombra primero cuando preguntan por la ciudad.
          </span>
        </span>
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Teléfono" htmlFor="sede-phone">
          <Input
            id="sede-phone"
            name="phone"
            type="tel"
            placeholder="300 123 4567"
            defaultValue={sede?.phone ?? ""}
          />
        </Field>
        <Field label="Link del mapa" htmlFor="sede-mapUrl" hint="El de Google Maps o Waze.">
          <Input
            id="sede-mapUrl"
            name="mapUrl"
            inputMode="url"
            placeholder="https://maps.app.goo.gl/…"
            defaultValue={sede?.mapUrl ?? ""}
          />
        </Field>
      </div>

      <label className="flex items-start gap-2 text-sm">
        <input
          type="checkbox"
          name="delivers"
          checked={delivers}
          onChange={(e) => setDelivers(e.target.checked)}
          className="mt-0.5 size-4 rounded border-border"
        />
        <span>
          Hace domicilios
          <span className="block text-xs text-muted-foreground">
            El agente la ofrece cuando el cliente pide a domicilio.
          </span>
        </span>
      </label>

      {delivers && (
        <Field
          label="Link de domicilio"
          htmlFor="sede-deliveryUrl"
          hint="Rappi, tu página o WhatsApp. Si lo dejas vacío, el agente no inventa uno."
        >
          <Input
            id="sede-deliveryUrl"
            name="deliveryUrl"
            inputMode="url"
            placeholder="https://…"
            defaultValue={sede?.deliveryUrl ?? ""}
          />
        </Field>
      )}

      <Field
        label="Notas para el agente"
        htmlFor="sede-notes"
        hint="Lo que el agente debe saber de esta sede. Ej.: se recomienda para toda la zona norte."
      >
        <textarea
          id="sede-notes"
          name="notes"
          rows={2}
          defaultValue={sede?.notes ?? ""}
          className={TEXTAREA_CLASS}
        />
      </Field>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onCerrar}>
          Cancelar
        </Button>
        <Button type="submit" loading={pending}>
          {sede ? "Guardar" : "Crear sede"}
        </Button>
      </div>
    </form>
  );
}
