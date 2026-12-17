"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { UserPlus } from "lucide-react";

import { addAgentAction, type AddAgentState } from "@/lib/actions/team";
import { CARGOS } from "@/lib/roles";
import { cn } from "@/lib/utils";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

const initialState: AddAgentState = {};

export function AddAgentForm({
  businessId,
  packs,
}: {
  businessId: string;
  packs: { id: string; name: string }[];
}) {
  const action = addAgentAction.bind(null, businessId);
  const [state, formAction, pending] = useActionState(action, initialState);
  const [open, setOpen] = useState(false);
  const [cargo, setCargo] = useState("Asesor");
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.addedAt) {
      formRef.current?.reset();
      setCargo("Asesor");
      setOpen(false);
    }
  }, [state.addedAt]);

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <UserPlus aria-hidden />
        Anadir persona
      </Button>

      {open && (
        <Dialog
          title="Nueva persona"
          description="El cargo dice de que se ocupa. El paquete dice que puede hacer. La bandeja la tiene siempre."
          onClose={() => setOpen(false)}
        >
          {state.error && (
            <Alert variant="error" className="mb-4">
              {state.error}
            </Alert>
          )}

          <form ref={formRef} action={formAction} className="space-y-4">
            <input type="hidden" name="jobTitle" value={cargo} />
            <fieldset className="space-y-4" disabled={pending}>
              <Field label="Nombre" htmlFor="name" error={state.fieldErrors?.name}>
                <Input
                  id="name"
                  name="name"
                  defaultValue={state.values?.name}
                  required
                  autoFocus
                />
              </Field>

              <Field
                label="Correo"
                htmlFor="email"
                hint="Ahi le llega la invitacion."
                error={state.fieldErrors?.email}
              >
                <Input
                  id="email"
                  name="email"
                  type="email"
                  defaultValue={state.values?.email}
                  required
                />
              </Field>

              <Field
                label="Cargo"
                htmlFor="jobTitle"
                hint="No cambia lo que puede hacer. Sirve para reconocerla en la lista."
                error={state.fieldErrors?.jobTitle}
              >
                <div className="flex flex-wrap gap-1.5">
                  {CARGOS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setCargo(c)}
                      aria-pressed={cargo === c}
                      className={cn(
                        "rounded-lg border px-2.5 py-1 text-xs transition-colors",
                        cargo === c
                          ? "border-primary bg-primary/10 text-foreground"
                          : "border-border text-muted-foreground hover:bg-accent",
                      )}
                    >
                      {c}
                    </button>
                  ))}
                </div>
                <Input
                  id="jobTitleVisible"
                  value={cargo}
                  onChange={(e) => setCargo(e.target.value)}
                  maxLength={40}
                  placeholder="U otro: logistica, compras..."
                  className="mt-2"
                />
              </Field>

              <Field
                label="Paquete"
                htmlFor="packId"
                hint="Asesor ve las pantallas de trabajo. Administrador puede configurar, como el dueno."
                error={state.fieldErrors?.packId}
              >
                <select
                  id="packId"
                  name="packId"
                  defaultValue={packs.find((p) => p.name === "Asesor")?.id ?? packs[0]?.id}
                  className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm outline-none transition-colors focus-visible:border-primary"
                >
                  {packs.map((pack) => (
                    <option key={pack.id} value={pack.id}>
                      {pack.name}
                    </option>
                  ))}
                </select>
              </Field>
            </fieldset>

            <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" loading={pending}>
                Enviar invitacion
              </Button>
            </div>
          </form>
        </Dialog>
      )}
    </>
  );
}
