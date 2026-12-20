"use client";

import { startTransition, useActionState, useEffect, useState } from "react";

import { saveAparienciaAction, type AparienciaState } from "@/lib/actions/apariencia";
import {
  DEFAULT_ACCENT,
  applyAccent,
  readFont,
  readFontSize,
  readTheme,
  resetChrome,
  type ThemeChoice,
  type UiFont,
  type UiFontSize,
} from "@/lib/apariencia";
import { useActionToast } from "@/hooks/use-action-toast";
import { AppearanceColors } from "@/components/ajustes/apariencia/color-picker";
import { AppearanceFontSize } from "@/components/ajustes/apariencia/font-size";
import { AppearanceFonts } from "@/components/ajustes/apariencia/font-select";
import { AppearanceTheme } from "@/components/ajustes/apariencia/theme-picker";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

const initial: AparienciaState = {};

/**
 * Apariencia del panel: tema, color, fuente y tamano.
 *
 * Logo e identidad legal viven en Perfil. Tema/fuente/tamano son de este
 * dispositivo; color y nombre del panel se guardan para todo el equipo.
 */
export function AparienciaForm({
  legalName,
  displayName,
  accentColor,
}: {
  legalName: string;
  displayName: string | null;
  accentColor: string | null;
}) {
  const [state, formAction, pending] = useActionState(saveAparienciaAction, initial);
  const [color, setColor] = useState((accentColor ?? DEFAULT_ACCENT).toLowerCase());
  const [nombre, setNombre] = useState(displayName ?? "");
  const [theme, setTheme] = useState<ThemeChoice>("system");
  const [font, setFont] = useState<UiFont>("jakarta");
  const [size, setSize] = useState<UiFontSize>("base");

  useActionToast(state, "Guardado. El panel ya usa esta apariencia.");

  useEffect(() => {
    setTheme(readTheme());
    setFont(readFont());
    setSize(readFontSize());
  }, []);

  // Aplica el acento guardado al montar, por si el CSS del servidor no alcanzo.
  useEffect(() => {
    applyAccent(color);
  }, [color]);

  const restablecer = () => {
    resetChrome();
    setTheme("system");
    setFont("jakarta");
    setSize("base");
    setColor(DEFAULT_ACCENT);
    setNombre("");
    applyAccent(DEFAULT_ACCENT);
    const data = new FormData();
    data.set("accentColor", DEFAULT_ACCENT);
    data.set("displayName", "");
    startTransition(() => {
      formAction(data);
    });
  };

  return (
    <div className="space-y-10">
      <AppearanceTheme value={theme} onChange={setTheme} />
      <AppearanceColors
        value={color}
        onChange={(hex) => {
          const next = hex.toLowerCase();
          setColor(next);
          applyAccent(next);
        }}
      />
      <AppearanceFonts value={font} onChange={setFont} />
      <AppearanceFontSize value={size} onChange={setSize} />

      <section>
        <header className="mb-4 space-y-1">
          <h2 className="text-base font-semibold tracking-tight">Nombre en el panel</h2>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Como se lee junto al logo. El logo se cambia en Perfil.
          </p>
        </header>
        <form action={formAction} className="max-w-sm space-y-4">
          <input type="hidden" name="accentColor" value={color} />
          <Field
            label="Nombre"
            htmlFor="displayName"
            hint={`Vacio, se usa ${legalName}.`}
            error={state.fieldErrors?.displayName}
          >
            <Input
              id="displayName"
              name="displayName"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              maxLength={40}
              placeholder={legalName}
              disabled={pending}
            />
          </Field>
        </form>
      </section>

      {state.fieldErrors?.accentColor && (
        <p className="text-xs text-destructive">{state.fieldErrors.accentColor}</p>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button type="button" variant="outline" onClick={restablecer} disabled={pending}>
          Restablecer
        </Button>
        <Button
          type="button"
          loading={pending}
          onClick={() => {
            const data = new FormData();
            data.set("accentColor", color);
            data.set("displayName", nombre);
            startTransition(() => {
              formAction(data);
            });
          }}
        >
          Guardar apariencia
        </Button>
      </div>
    </div>
  );
}
