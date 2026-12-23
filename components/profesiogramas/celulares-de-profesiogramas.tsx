"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";

import { agregarCelularAction, quitarCelularAction } from "@/lib/actions/profesiogramas";
import { aE164, PAIS_POR_DEFECTO, PAISES, paisPorCodigo, pareceCompleto } from "@/lib/paises";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SelectNative } from "@/components/ui/select-native";
import type { CelularDeProfesiogramas } from "@/types";

/**
 * Los celulares que pueden consultar por el WhatsApp del negocio. No es la lista
 * de Ajustes: esa deja hablar con el asistente interno, que ve el correo y los
 * mensajes. Estos solo consultan examenes.
 */
export function CelularesDeProfesiogramas({
  businessId,
  iniciales,
}: {
  businessId: string;
  iniciales: CelularDeProfesiogramas[];
}) {
  const [celulares, setCelulares] = useState(iniciales);
  const [pais, setPais] = useState(PAIS_POR_DEFECTO);
  const [telefono, setTelefono] = useState("");
  const [nombre, setNombre] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [guardando, guardar] = useTransition();

  const elegido = paisPorCodigo(pais);
  const completo = elegido ? aE164(elegido.indicativo, telefono) : "";
  const listo = pareceCompleto(completo);

  function agregar(e: React.FormEvent) {
    e.preventDefault();
    if (!listo || guardando) return;
    setError(null);
    guardar(async () => {
      const r = await agregarCelularAction(businessId, completo, nombre);
      if (!r.ok) return setError(r.message);
      setCelulares(r.valor);
      setTelefono("");
      setNombre("");
    });
  }

  function quitar(id: string) {
    setError(null);
    guardar(async () => {
      const r = await quitarCelularAction(businessId, id);
      if (!r.ok) return setError(r.message);
      setCelulares(r.valor);
    });
  }

  return (
    <section className="space-y-3" aria-label="Quién consulta por WhatsApp">
      <div>
        <h2 className="text-base font-semibold">Quién consulta por WhatsApp</h2>
        <p className="text-sm text-muted-foreground">
          Solo estos celulares reciben los exámenes cuando le escriben al WhatsApp del negocio. No ven nada más.
        </p>
      </div>
      {error && <Alert variant="error">{error}</Alert>}
      <Card className="divide-y divide-border">
        <form onSubmit={agregar} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-end">
          <Field label="País" htmlFor="celular-pais" className="sm:w-48">
            <SelectNative value={pais} onChange={(e) => setPais(e.target.value)}>
              {PAISES.map((p) => (
                <option key={p.codigo} value={p.codigo}>
                  {p.nombre} (+{p.indicativo})
                </option>
              ))}
            </SelectNative>
          </Field>
          <Field label="Celular" htmlFor="celular-numero" className="flex-1">
            <Input value={telefono} onChange={(e) => setTelefono(e.target.value)} placeholder="300 123 4567" inputMode="tel" autoComplete="off" />
          </Field>
          <Field label="De quién es" htmlFor="celular-nombre" className="flex-1">
            <Input value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Opcional" maxLength={80} autoComplete="off" />
          </Field>
          <Button type="submit" disabled={!listo} loading={guardando}>
            Agregar
          </Button>
        </form>
        {celulares.length === 0 ? (
          <p className="p-4 text-sm text-muted-foreground">
            Todavía no hay ninguno: por WhatsApp el bot no le da exámenes a nadie.
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {celulares.map((c) => (
              <li key={c.id} className="flex items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{c.nombre ?? c.telefono}</p>
                  {c.nombre && <p className="text-xs text-muted-foreground">{c.telefono}</p>}
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={guardando}
                  onClick={() => quitar(c.id)}
                  aria-label={`Quitar ${c.nombre ?? c.telefono}`}
                >
                  <Trash2 className="size-4" aria-hidden />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </section>
  );
}
