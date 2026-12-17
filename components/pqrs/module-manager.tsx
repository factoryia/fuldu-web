"use client";

import { useState, useTransition } from "react";
import { Check, Pencil, Plus, Sparkles, Trash2, X } from "lucide-react";

import {
  applyPqrsSuggestionsAction,
  createPqrsModuleAction,
  deletePqrsModuleAction,
  updatePqrsModuleAction,
} from "@/lib/actions/pqrs";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { PqrsModule } from "@/types";

/**
 * El catalogo de areas del negocio.
 *
 * En mezzi estas ocho areas estaban escritas en el codigo porque habia un solo
 * cliente y era una cadena de restaurantes. Aqui las pone cada negocio: son sus
 * areas, y "calidad de alimentos" no le dice nada a una inmobiliaria.
 */
export function ModuleManager({
  businessId,
  modules,
}: {
  businessId: string;
  modules: PqrsModule[];
}) {
  const [error, setError] = useState<string | null>(null);
  const [nuevo, setNuevo] = useState("");
  const [exigeCorreo, setExigeCorreo] = useState(false);
  const [editando, setEditando] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function crear() {
    if (!nuevo.trim()) return;
    setError(null);
    startTransition(async () => {
      const r = await createPqrsModuleAction(businessId, nuevo.trim(), exigeCorreo);
      if (r.ok) {
        setNuevo("");
        setExigeCorreo(false);
      } else {
        setError(r.message);
      }
    });
  }

  function borrar(m: PqrsModule) {
    setError(null);
    startTransition(async () => {
      const r = await deletePqrsModuleAction(businessId, m.id);
      if (!r.ok) setError(r.message);
    });
  }

  function sugerir() {
    setError(null);
    startTransition(async () => {
      const r = await applyPqrsSuggestionsAction(businessId);
      if (!r.ok) setError(r.message);
    });
  }

  return (
    <section className="rounded-2xl border border-border p-5">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-medium">Areas de PQRS</h2>
        {modules.length > 0 && (
          <Button variant="ghost" size="sm" loading={pending} onClick={sugerir}>
            {!pending && <Sparkles aria-hidden />}
            Anadir las de mi rubro
          </Button>
        )}
      </div>
      <p className="mb-4 text-xs text-muted-foreground">
        A que area pertenece cada caso. Son tuyas: anade, renombra o borra las que quieras.
      </p>

      {error && (
        <div className="mb-4">
          <Alert variant="error">{error}</Alert>
        </div>
      )}

      {modules.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border px-4 py-8 text-center">
          <p className="text-sm">Todavia no tienes areas.</p>
          <p className="mx-auto mt-1 max-w-sm text-xs text-muted-foreground">
            Sin areas los casos se registran igual, pero entran todos al mismo sitio y nadie
            sabe a quien le tocan.
          </p>
          <div className="mt-3">
            <Button size="sm" loading={pending} onClick={sugerir}>
              {!pending && <Sparkles aria-hidden />}
              Cargar las de mi rubro
            </Button>
          </div>
        </div>
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border">
          {modules.map((m) =>
            editando === m.id ? (
              <li key={m.id} className="px-4 py-3">
                <EditarModulo
                  businessId={businessId}
                  modulo={m}
                  onCerrar={() => setEditando(null)}
                  onError={setError}
                />
              </li>
            ) : (
              <li key={m.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <span className="truncate text-sm">{m.label}</span>
                  {m.requiresEmail && (
                    <Badge variant="warning" title="Un caso de esta area no se registra sin correo">
                      exige correo
                    </Badge>
                  )}
                  {/*
                    La clave se ve porque es lo que el agente escribe al
                    clasificar y lo que queda guardado en los casos: si el
                    enrutamiento no encaja, es el primer sitio donde mirar.
                  */}
                  <span className="font-mono text-[11px] text-muted-foreground">{m.key}</span>
                </div>

                <div className="flex shrink-0 gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Editar ${m.label}`}
                    onClick={() => setEditando(m.id)}
                  >
                    <Pencil aria-hidden />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    loading={pending}
                    aria-label={`Borrar ${m.label}`}
                    title="Los casos ya registrados con esta area no se borran"
                    onClick={() => borrar(m)}
                  >
                    {!pending && <Trash2 aria-hidden />}
                  </Button>
                </div>
              </li>
            ),
          )}
        </ul>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Input
          value={nuevo}
          onChange={(e) => setNuevo(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              crear();
            }
          }}
          placeholder="Nombre del area nueva"
          aria-label="Nombre del area nueva"
          className="h-9 max-w-xs"
        />
        <label className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <input
            type="checkbox"
            checked={exigeCorreo}
            onChange={(e) => setExigeCorreo(e.target.checked)}
            className="size-3.5 rounded border-border"
          />
          Exige correo
        </label>
        <Button size="sm" variant="outline" loading={pending} onClick={crear}>
          {!pending && <Plus aria-hidden />}
          Anadir
        </Button>
      </div>
    </section>
  );
}

/**
 * Editar cambia el nombre y si exige correo, nunca la clave.
 *
 * Es toda la diferencia entre renombrar un area y crear otra: si la clave
 * siguiera al nombre, corregir una tilde dejaria huerfanos todos los casos
 * registrados hasta ese momento.
 */
function EditarModulo({
  businessId,
  modulo,
  onCerrar,
  onError,
}: {
  businessId: string;
  modulo: PqrsModule;
  onCerrar: () => void;
  onError: (m: string) => void;
}) {
  const [label, setLabel] = useState(modulo.label);
  const [requiresEmail, setRequiresEmail] = useState(modulo.requiresEmail);
  const [pending, startTransition] = useTransition();

  function guardar() {
    if (!label.trim()) return;
    startTransition(async () => {
      const r = await updatePqrsModuleAction(businessId, modulo.id, {
        label: label.trim(),
        requiresEmail,
        sortOrder: modulo.sortOrder,
      });
      if (r.ok) onCerrar();
      else onError(r.message);
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Input
        value={label}
        onChange={(e) => setLabel(e.target.value)}
        aria-label="Nombre del area"
        className="h-9 max-w-xs"
      />
      <label className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
        <input
          type="checkbox"
          checked={requiresEmail}
          onChange={(e) => setRequiresEmail(e.target.checked)}
          className="size-3.5 rounded border-border"
        />
        Exige correo
      </label>
      <Button size="sm" variant="outline" loading={pending} onClick={guardar}>
        {!pending && <Check aria-hidden />}
        Guardar
      </Button>
      <Button size="sm" variant="ghost" onClick={onCerrar} aria-label="Cancelar">
        <X aria-hidden />
      </Button>
      <span className="font-mono text-[11px] text-muted-foreground">
        la clave sigue siendo {modulo.key}
      </span>
    </div>
  );
}
