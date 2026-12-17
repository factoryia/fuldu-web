"use client";

import { useActionState, useState } from "react";
import { Check } from "lucide-react";

import { ProviderPicker } from "./provider-picker";
import type { InboxProvider } from "@/types";

import { createBusinessAction, type CreateBusinessState } from "@/lib/actions/businesses";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

const initialState: CreateBusinessState = {};

/** Convierte "Panaderia La Espiga" en "panaderia-la-espiga". */
function toSlug(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // quita acentos
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);
}

export function CreateBusinessForm() {
  const [state, formAction, pending] = useActionState(createBusinessAction, initialState);

  // El slug se sugiere desde el nombre, pero deja de seguirlo en cuanto el
  // usuario lo edita a mano: sobrescribir lo que alguien acaba de escribir
  // es de las cosas mas molestas que puede hacer un formulario.
  const [slug, setSlug] = useState(state.values?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(false);
  const [provider, setProvider] = useState<InboxProvider>("META");

  return (
    <form action={formAction} className="space-y-6">
      {state.error && <Alert variant="error">{state.error}</Alert>}

      <fieldset className="space-y-4" disabled={pending}>
        <legend className="mb-3 text-sm font-medium">Datos del negocio</legend>

        <Field label="Nombre" htmlFor="name" error={state.fieldErrors?.name}>
          <Input
            name="name"
            defaultValue={state.values?.name}
            placeholder="Panaderia La Espiga"
            onChange={(e) => {
              if (!slugTouched) setSlug(toSlug(e.target.value));
            }}
            required
            autoFocus
          />
        </Field>

        <Field
          label="Identificador"
          htmlFor="slug"
          hint="Se usa en URLs y como nombre de la cuenta en Chatwoot."
          error={state.fieldErrors?.slug}
        >
          <Input
            name="slug"
            value={slug}
            onChange={(e) => {
              setSlugTouched(true);
              setSlug(e.target.value);
            }}
            placeholder="panaderia-la-espiga"
            className="font-mono"
            required
          />
        </Field>
      </fieldset>

      <div className="border-t border-border pt-6">
        <ProviderPicker value={provider} onChange={setProvider} disabled={pending} />

        {/*
          Los campos de credenciales solo existen si el proveedor los necesita.
          Renderizarlos ocultos dejaria valores obsoletos en el envio del
          formulario si el usuario cambia de proveedor.
        */}
        {provider === "YCLOUD" && (
          <div className="mt-4 space-y-4 rounded-xl border border-border bg-muted/40 p-4">
            <p className="text-xs text-muted-foreground">
              Estas credenciales son del cliente. Se validan contra YCloud antes de guardarse.
            </p>

            <Field
              label="API key de YCloud"
              htmlFor="apiKey"
              hint="La encuentra en su panel de YCloud, en Developers."
              error={state.fieldErrors?.apiKey}
            >
              <Input name="apiKey" type="password" autoComplete="off" className="font-mono" required />
            </Field>

            <Field
              label="Numero remitente"
              htmlFor="senderPhone"
              hint="En formato E.164, con el indicativo del pais."
              error={state.fieldErrors?.senderPhone}
            >
              <Input
                name="senderPhone"
                type="tel"
                placeholder="+573001112233"
                defaultValue={state.values?.senderPhone}
                className="font-mono"
                required
              />
            </Field>
          </div>
        )}
      </div>

      <fieldset className="space-y-4 border-t border-border pt-6" disabled={pending}>
        <legend className="mb-3 text-sm font-medium">Dueno del negocio</legend>

        <Field label="Nombre completo" htmlFor="ownerName" error={state.fieldErrors?.ownerName}>
          <Input name="ownerName" defaultValue={state.values?.ownerName} required />
        </Field>

        <Field
          label="Correo"
          htmlFor="ownerEmail"
          hint="Con este correo entrara a la plataforma y a su bandeja de Chatwoot."
          error={state.fieldErrors?.ownerEmail}
        >
          <Input
            name="ownerEmail"
            type="email"
            defaultValue={state.values?.ownerEmail}
            required
          />
        </Field>

        <Field
          label="Contrasena"
          htmlFor="ownerPassword"
          hint="Minimo 10 caracteres."
          error={state.fieldErrors?.ownerPassword}
        >
          <Input name="ownerPassword" type="password" minLength={10} required />
        </Field>
      </fieldset>

      <div className="flex items-center gap-3 border-t border-border pt-6">
        <Button type="submit" loading={pending}>
          {!pending && <Check aria-hidden />}
          {pending
            ? provider === "YCLOUD"
              ? "Validando con YCloud..."
              : "Creando en Chatwoot..."
            : "Crear negocio"}
        </Button>
        <ButtonLink href="/negocios" variant="ghost">
          Cancelar
        </ButtonLink>
      </div>
    </form>
  );
}
