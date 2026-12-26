import Link from "next/link";
import { ArrowLeft, FileText } from "lucide-react";

import { ESTADO_PUNTO, fechaCorta, miles, NIVEL_COMBUSTIBLE } from "@/lib/flota";
import { ResultadoBadge } from "@/components/flota/preoperacionales";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button-variants";
import type { EstadoDePunto, Preoperacional, Vehiculo } from "@/types";

const VARIANTE: Record<EstadoDePunto, "success" | "danger" | "neutral"> = { BUENO: "success", MALO: "danger", NO_APLICA: "neutral" };

/** Uno ya firmado: primero lo malo con su foto y despues todos los puntos. No se edita. */
export function PreoperacionalDetalle({ preoperacional: p, vehiculo }: { preoperacional: Preoperacional; vehiculo: Vehiculo | null }) {
  const malos = p.respuestas.filter((r) => r.estado === "MALO");
  const partes = [...new Set(p.respuestas.map((r) => r.parte))];
  const datos = [
    ["Inspeccionó", p.inspector],
    ["Documento", p.inspectorDocumento],
    ["Kilometraje", p.kilometraje == null ? "Sin dato" : `${miles(p.kilometraje)} km`],
    ["Combustible", NIVEL_COMBUSTIBLE[p.combustible]],
  ];

  return (
    <div className="space-y-6">
      <Link href="/flota/preoperacionales" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden />
        Preoperacionales
      </Link>
      <header className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-border bg-card p-4">
        <div>
          <h2 className="text-xl font-semibold">{vehiculo?.placa ?? "Vehículo"}</h2>
          <p className="text-sm text-muted-foreground">
            {fechaCorta(p.fecha)}
            {p.porEnlace && " · hecho con un enlace"}
          </p>
          <div className="mt-2">
            <ResultadoBadge resultado={p.resultado} />
          </div>
        </div>
        <a className={buttonVariants({ variant: "outline", size: "sm" })} href={`/api/flota/preoperacionales/${p.id}/pdf`} target="_blank" rel="noreferrer">
          <FileText aria-hidden />
          Abrir PDF
        </a>
        <dl className="grid w-full grid-cols-2 gap-4 border-t border-border pt-4 text-sm sm:grid-cols-4">
          {datos.map(([nombre, valor]) => (
            <div key={nombre} className="min-w-0">
              <dt className="text-xs text-muted-foreground">{nombre}</dt>
              <dd className="break-words font-medium">{valor}</dd>
            </div>
          ))}
        </dl>
      </header>

      {malos.length > 0 && (
        <section aria-label="Lo que está malo">
          <h3 className="mb-2 text-sm font-semibold">
            Lo que está malo <span className="font-normal tabular-nums text-muted-foreground">{malos.length}</span>
          </h3>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {malos.map((r) => (
              <li key={r.clave} className="overflow-hidden rounded-xl border border-border bg-card">
                {r.foto && (
                  <a href={r.foto} target="_blank" rel="noreferrer">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={r.foto} alt={`Foto de ${r.punto}`} className="aspect-video w-full bg-secondary object-cover" />
                  </a>
                )}
                <p className="p-3 text-sm font-medium">
                  {r.punto}
                  {r.nota && <span className="block font-normal text-muted-foreground">{r.nota}</span>}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid items-start gap-4 lg:grid-cols-2">
        {partes.map((parte) => (
          <section key={parte} aria-label={parte} className="rounded-xl border border-border bg-card">
            <h3 className="p-4 pb-2 text-sm font-semibold">{parte}</h3>
            <ul className="divide-y divide-border">
              {p.respuestas
                .filter((r) => r.parte === parte)
                .map((r) => (
                  <li key={r.clave} className="flex items-center justify-between gap-3 px-4 py-2 text-sm">
                    <span className="min-w-0">
                      {r.punto}
                      {r.vence && <span className="block text-xs text-muted-foreground">Vence el {fechaCorta(r.vence)}</span>}
                    </span>
                    <Badge variant={VARIANTE[r.estado]} className="shrink-0">
                      {ESTADO_PUNTO[r.estado]}
                    </Badge>
                  </li>
                ))}
            </ul>
          </section>
        ))}
        <section aria-label="Firma" className="rounded-xl border border-border bg-card p-4 text-sm">
          {p.observaciones && (
            <>
              <h3 className="font-semibold">Observaciones</h3>
              <p className="mb-4 mt-1 whitespace-pre-line text-muted-foreground">{p.observaciones}</p>
            </>
          )}
          <h3 className="font-semibold">Firma</h3>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.firma} alt={`Firma de ${p.inspector}`} className="mt-2 max-h-32 rounded-lg border border-border bg-white" />
        </section>
      </div>
    </div>
  );
}
