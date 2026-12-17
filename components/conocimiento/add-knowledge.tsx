"use client";

import { useActionState, useRef, useState } from "react";
import { FileUp, StickyNote, Upload, X } from "lucide-react";

import {
  addNoteAction,
  uploadDocumentAction,
  type KnowledgeFormState,
} from "@/lib/actions/knowledge";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

const initial: KnowledgeFormState = {};

type Modo = null | "archivo" | "nota";

/**
 * Alta de conocimiento: subir un archivo o escribir una nota.
 *
 * Se ofrecen las dos porque resuelven casos distintos. El archivo sirve para
 * lo que el negocio ya tiene escrito (catalogo, manual); la nota, para lo que
 * solo esta en la cabeza de alguien y no existe en ningun documento, que suele
 * ser justo lo que mas preguntan los clientes.
 */
export function AddKnowledge({ businessId }: { businessId: string }) {
  const [modo, setModo] = useState<Modo>(null);

  if (modo === null) {
    return (
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => setModo("archivo")}>
          <Upload aria-hidden />
          Subir documento
        </Button>
        <Button variant="outline" onClick={() => setModo("nota")}>
          <StickyNote aria-hidden />
          Escribir una nota
        </Button>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <h2 className="font-medium">
            {modo === "archivo" ? "Subir un documento" : "Escribir una nota"}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {modo === "archivo"
              ? "PDF, Word, Excel, texto o imagen (PNG, JPG). Maximo 50 MB."
              : "Lo que sepas de memoria: horarios, precios, politicas de devolucion."}
          </p>
        </div>
        <Button variant="ghost" size="icon" onClick={() => setModo(null)} aria-label="Cerrar">
          <X aria-hidden />
        </Button>
      </div>

      {modo === "archivo" ? (
        <FileForm businessId={businessId} onDone={() => setModo(null)} />
      ) : (
        <NoteForm businessId={businessId} onDone={() => setModo(null)} />
      )}
    </div>
  );
}

function FileForm({ businessId, onDone }: { businessId: string; onDone: () => void }) {
  const action = uploadDocumentAction.bind(null, businessId);
  const [state, formAction, pending] = useActionState(action, initial);
  const [nombre, setNombre] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  if (state.savedAt) onDone();

  return (
    <form action={formAction} className="space-y-4">
      {state.error && <Alert variant="error">{state.error}</Alert>}

      <Field label="Archivo" htmlFor="file" error={state.fieldErrors?.file}>
        <div className="rounded-lg border border-dashed border-border p-6 text-center">
          <FileUp className="mx-auto size-6 text-muted-foreground" aria-hidden />
          <p className="mt-2 text-sm">{nombre ?? "Ningun archivo elegido"}</p>
          <input
            ref={inputRef}
            id="file"
            name="file"
            type="file"
            accept=".pdf,.docx,.doc,.xlsx,.xls,.txt,.md,.png,.jpg,.jpeg,.webp"
            onChange={(e) => setNombre(e.target.files?.[0]?.name ?? null)}
            className="sr-only"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-3"
            onClick={() => inputRef.current?.click()}
          >
            Elegir archivo
          </Button>
        </div>
      </Field>

      <Field label="Titulo (opcional)" htmlFor="title" hint="Si lo dejas vacio se usa el nombre del archivo.">
        <Input id="title" name="title" placeholder="Catalogo de productos 2026" />
      </Field>

      {/* El indexado es sincrono: al pulsar, se espera a que termine. */}
      <div className="flex justify-end">
        <Button type="submit" loading={pending} disabled={!nombre}>
          {pending ? "Procesando el documento..." : "Subir e indexar"}
        </Button>
      </div>
    </form>
  );
}

function NoteForm({ businessId, onDone }: { businessId: string; onDone: () => void }) {
  const action = addNoteAction.bind(null, businessId);
  const [state, formAction, pending] = useActionState(action, initial);

  if (state.savedAt) onDone();

  return (
    <form action={formAction} className="space-y-4">
      {state.error && <Alert variant="error">{state.error}</Alert>}

      <Field label="Titulo" htmlFor="note-title" error={state.fieldErrors?.title}>
        <Input
          id="note-title"
          name="title"
          placeholder="Horarios y formas de pago"
          defaultValue={state.values?.title}
          required
        />
      </Field>

      <Field
        label="Contenido"
        htmlFor="text"
        hint="Escribelo como se lo explicarias a un empleado nuevo."
        error={state.fieldErrors?.text}
      >
        <textarea
          id="text"
          name="text"
          rows={8}
          defaultValue={state.values?.text}
          placeholder={`Abrimos de lunes a viernes de 8 a 18 y sabados de 9 a 13. Domingos cerrado.

El envio cuesta 5.000 y es gratis en pedidos de mas de 50.000.

Aceptamos efectivo, tarjeta y transferencia. No aceptamos cheques.

Las devoluciones se aceptan dentro de los 8 dias siguientes con la factura.`}
          className="w-full resize-y rounded-lg border border-input bg-background px-3 py-2 text-sm leading-relaxed transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
          required
        />
      </Field>

      <div className="flex justify-end">
        <Button type="submit" loading={pending}>
          {pending ? "Indexando..." : "Guardar e indexar"}
        </Button>
      </div>
    </form>
  );
}
