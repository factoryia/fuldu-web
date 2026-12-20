"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import {
  Building2,
  ImagePlus,
  User,
  X,
} from "lucide-react";

import { saveNegocioAction, type NegocioState } from "@/lib/actions/negocio";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { PLAN_LABEL, type LegalType, type Setup } from "@/types";

const initial: NegocioState = {};

const TITULAR = [
  { value: "NATURAL" as const, label: "Persona natural", icon: User },
  { value: "COMPANY" as const, label: "Empresa", icon: Building2 },
];

/**
 * Identidad del negocio, editable despues del asistente.
 *
 * El rubro y los modulos se escogen al crear la cuenta; despues los habilita el
 * super admin. El plan se muestra y no se cambia aqui: es una decision comercial, no un
 * dato de perfil. WhatsApp y el resto de canales viven en Cuentas.
 */
export function NegocioForm({ setup }: { setup: Setup }) {
  const [state, formAction, pending] = useActionState(saveNegocioAction, initial);
  const [legalType, setLegalType] = useState<LegalType | null>(setup.legalType);
  const esEmpresa = legalType === "COMPANY";

  /**
   * El resultado del guardado se avisa por toast, no en un cartel de la
   * pagina.
   *
   * El formulario es largo: el boton de guardar esta abajo del todo y el
   * cartel salia arriba, fuera de la pantalla. El dueno pulsaba, no veia
   * nada, y lo unico que notaba era que una casilla volvia a su sitio sola.
   * Un toast aparece donde esta mirando.
   *
   * Los errores de campo NO se mueven: siguen junto a su campo, porque un
   * toast no puede senalar cual es.
   */
  useEffect(() => {
    if (state.error) toast.error(state.error);
    else if (state.savedAt) toast.success("Guardado. Asi te veran en la plataforma.");
    // savedAt cambia en cada guardado y el objeto de estado es nuevo en cada
    // envio, asi que dos guardados seguidos avisan dos veces.
  }, [state]);

  return (
    <div className="space-y-6">
      <form action={formAction} className="space-y-6">

      <section className="rounded-xl border border-border bg-card">
        <header className="border-b border-border p-4 sm:p-6">
          <h2 className="text-sm font-medium">Identidad</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Nombre, titular y logo. Es lo que identifica a tu negocio frente a
            clientes y ante la ley.
          </p>
        </header>

        <fieldset disabled={pending} className="space-y-5 p-4 sm:p-6">
          <legend className="sr-only">Datos del titular</legend>

          <LogoField currentUrl={setup.logoUrl} currentKey={setup.logoKey} error={state.fieldErrors?.logo} />

          <div className="space-y-2">
            <span className="text-sm font-medium leading-none">Quien es el titular?</span>
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Tipo de titular">
              {TITULAR.map(({ value, label, icon: Icon }) => {
                const selected = legalType === value;
                return (
                  <label
                    key={value}
                    className={cn(
                      "flex min-h-[78px] cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border px-3 text-[13px] transition-colors",
                      selected
                        ? "border-[#3988e5] bg-[#3988e5]/10 text-[#3988e5]"
                        : "border-border text-muted-foreground hover:bg-accent/60 hover:text-foreground",
                    )}
                  >
                    <input
                      type="radio"
                      name="legalType"
                      value={value}
                      checked={selected}
                      onChange={() => setLegalType(value)}
                      className="sr-only"
                    />
                    <Icon className="size-5 shrink-0" strokeWidth={1.4} aria-hidden />
                    {label}
                  </label>
                );
              })}
            </div>
            {state.fieldErrors?.legalType && (
              <p className="text-xs text-destructive">{state.fieldErrors.legalType}</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label={esEmpresa ? "Nombre de la empresa" : "Nombre del negocio"}
              htmlFor="name"
              error={state.fieldErrors?.name}
            >
              <Input name="name" defaultValue={setup.name} required />
            </Field>

            <Field
              label={esEmpresa ? "NIT" : "Cedula"}
              htmlFor="taxId"
              hint={esEmpresa ? "Con digito de verificacion." : "Sin puntos ni guiones."}
              error={state.fieldErrors?.taxId}
            >
              <Input
                name="taxId"
                defaultValue={setup.taxId ?? ""}
                inputMode="numeric"
                placeholder={esEmpresa ? "900123456-7" : "1020304050"}
                className="font-mono"
                required
              />
            </Field>
          </div>
        </fieldset>
      </section>

      <section className="rounded-xl border border-border bg-card">
        <header className="border-b border-border p-4 sm:p-6">
          <h2 className="text-sm font-medium">Plan</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Se eligio al registrarte. El cupo de cuentas de WhatsApp sale de aqui.
          </p>
        </header>
        <div className="p-4 sm:p-6">
          <p className="text-sm font-medium">{PLAN_LABEL[setup.plan]}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Identificador interno: {setup.slug}</p>
        </div>
      </section>

      <div className="flex justify-end pb-2">
        <Button type="submit" loading={pending}>
          Guardar cambios
        </Button>
      </div>
    </form>
    </div>
  );
}

function LogoField({
  currentUrl,
  currentKey,
  error,
}: {
  currentUrl: string | null;
  currentKey: string | null;
  error?: string;
}) {
  const [preview, setPreview] = useState<string | null>(currentUrl);
  const [isLocal, setIsLocal] = useState(false);
  const [key, setKey] = useState(currentKey ?? "");
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (isLocal && preview) URL.revokeObjectURL(preview);
    };
  }, [isLocal, preview]);

  const pick = (file: File | undefined) => {
    if (isLocal && preview) URL.revokeObjectURL(preview);
    if (!file) {
      setPreview(null);
      setIsLocal(false);
      setKey("");
      return;
    }
    setPreview(URL.createObjectURL(file));
    setIsLocal(true);
  };

  return (
    <div className="space-y-2">
      <span className="text-sm font-medium leading-none">
        Logo <span className="font-normal text-muted-foreground">(opcional)</span>
      </span>

      <input type="hidden" name="logoKey" value={key} />

      <div className="flex items-center gap-4">
        <div
          className={cn(
            "flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-muted/40",
            preview ? "border-border" : "border-dashed border-border",
          )}
        >
          {preview ? (
            // objectURL o URL firmada que caduca: next/image no aporta aqui.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="" className="size-full object-contain" />
          ) : (
            <ImagePlus className="size-5 text-muted-foreground" aria-hidden />
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => input.current?.click()}
            className="h-9 rounded-lg border border-border px-3 text-xs font-medium transition-colors hover:bg-accent"
          >
            {preview ? "Cambiar" : "Subir imagen"}
          </button>
          {preview && (
            <button
              type="button"
              onClick={() => {
                pick(undefined);
                if (input.current) input.current.value = "";
              }}
              className="inline-flex h-9 items-center gap-1 rounded-lg px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <X className="size-3.5" aria-hidden />
              Quitar
            </button>
          )}
        </div>
      </div>

      <input
        ref={input}
        type="file"
        name="logo"
        accept="image/png,image/jpeg,image/webp"
        onChange={(e) => pick(e.target.files?.[0])}
        className="sr-only"
      />

      {error ? (
        <p className="text-xs text-destructive">{error}</p>
      ) : (
        <p className="text-xs text-muted-foreground">PNG, JPG o WEBP. Maximo 2 MB.</p>
      )}
    </div>
  );
}
