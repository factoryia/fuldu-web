"use client";

import { Badge } from "@/components/ui/badge";
import {
  COINCIDENCIAS,
  type BloqueoDeConciliacion,
  type CandidatoEvaluado,
  type Coincidencia,
} from "@/lib/conciliacion-lucia";
import { ESTADOS_IDENTIFICACION, tono, type EstadoIdentificacion } from "@/lib/identificacion-lucia";

export function InsigniaDeCoincidencia({ coincidencia }: { coincidencia: Coincidencia }) {
  const c = COINCIDENCIAS[coincidencia];
  return <Badge variant={c.tono}>{c.texto}</Badge>;
}

export function InsigniaDeEstado({ estado, prefijo }: { estado: EstadoIdentificacion | null; prefijo?: string }) {
  if (!estado) return null;
  return (
    <Badge variant={tono(estado)}>
      {prefijo ? `${prefijo}: ` : ""}
      {ESTADOS_IDENTIFICACION[estado]}
    </Badge>
  );
}

/** Por que se propone un candidato y que lo diferencia, en palabras. */
export function RazonesDelCandidato({ evaluacion }: { evaluacion: CandidatoEvaluado }) {
  if (evaluacion.razones.length === 0) return null;
  return (
    <ul className="list-disc space-y-0.5 pl-4 text-xs text-muted-foreground">
      {evaluacion.razones.map((r) => (
        <li key={r}>{r}</li>
      ))}
    </ul>
  );
}

/**
 * Lo que dijo el backend en la vista previa: si hay bloqueos no se ofrece
 * confirmar (nada cambio); los avisos y lo que no se toca, siempre a la vista.
 */
export function LoQueDiceLaRevision({
  bloqueos,
  avisos,
  intacto = [],
}: {
  bloqueos: BloqueoDeConciliacion[];
  avisos: string[];
  intacto?: string[];
}) {
  return (
    <div className="space-y-2 text-xs">
      {bloqueos.length > 0 && (
        <div role="alert" className="space-y-1">
          <p className="font-medium">No se puede hacer todavia. Nada cambio:</p>
          <ul className="list-disc space-y-1 pl-4">
            {bloqueos.map((b) => (
              <li key={b.codigo + b.mensaje}>{b.mensaje}</li>
            ))}
          </ul>
        </div>
      )}
      {avisos.length > 0 && (
        <ul className="list-disc space-y-1 pl-4 text-muted-foreground">
          {avisos.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
      )}
      {intacto.length > 0 && (
        <div className="space-y-1">
          <p className="font-medium">No cambia:</p>
          <ul className="list-disc space-y-1 pl-4 text-muted-foreground">
            {intacto.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/** El motivo de una decision: queda en el historial y en la auditoria. */
export function Motivo({
  valor,
  onChange,
  obligatorio,
  etiqueta = "Motivo",
  disabled,
}: {
  valor: string;
  onChange: (v: string) => void;
  obligatorio?: boolean;
  etiqueta?: string;
  disabled?: boolean;
}) {
  return (
    <label className="block space-y-1 text-xs">
      <span className="font-medium">
        {etiqueta}
        {obligatorio ? "" : " (opcional)"}
      </span>
      <textarea
        className="admin-control min-h-16 w-full py-2 text-sm"
        value={valor}
        maxLength={1000}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}
