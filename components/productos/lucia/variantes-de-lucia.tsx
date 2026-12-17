"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Layers } from "lucide-react";

import { propuestaDeVariantesLuciaAction } from "@/lib/actions/catalogo-lucia";
import type { GrupoDeVariantes } from "@/lib/conciliacion-lucia";
import type { PropuestaDeSeparacion } from "@/lib/variantes-lucia";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SepararEnVariantes, type PermisosDeVariantes } from "@/components/productos/lucia/separar-en-variantes";

/** Cuantos grupos se muestran de entrada. */
const DE_ENTRADA = 20;

const SIN_PERMISOS: PermisosDeVariantes = { separar: false, crear: false, repartir: false };

/**
 * Genericos por separar: productos de mezzi con un nombre general ("Labial
 * Mate") frente a referencias de Lucia mas especificas ("Labial Mate 01",
 * "30 ml"). No se vinculan con un tono: se separan en variantes (Fase 2B), cada
 * una con su referencia, su codigo y su inventario. Nada se separa solo: cada
 * separacion pasa por la vista previa del backend.
 */
export function VariantesDeLucia({
  grupos,
  businessId,
  permisos = SIN_PERMISOS,
  onSeparado,
}: {
  grupos: GrupoDeVariantes[];
  businessId?: string;
  permisos?: PermisosDeVariantes;
  /** Se separo un generico: hay que recargar los grupos. */
  onSeparado?: (mensaje: string) => void;
}) {
  const [todos, setTodos] = useState(false);
  const [abierta, setAbierta] = useState<{ generico: string; propuesta: PropuestaDeSeparacion } | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [separados, setSeparados] = useState<Set<string>>(new Set());
  const [cargando, startCarga] = useTransition();

  const pendientes = grupos.filter((g) => !separados.has(g.producto.id));
  if (pendientes.length === 0 && !aviso) return null;
  const referencias = pendientes.reduce((n, g) => n + g.referencias.length, 0);
  const conVariante = pendientes.filter((g) => g.vinculadoAUnaVariante).length;
  const visibles = todos ? pendientes : pendientes.slice(0, DE_ENTRADA);

  function abrir(generico: string) {
    if (!businessId) return;
    if (abierta?.generico === generico) {
      setAbierta(null);
      return;
    }
    startCarga(async () => {
      setError(null);
      const r = await propuestaDeVariantesLuciaAction(businessId, generico);
      if (!r.ok) {
        setError(r.message);
        return;
      }
      if (!r.valor.generico) {
        setError("Ese producto ya no esta en el negocio.");
        return;
      }
      setAbierta({ generico, propuesta: r.valor });
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Layers className="size-4" aria-hidden />
          Genericos por separar en variantes
        </CardTitle>
        <CardDescription>
          {pendientes.length.toLocaleString("es-CO")} productos de mezzi parecen el generico de{" "}
          {referencias.toLocaleString("es-CO")} referencias de Lucia mas especificas (tono, talla, tamano o
          presentacion). Un generico no se vincula con un tono: vincularlo venderia el tono equivocado. Separalo en
          variantes, cada una con su referencia de Lucia y su inventario.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {aviso && <Alert variant="success">{aviso}</Alert>}
        {error && <Alert variant="error">{error}</Alert>}
        {conVariante > 0 && (
          <Alert variant="warning">
            {conVariante === 1
              ? "1 producto generico ya esta vinculado a una referencia que parece una variante: revisalo."
              : `${conVariante} productos genericos ya estan vinculados a una referencia que parece una variante: revisalos.`}
          </Alert>
        )}
        <ul className="divide-y divide-border rounded-lg border border-border">
          {visibles.map((g) => (
            <li key={g.producto.id} className="space-y-2 p-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`/admin/productos/${g.producto.id}`} target="_blank" className="font-medium underline">
                    {g.producto.titulo}
                  </Link>
                  <span className="font-mono text-xs text-muted-foreground">SKU {g.producto.sku}</span>
                  {g.vinculo ? (
                    <Badge variant={g.vinculadoAUnaVariante ? "warning" : "neutral"}>
                      Vinculado al id {g.vinculo.luciaId}
                      {g.vinculadoAUnaVariante ? " (parece una variante)" : ""}
                    </Badge>
                  ) : (
                    <Badge variant="neutral">Sin vinculo</Badge>
                  )}
                </div>
                {businessId && permisos.separar && (
                  <Button
                    size="sm"
                    variant={abierta?.generico === g.producto.id ? "ghost" : "outline"}
                    onClick={() => abrir(g.producto.id)}
                    disabled={cargando}
                  >
                    {abierta?.generico === g.producto.id ? "Cerrar" : "Separar en variantes"}
                  </Button>
                )}
              </div>
              <ul className="space-y-1 border-l-2 border-border pl-3 text-xs">
                {g.referencias.map((v) => (
                  <li key={`${v.referencia.empresa}:${v.referencia.luciaId}`}>
                    <span className="break-words">{v.referencia.nombre ?? "(sin nombre)"}</span>{" "}
                    <span className="font-mono text-muted-foreground">
                      {v.referencia.codigo ?? "(sin codigo)"} · id {v.referencia.luciaId}
                    </span>
                    {v.distingue.length > 0 && (
                      <span className="text-muted-foreground"> · distingue: {v.distingue.join(", ")}</span>
                    )}
                    {v.estado === null && <span className="text-muted-foreground"> · ya vinculada</span>}
                    {v.filasDeStock > 0 && (
                      <span className="text-muted-foreground">
                        {" "}
                        · {v.filasDeStock} {v.filasDeStock === 1 ? "fila" : "filas"} de stock rechazadas
                      </span>
                    )}
                  </li>
                ))}
              </ul>
              {businessId && abierta?.generico === g.producto.id && (
                <SepararEnVariantes
                  key={g.producto.id}
                  businessId={businessId}
                  propuesta={abierta.propuesta}
                  permisos={permisos}
                  onHecho={(m) => {
                    setAbierta(null);
                    setAviso(m);
                    setSeparados((s) => new Set(s).add(g.producto.id));
                    onSeparado?.(m);
                  }}
                  onCerrar={() => setAbierta(null)}
                />
              )}
            </li>
          ))}
        </ul>
        {pendientes.length > DE_ENTRADA && (
          <Button size="sm" variant="ghost" onClick={() => setTodos(!todos)}>
            {todos ? "Ver menos" : `Ver los ${pendientes.length.toLocaleString("es-CO")}`}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
