"use client";

import Link from "next/link";
import { AlertTriangle, Check, X } from "lucide-react";

import {
  CLASES,
  CREAR,
  RESULTADOS,
  nombreDelCampo,
  pideAceptar,
  type CandidatoLucia,
  type FilaLucia,
  type ModoLucia,
} from "@/lib/catalogo-lucia";
import { formatCop } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

/** Lo que se puede decidir de una fila en la vista previa. */
export interface DecisionDeFila {
  aprobada: boolean;
  onAprobar: (v: boolean) => void;
  eleccion: string | undefined;
  onElegir: (v: string | undefined) => void;
  crear: boolean;
  onCrear: (v: boolean) => void;
  aceptada: boolean;
  onAceptar: (v: boolean) => void;
}

const pesos = (c: number | null | undefined) => (c === null || c === undefined ? "-" : formatCop(c));

/** Una fila de comparacion: el dato de Lucia, el de mezzi y si coinciden. */
function Comparacion({ fila, candidato }: { fila: FilaLucia; candidato: CandidatoLucia }) {
  const f = fila.fila;
  const filas: { campo: string; clave: string; lucia: string; mezzi: string }[] = [
    { campo: "Codigo / SKU", clave: "codigo", lucia: f.codigo ?? "-", mezzi: candidato.sku },
    { campo: "Codigo de barras", clave: "codigo de barras", lucia: f.codigoDeBarras ?? "-", mezzi: "-" },
    { campo: "Nombre", clave: "nombre", lucia: f.nombre ?? "-", mezzi: candidato.titulo },
    { campo: "Marca", clave: "marca", lucia: f.marca ?? "-", mezzi: candidato.marca ?? "-" },
    { campo: "Categoria", clave: "categoria", lucia: f.categoria ?? "-", mezzi: candidato.categoria ?? "-" },
    { campo: "Precio", clave: "precio", lucia: pesos(f.precioCentavos), mezzi: pesos(candidato.precioCentavos) },
  ];
  if (f.costoCentavos !== null || candidato.costoCentavos !== null) {
    filas.push({ campo: "Costo", clave: "costo", lucia: pesos(f.costoCentavos), mezzi: pesos(candidato.costoCentavos) });
  }
  return (
    <table className="w-full text-xs">
      <thead>
        <tr className="text-left text-muted-foreground">
          <th className="py-1 pr-2 font-medium">Dato</th>
          <th className="py-1 pr-2 font-medium">Lucia</th>
          <th className="py-1 pr-2 font-medium">fuldu</th>
          <th className="py-1 font-medium sr-only">Coincide</th>
        </tr>
      </thead>
      <tbody>
        {filas.map((r) => {
          const coincide = candidato.coincide.includes(r.clave);
          const difiere = candidato.difiere.includes(r.clave);
          return (
            <tr key={r.campo} className="border-t border-border align-top">
              <td className="py-1 pr-2 text-muted-foreground">{r.campo}</td>
              <td className="py-1 pr-2 break-words">{r.lucia}</td>
              <td className="py-1 pr-2 break-words">{r.mezzi}</td>
              <td className="py-1">
                {coincide && <Check className="size-3.5 text-[var(--success)]" aria-label="coincide" />}
                {difiere && <X className="size-3.5 text-destructive" aria-label="no coincide" />}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

/**
 * Una fila del archivo de Lucia en la vista previa o en el detalle: lo que es,
 * por que, lo que cambiaria y, si se puede decidir, los controles.
 */
export function FilaDeLucia({
  fila,
  modo,
  decision,
}: {
  fila: FilaLucia;
  modo: ModoLucia;
  /** Sin decision: solo lectura (importacion ya confirmada o descartada). */
  decision?: DecisionDeFila;
}) {
  const clase = CLASES[fila.clase];
  const resultado = fila.resultado ? RESULTADOS[fila.resultado] : null;
  const segura = fila.clase === "SEGURA_CODIGO" || fila.clase === "SEGURA_CODIGO_BARRAS";
  const nombre = `fila-${fila.numero}`;

  return (
    <article className="space-y-3 rounded-lg border border-border p-4" aria-label={`Fila ${fila.numero}`}>
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-medium break-words">{fila.fila.nombre ?? "(sin nombre)"}</p>
          <p className="text-xs text-muted-foreground">
            Fila {fila.numero} del Excel · Id de Lucia {fila.luciaId ?? "-"} · Codigo {fila.fila.codigo ?? "-"}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Badge variant={clase.tono}>{clase.corto}</Badge>
          {resultado && <Badge variant={resultado.tono}>{resultado.texto}</Badge>}
        </div>
      </header>

      {fila.motivos.length > 0 && (
        <ul className="list-disc space-y-0.5 pl-5 text-xs text-muted-foreground">
          {fila.motivos.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
      )}

      {fila.clase === "YA_VINCULADA" && fila.propuesto && (
        <p className="text-xs">
          Producto de fuldu:{" "}
          <Link className="underline" href={`/admin/productos/${fila.propuesto}`}>
            ver producto
          </Link>
        </p>
      )}

      {fila.candidatos.length > 0 && (
        <div className="space-y-2">
          {fila.candidatos.map((c) => (
            <div key={c.productId} className={cn("rounded-md border border-border p-2", c.vinculado && "opacity-70")}>
              <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                <Link className="text-xs font-medium underline" href={`/admin/productos/${c.productId}`}>
                  {c.sku} · {c.titulo}
                </Link>
                {c.vinculado && <Badge>Ya vinculado con otro de Lucia</Badge>}
                {decision && fila.clase === "REVISION" && !c.vinculado && (
                  <label className="flex items-center gap-1.5 text-xs">
                    <input
                      type="radio"
                      name={nombre}
                      checked={decision.eleccion === c.productId}
                      onChange={() => decision.onElegir(c.productId)}
                    />
                    Vincular con este
                  </label>
                )}
              </div>
              <Comparacion fila={fila} candidato={c} />
            </div>
          ))}
        </div>
      )}

      {fila.cambios.length > 0 && (
        <div>
          <p className="mb-1 text-xs font-medium">
            {fila.clase === "SIN_COINCIDENCIA" ? "Se crearia con" : "Cambios en fuldu"}
          </p>
          <ul className="space-y-0.5 text-xs">
            {fila.cambios.map((c) => (
              <li key={c.campo}>
                <span className="text-muted-foreground">{nombreDelCampo(c.campo)}:</span>{" "}
                {c.antes !== null && <span className="line-through">{c.antes}</span>}
                {c.antes !== null && " -> "}
                <span className="font-medium">{c.despues}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {fila.advertencias.length > 0 && (
        <ul className="space-y-0.5 text-xs">
          {fila.advertencias.map((a) => (
            <li key={a.codigo + a.mensaje} className={cn("flex gap-1.5", a.pideAceptar && "text-[var(--warning)]")}>
              {a.pideAceptar && <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden />}
              <span>{a.mensaje}</span>
            </li>
          ))}
        </ul>
      )}

      {fila.detalle && <p className="text-xs text-muted-foreground">Resultado: {fila.detalle}</p>}

      {decision && (
        <div className="flex flex-wrap gap-x-5 gap-y-2 border-t border-border pt-3 text-sm">
          {segura && (
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={decision.aprobada} onChange={(e) => decision.onAprobar(e.target.checked)} />
              Vincular con este producto
            </label>
          )}
          {fila.clase === "REVISION" && (
            <>
              {modo === "SINCRONIZACION" && (
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    name={nombre}
                    checked={decision.eleccion === CREAR}
                    onChange={() => decision.onElegir(CREAR)}
                  />
                  Crear como producto nuevo
                </label>
              )}
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name={nombre}
                  checked={decision.eleccion === undefined}
                  onChange={() => decision.onElegir(undefined)}
                />
                Dejar pendiente
              </label>
            </>
          )}
          {fila.clase === "SIN_COINCIDENCIA" && modo === "SINCRONIZACION" && fila.fila.precioCentavos !== null && (
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={decision.crear} onChange={(e) => decision.onCrear(e.target.checked)} />
              Crear sin publicar (SKU {fila.skuNuevo})
            </label>
          )}
          {(pideAceptar(fila) || fila.clase === "REVISION") && (
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={decision.aceptada}
                onChange={(e) => decision.onAceptar(e.target.checked)}
              />
              {fila.clase === "REVISION"
                ? "Aceptar advertencias de precio o costo al vincular"
                : "Aceptar las advertencias y aplicar estos datos"}
            </label>
          )}
        </div>
      )}
    </article>
  );
}
