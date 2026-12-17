"use client";

import { useState, useTransition } from "react";
import { Check, Plus, X } from "lucide-react";

import { savePqrsEmailAction } from "@/lib/actions/pqrs-email";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { PqrsEmailConfig, PqrsEmailRule, PqrsModule } from "@/types";

/**
 * A que correo llega cada tipo de caso.
 *
 * Una fila por modulo del catalogo, y las que el negocio quiera anadir con
 * ciudad: es lo que permite que las hojas de vida de Medellin vayan a un
 * correo y las del resto del pais a otro. El orden en pantalla ES el orden de
 * evaluacion -gana la primera que casa-, por eso las filas con ciudad se
 * pintan antes que la general del mismo modulo.
 */
export function PqrsEmailForm({
  businessId,
  modules,
  initial,
}: {
  businessId: string;
  modules: PqrsModule[];
  initial: PqrsEmailConfig;
}) {
  const [config, setConfig] = useState<PqrsEmailConfig>(() => ({
    ...initial,
    // Cada modulo del catalogo tiene su fila aunque no tenga regla todavia:
    // la pantalla muestra el mapa completo, no solo lo ya configurado.
    rules: conFilasDeCatalogo(initial.rules, modules),
  }));
  const [error, setError] = useState<string | null>(null);
  const [guardado, setGuardado] = useState(false);
  const [pending, startTransition] = useTransition();

  function actualizarRegla(indice: number, cambio: Partial<PqrsEmailRule>) {
    setConfig((c) => ({
      ...c,
      rules: c.rules.map((r, i) => (i === indice ? { ...r, ...cambio } : r)),
    }));
  }

  function agregarConCiudad(moduleKey: string) {
    setConfig((c) => {
      // La nueva fila con ciudad entra ANTES de la general de su modulo:
      // despues de ella no casaria nunca.
      const indice = c.rules.findIndex((r) => r.moduleKey === moduleKey);
      const nueva: PqrsEmailRule = { moduleKey, cityMatch: "", toEmails: "", ccEmails: null };
      const rules = [...c.rules];
      rules.splice(Math.max(0, indice), 0, nueva);
      return { ...c, rules };
    });
  }

  function quitar(indice: number) {
    setConfig((c) => ({ ...c, rules: c.rules.filter((_, i) => i !== indice) }));
  }

  function guardar() {
    setError(null);
    setGuardado(false);
    startTransition(async () => {
      const r = await savePqrsEmailAction(businessId, config);
      if (!r.ok) {
        setError(r.message);
        return;
      }
      setGuardado(true);
      setConfig({ ...r.config, rules: conFilasDeCatalogo(r.config.rules, modules) });
    });
  }

  const etiqueta = (key: string) => modules.find((m) => m.key === key)?.label ?? key;

  return (
    <div className="space-y-6">
      {error && <Alert variant="error">{error}</Alert>}
      {guardado && !error && (
        <Alert variant="success">Guardado. Aplica desde el proximo caso que se registre.</Alert>
      )}

      <section className="rounded-xl border border-border bg-card">
        <header className="border-b border-border p-4 sm:p-6">
          <h2 className="text-sm font-medium">Envio de avisos</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Cada caso registrado avisa por correo al area que corresponda.
          </p>
        </header>

        <div className="space-y-5 p-4 sm:p-6">
          <label className="flex cursor-pointer items-start gap-2.5">
            <input
              type="checkbox"
              checked={config.enabled}
              onChange={(e) => setConfig((c) => ({ ...c, enabled: e.target.checked }))}
              className="mt-0.5 size-4 shrink-0 accent-primary"
            />
            <span>
              <span className="block text-sm">Enviar avisos por correo</span>
              <span className="block text-xs text-muted-foreground">
                Apagado, los casos solo quedan en el panel de PQRS.
              </span>
            </span>
          </label>

          {/*
            El remitente ya no se configura en ninguna pantalla: los correos de
            la plataforma salen todos por la misma direccion. Se dice aqui
            porque es donde a uno le surge la pregunta.
          */}
          <p className="text-xs text-muted-foreground">
            Los avisos salen a nombre de tu negocio, con el correo de la plataforma.
          </p>

          <Field
            label="Respaldo"
            htmlFor="fallbackTo"
            hint="A donde va un caso cuyo tipo no tiene correo abajo. Vacio: ese caso no genera aviso."
          >
            <Input
              name="fallbackTo"
              value={config.fallbackTo ?? ""}
              onChange={(e) => setConfig((c) => ({ ...c, fallbackTo: e.target.value }))}
              placeholder="gerencia@minegocio.com"
              className="font-mono"
            />
          </Field>
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card">
        <header className="border-b border-border p-4 sm:p-6">
          <h2 className="text-sm font-medium">Enrutamiento por tipo de caso</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Destinatarios por categoria. Separa varios correos con coma. Una fila sin
            «Para» no se guarda.
          </p>
        </header>

        <div className="space-y-4 p-4 sm:p-6">
          {config.rules.map((regla, i) => (
            <div key={`${regla.moduleKey}-${i}`} className="rounded-lg border border-border p-4">
              <div className="mb-3 flex items-center justify-between gap-3">
                <p className="text-sm font-medium">
                  {etiqueta(regla.moduleKey)}
                  {regla.cityMatch !== null && (
                    <span className="ml-2 text-xs font-normal text-muted-foreground">
                      solo si la ciudad contiene…
                    </span>
                  )}
                </p>

                <div className="flex items-center gap-2">
                  {regla.cityMatch === null ? (
                    <button
                      type="button"
                      onClick={() => agregarConCiudad(regla.moduleKey)}
                      className="flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
                      title="Anadir una variante por ciudad, como Medellin a un correo distinto"
                    >
                      <Plus className="size-3.5" aria-hidden /> por ciudad
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => quitar(i)}
                      className="text-muted-foreground transition-colors hover:text-destructive"
                      aria-label="Quitar esta variante"
                    >
                      <X className="size-4" aria-hidden />
                    </button>
                  )}
                </div>
              </div>

              <div className={regla.cityMatch !== null ? "grid gap-3 sm:grid-cols-3" : "grid gap-3 sm:grid-cols-2"}>
                {regla.cityMatch !== null && (
                  <Field label="Ciudad contiene" htmlFor={`city-${i}`}>
                    <Input
                      value={regla.cityMatch}
                      onChange={(e) => actualizarRegla(i, { cityMatch: e.target.value })}
                      placeholder="medellin"
                    />
                  </Field>
                )}
                <Field label="Para *" htmlFor={`to-${i}`}>
                  <Input
                    value={regla.toEmails}
                    onChange={(e) => actualizarRegla(i, { toEmails: e.target.value })}
                    placeholder="area@minegocio.com"
                    className="font-mono"
                  />
                </Field>
                <Field label="Copia (CC)" htmlFor={`cc-${i}`}>
                  <Input
                    value={regla.ccEmails ?? ""}
                    onChange={(e) => actualizarRegla(i, { ccEmails: e.target.value })}
                    placeholder="copia@minegocio.com"
                    className="font-mono"
                  />
                </Field>
              </div>
            </div>
          ))}

          {modules.length === 0 && (
            <p className="py-2 text-sm text-muted-foreground">
              Este negocio no tiene tipos de PQRS todavia. Crealos en la pantalla de
              PQRS y vuelve aqui.
            </p>
          )}
        </div>
      </section>

      <Button type="button" loading={pending} onClick={guardar}>
        {!pending && <Check aria-hidden />}
        Guardar cambios
      </Button>
    </div>
  );
}

/**
 * Mezcla las reglas guardadas con el catalogo: cada modulo aparece aunque no
 * tenga regla, y las variantes con ciudad se conservan delante de su general.
 */
function conFilasDeCatalogo(rules: PqrsEmailRule[], modules: PqrsModule[]): PqrsEmailRule[] {
  const resultado: PqrsEmailRule[] = [];
  for (const modulo of modules) {
    const propias = rules.filter((r) => r.moduleKey === modulo.key);
    const conCiudad = propias.filter((r) => r.cityMatch !== null);
    const general = propias.find((r) => r.cityMatch === null);
    resultado.push(...conCiudad);
    resultado.push(general ?? { moduleKey: modulo.key, cityMatch: null, toEmails: "", ccEmails: null });
  }
  return resultado;
}
