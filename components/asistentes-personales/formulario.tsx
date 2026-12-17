"use client";

import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export type Respuesta = { error?: string; conflict?: boolean; success?: boolean };
export function FormularioPersonal({ submit, label, children, confirmacion, destructive, disabled }: {
  submit: (data: FormData) => Promise<Respuesta>;
  label: string;
  children?: ReactNode;
  confirmacion?: ReactNode;
  destructive?: boolean;
  disabled?: boolean;
}) {
  const router = useRouter();
  const locked = useRef(false);
  const confirmation = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<Respuesta>();
  const [dirty, setDirty] = useState(false);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (locked.current || disabled) return;
    locked.current = true;
    setPending(true);
    setResult(undefined);
    try {
      const response = await submit(new FormData(event.currentTarget));
      if (confirmation.current) confirmation.current.checked = false;
      setResult(response);
      if (response.success) setDirty(false);
      if (response.success || response.conflict) router.refresh();
    } catch {
      if (confirmation.current) confirmation.current.checked = false;
      setResult({error: "No se pudo confirmar el resultado. Actualiza la página antes de volver a guardar."});
    } finally {
      locked.current = false;
      setPending(false);
    }
  }

  return (
    <form className="space-y-3" onSubmit={save} onChange={(event) => {
      if (confirmation.current && (event.target as EventTarget) !== confirmation.current) confirmation.current.checked = false;
      setDirty(true);
      setResult(undefined);
    }}>
      <fieldset className="min-w-0 space-y-3" disabled={pending}>
        {children}
        {confirmacion && (
          <label className="flex items-start gap-2 rounded-lg border border-border bg-muted/30 p-3 text-sm">
            <input ref={confirmation} className="mt-1 shrink-0" type="checkbox" required />
            <span>{confirmacion}</span>
          </label>
        )}
      </fieldset>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" variant={destructive ? "destructive" : "outline"} loading={pending} disabled={disabled}>{label}</Button>
        {dirty && !pending && <small className="text-muted-foreground">Cambios sin guardar</small>}
        {result?.success && <p role="status" className="text-sm text-muted-foreground">Cambios guardados.</p>}
      </div>
      {result?.error && <Alert variant="error">{result.error}</Alert>}
    </form>
  );
}
