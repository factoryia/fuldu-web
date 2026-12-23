"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { ChevronRight, Upload } from "lucide-react";

import { subirProfesiogramaAction } from "@/lib/actions/profesiogramas";
import { ESTADO_DE_VERSION, fechaCorta } from "@/lib/profesiogramas";
import { cn } from "@/lib/utils";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { coincideOpcion } from "@/components/ui/select-con-busqueda";
import type { DocumentoDeProfesiograma, EstadoDeVersion } from "@/types";

type Filtro = EstadoDeVersion | "TODOS";

/** Primero lo que pide trabajo de una persona. */
const ORDEN: EstadoDeVersion[] = ["REVIEW_REQUIRED", "FAILED", "PROCESSING", "VALIDATED_ACTIVE", "INACTIVE"];
const TANDA = 50;

/** La lista de profesiogramas: cual falta revisar, cual fallo y cual ya usa el bot. */
export function DocumentosDeProfesiogramas({
  businessId,
  documentos,
}: {
  businessId: string;
  documentos: DocumentoDeProfesiograma[];
}) {
  const [busqueda, setBusqueda] = useState("");
  const [filtro, setFiltro] = useState<Filtro>("TODOS");
  const [cuantas, setCuantas] = useState(TANDA);
  const [subiendo, setSubiendo] = useState(false);

  const puesto = (d: DocumentoDeProfesiograma) => (d.estadoUltima ? ORDEN.indexOf(d.estadoUltima) : ORDEN.length);
  const filas = documentos
    .filter((d) => (!busqueda.trim() || coincideOpcion(d.empresa, busqueda)) && (filtro === "TODOS" || d.estadoUltima === filtro))
    .sort((a, b) => puesto(a) - puesto(b) || a.empresa.localeCompare(b.empresa, "es"));
  const filtros: { id: Filtro; label: string; n: number }[] = [
    { id: "TODOS", label: "Todos", n: documentos.length },
    ...ORDEN.map((e) => ({
      id: e as Filtro,
      label: ESTADO_DE_VERSION[e].label,
      n: documentos.filter((d) => d.estadoUltima === e).length,
    })).filter((f) => f.n > 0 || f.id === filtro),
  ];

  return (
    <section className="space-y-3" aria-label="Lista de profesiogramas">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold">Profesiogramas</h2>
        <Button size="sm" variant="outline" aria-expanded={subiendo} onClick={() => setSubiendo(!subiendo)}>
          <Upload aria-hidden /> Subir uno a mano
        </Button>
      </div>

      {subiendo && <SubirAMano businessId={businessId} />}

      {documentos.length === 0 ? (
        <Card className="px-4 py-10 text-center text-sm text-muted-foreground">
          Aquí saldrán las empresas cuando traigas los documentos.
        </Card>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar por estado">
              {filtros.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={filtro === f.id}
                  onClick={() => {
                    setFiltro(f.id);
                    setCuantas(TANDA);
                  }}
                  className={cn(
                    "h-8 rounded-full border px-3 text-xs font-medium transition-colors",
                    filtro === f.id
                      ? "border-transparent bg-[var(--badge-brand)] text-[var(--badge-brand-foreground)]"
                      : "border-border bg-card text-muted-foreground hover:text-foreground",
                  )}
                >
                  {f.label} <span className="tabular-nums">{f.n}</span>
                </button>
              ))}
            </div>
            <Input
              type="search"
              aria-label="Buscar empresa"
              placeholder="Buscar empresa"
              className="w-full sm:ml-auto sm:w-56"
              value={busqueda}
              onChange={(e) => {
                setBusqueda(e.target.value);
                setCuantas(TANDA);
              }}
            />
          </div>

          <Card className="overflow-hidden">
            <ul className="divide-y divide-border">
              {filas.slice(0, cuantas).map((d) => (
                <Fila key={d.id} d={d} />
              ))}
            </ul>
            {filas.length === 0 && (
              <p className="px-4 py-10 text-center text-sm text-muted-foreground">Ninguna empresa con ese filtro.</p>
            )}
          </Card>
          {filas.length > cuantas && (
            <div className="text-center">
              <Button variant="ghost" size="sm" onClick={() => setCuantas(cuantas + TANDA)}>
                Ver más ({filas.length - cuantas})
              </Button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

function Fila({ d }: { d: DocumentoDeProfesiograma }) {
  const e = d.estadoUltima ? ESTADO_DE_VERSION[d.estadoUltima] : null;
  const contenido = (
    <>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{d.empresa}</span>
        <span className="block truncate text-xs text-muted-foreground">
          {d.origen === "MANUAL" ? "Subido a mano" : "De la intranet"}
          {d.ultimaCreada && ` · ${fechaCorta(d.ultimaCreada)}`}
          {!d.activoEnFuente && " · Inactivo en la intranet: no se usa"}
        </span>
      </span>
      {e ? <Badge variant={e.variant}>{e.label}</Badge> : <Badge>Sin archivo</Badge>}
      <ChevronRight className={cn("size-4 shrink-0 text-muted-foreground", !d.ultimaVersion && "invisible")} aria-hidden />
    </>
  );
  const clase = "flex items-center gap-3 px-4 py-3 sm:px-5";
  return (
    <li>
      {d.ultimaVersion ? (
        <Link
          href={`/profesiogramas/versiones/${d.ultimaVersion}`}
          className={cn(clase, "transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--ring)]")}
        >
          {contenido}
        </Link>
      ) : (
        <div className={clase}>{contenido}</div>
      )}
    </li>
  );
}

function SubirAMano({ businessId }: { businessId: string }) {
  const [error, setError] = useState<string | null>(null);
  const [listo, setListo] = useState(false);
  const [subiendo, start] = useTransition();

  function subir(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const datos = new FormData(form);
    setError(null);
    setListo(false);
    start(async () => {
      const r = await subirProfesiogramaAction(businessId, datos);
      if (r.ok) {
        setListo(true);
        form.reset();
      } else setError(r.message);
    });
  }

  return (
    <Card className="p-4 sm:p-5">
      <form onSubmit={subir} className="grid gap-4 sm:grid-cols-2">
        <Field label="Empresa" htmlFor="prof-manual-empresa">
          <Input name="empresa" />
        </Field>
        <Field label="Archivo" htmlFor="prof-manual-archivo" hint="Excel, Word o PDF.">
          <input
            name="file"
            type="file"
            accept=".xlsx,.xls,.docx,.pdf"
            className="block w-full text-sm file:mr-3 file:h-9 file:rounded-lg file:border-0 file:bg-secondary file:px-3 file:text-sm file:font-medium"
          />
        </Field>
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
          <Button type="submit" size="sm" loading={subiendo}>
            Subir
          </Button>
          <span className="text-xs text-muted-foreground">No se compara con la intranet: si cambia, súbelo otra vez.</span>
        </div>
      </form>
      {error && <Alert variant="error" className="mt-3">{error}</Alert>}
      {listo && <Alert variant="success" className="mt-3">Subido. Sigue el paso 3 para que la IA lo lea.</Alert>}
    </Card>
  );
}
