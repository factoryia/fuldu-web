"use client";

import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import { Plus } from "lucide-react";

import { createTemplateAction, type CreateTemplateState } from "@/lib/actions/templates";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

const initialState: CreateTemplateState = {};

const CATEGORIAS = [
  {
    value: "UTILITY",
    label: "Utilidad",
    help: "Confirmaciones, avisos de envio, recordatorios de una gestion en curso.",
  },
  {
    value: "MARKETING",
    label: "Marketing",
    help: "Promociones, ofertas y novedades. Meta cobra mas por estos mensajes.",
  },
  {
    value: "AUTHENTICATION",
    label: "Autenticacion",
    help: "Codigos de un solo uso. Tiene un formato muy restringido.",
  },
] as const;

/** Igual que en el backend: manda el indice mayor, no las apariciones. */
function contarParametros(body: string) {
  let mayor = 0;
  for (const m of body.matchAll(/\{\{(\d+)\}\}/g)) mayor = Math.max(mayor, Number(m[1]));
  return mayor;
}

export function CreateTemplateForm({ businessId }: { businessId: string }) {
  const action = createTemplateAction.bind(null, businessId);
  const [state, formAction, pending] = useActionState(action, initialState);
  const [open, setOpen] = useState(false);
  const [body, setBody] = useState("");
  const [ejemplos, setEjemplos] = useState<string[]>([]);
  const formRef = useRef<HTMLFormElement>(null);

  const parametros = useMemo(() => contarParametros(body), [body]);
  const categoria = CATEGORIAS.find((c) => c.value === (state.values?.category ?? "UTILITY"));

  // Tras crear, se cierra y se limpia: lo normal es crear una y esperar a que
  // Meta la revise, no encadenar varias.
  useEffect(() => {
    if (state.createdName) {
      formRef.current?.reset();
      setBody("");
      setEjemplos([]);
      setOpen(false);
    }
  }, [state.createdName]);

  // La vista previa muestra el texto tal como le llegaria al cliente.
  const vistaPrevia = useMemo(() => {
    let texto = body;
    ejemplos.forEach((valor, i) => {
      if (valor) texto = texto.replaceAll(`{{${i + 1}}}`, valor);
    });
    return texto;
  }, [body, ejemplos]);

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Plus aria-hidden />
        Nueva plantilla
      </Button>

      {open && (
        <Dialog
          title="Nueva plantilla"
          description="Meta la revisa antes de que puedas usarla. Suele tardar minutos."
          onClose={() => setOpen(false)}
          size="lg"
        >
          {state.error && (
            <Alert variant="error" className="mb-4">
              {state.error}
            </Alert>
          )}

          <form ref={formRef} action={formAction} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Nombre"
                htmlFor="name"
                hint="Solo minusculas, numeros y guiones bajos."
                error={state.fieldErrors?.name}
              >
                <Input
                  id="name"
                  name="name"
                  placeholder="mezzi_bienvenida"
                  defaultValue={state.values?.name}
                  required
                  autoFocus
                />
              </Field>

              <Field label="Idioma" htmlFor="language" hint="es, es_CO, en_US...">
                <Input
                  id="language"
                  name="language"
                  defaultValue={state.values?.language ?? "es"}
                  required
                />
              </Field>
            </div>

            <Field label="Categoria" htmlFor="category" hint={categoria?.help}>
              <select
                id="category"
                name="category"
                defaultValue={state.values?.category ?? "UTILITY"}
                className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
              >
                {CATEGORIAS.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </Field>

            <Field
              label="Mensaje"
              htmlFor="body"
              hint="Usa {{1}}, {{2}}... donde quieras meter un dato variable."
              error={state.fieldErrors?.body}
            >
              <textarea
                id="body"
                name="body"
                rows={4}
                maxLength={1024}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Hola {{1}}, gracias por escribirnos. Un asesor de {{2}} te atendera en unos minutos."
                className="w-full resize-y rounded-lg border border-input bg-background px-3 py-2 text-sm leading-relaxed transition-colors focus-visible:outline-2 focus-visible:outline-[var(--ring)]"
                required
              />
            </Field>

            {parametros > 0 && (
              <div className="rounded-lg border border-border bg-muted/40 p-4">
                <p className="text-sm font-medium">
                  Ejemplos {parametros === 1 ? "del parametro" : "de los parametros"}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  Meta los exige para poder revisar la plantilla. No se envian a nadie: solo sirven
                  para que el revisor entienda que va en cada hueco.
                </p>
                <div className="mt-3 space-y-3">
                  {Array.from({ length: parametros }, (_, i) => (
                    <Field key={i} label={`Ejemplo para {{${i + 1}}}`} htmlFor={`example-${i + 1}`}>
                      <Input
                        id={`example-${i + 1}`}
                        name={`example-${i + 1}`}
                        value={ejemplos[i] ?? ""}
                        onChange={(e) => {
                          const copia = [...ejemplos];
                          copia[i] = e.target.value;
                          setEjemplos(copia);
                        }}
                        placeholder={i === 0 ? "Laura" : "Distribuidora Nova"}
                        required
                      />
                    </Field>
                  ))}
                </div>
              </div>
            )}

            {body.trim() && (
              <div>
                <p className="text-sm font-medium">Vista previa</p>
                <div className="mt-2 flex justify-end">
                  <p className="max-w-[85%] whitespace-pre-wrap rounded-2xl bg-chat-out px-3.5 py-2.5 text-[13px] leading-relaxed text-chat-out-foreground">
                    {vistaPrevia}
                  </p>
                </div>
              </div>
            )}

            <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" loading={pending}>
                Crear y enviar a revision
              </Button>
            </div>
          </form>
        </Dialog>
      )}
    </>
  );
}
