"use client";

import { Columns3, Plus, Rows3 } from "lucide-react";
import { useState } from "react";

import { BLOQUES } from "@/lib/editor/bloques";
import { useEditorLienzo } from "@/lib/editor/editor-lienzo";
import { hijosDe } from "@/lib/editor/pagina";
import { Seccion } from "@/lib/editor/estilos";
import type { BloqueGuardado, PropsDeRender } from "@/lib/editor/tipos";

const DISPOSICION: Record<string, string> = {
  COLUMNA: "flex flex-col",
  FILA: "flex flex-row flex-wrap items-stretch",
  GRILLA2: "grid grid-cols-1 sm:grid-cols-2",
  GRILLA3: "grid grid-cols-1 sm:grid-cols-3",
};

const GAP: Record<string, string> = {
  NINGUNO: "gap-0",
  CORTO: "gap-3",
  NORMAL: "gap-6",
  AMPLIO: "gap-10",
};

const JUSTIFICAR: Record<string, string> = {
  INICIO: "justify-start",
  CENTRO: "justify-center",
  ENTRE: "justify-between",
  FINAL: "justify-end",
};

const ALINEAR: Record<string, string> = {
  INICIO: "items-start",
  CENTRO: "items-center",
  FINAL: "items-end",
  ESTIRAR: "items-stretch",
};

const MIN_ALTO: Record<string, string> = {
  NINGUNO: "",
  MEDIO: "min-h-48",
  ALTO: "min-h-80",
  PANTALLA: "min-h-[28rem] sm:min-h-[85svh]",
};

const HIJOS_PLANOS =
  "[&>section]:py-0 [&>header]:py-0 [&>footer]:py-0 [&>section>div]:mx-0 [&>section>div]:max-w-none [&>section>div]:px-0 [&>header>div]:mx-0 [&>header>div]:max-w-none [&>header>div]:px-0";

/**
 * Caja de layout: el div/flex/grid que el dueno arma arrastrando bloques dentro.
 * Por detras es exactamente eso — un contenedor CSS con hijos.
 */
export function ContenedorBloque({ props, tienda, sitio, vista }: PropsDeRender) {
  const editor = useEditorLienzo();
  const hijos = hijosDe({ type: "Contenedor", props } as BloqueGuardado);
  const enEditor = vista === "editor" && editor;
  const disposicion = DISPOSICION[String(props.disposicion ?? "COLUMNA")] ?? DISPOSICION.COLUMNA;
  const fotoUrl = props.fotoFondo?.imagenUrl as string | undefined;
  const oscurecer = Number(props.oscurecer ?? 0) / 100;

  const inner = (
    <div className={`relative z-10 ${enEditor ? "group/caja" : ""}`}>
      <div
        className={`${disposicion} ${GAP[String(props.gap ?? "NORMAL")] ?? GAP.NORMAL} ${JUSTIFICAR[String(props.justificar ?? "INICIO")] ?? ""} ${ALINEAR[String(props.alinear ?? "INICIO")] ?? ""} ${HIJOS_PLANOS} ${MIN_ALTO[String(props.minAlto ?? "NINGUNO")] ?? ""}`}
      >
        {hijos.map((h, i) =>
          enEditor && editor ? (
            <div key={h.props.id} className="min-w-0">
              {editor.pintarHijo(h, { padreId: props.id, indice: i, total: hijos.length })}
            </div>
          ) : (
            <PintarHijo key={h.props.id} bloque={h} tienda={tienda} sitio={sitio} vista={vista} />
          ),
        )}
      </div>
      {enEditor && editor && (
        <AgregarDentro
          padreId={props.id}
          vacio={hijos.length === 0}
          disposicion={String(props.disposicion ?? "COLUMNA")}
          elegido={editor.seleccion === props.id}
          onInsertar={editor.insertarDentro}
          onCambiarProps={editor.cambiarProps}
        />
      )}
    </div>
  );

  return (
    <Seccion
      estilo={props.estilo}
      className={fotoUrl ? "relative overflow-hidden" : undefined}
    >
      {fotoUrl && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={fotoUrl} alt={props.fotoFondo?.alt ?? ""} className="absolute inset-0 size-full object-cover" />
          {oscurecer > 0 && (
            <div className="absolute inset-0" style={{ backgroundColor: `rgba(0,0,0,${oscurecer})` }} aria-hidden />
          )}
        </>
      )}
      {inner}
    </Seccion>
  );
}

function PintarHijo({
  bloque,
  tienda,
  sitio,
  vista,
}: {
  bloque: BloqueGuardado;
  tienda: PropsDeRender["tienda"];
  sitio: PropsDeRender["sitio"];
  vista: PropsDeRender["vista"];
}) {
  const def = BLOQUES[bloque.type];
  if (!def) return null;
  return <def.Render props={bloque.props} tienda={tienda} sitio={sitio} vista={vista} anidado />;
}

function AgregarDentro({
  padreId,
  vacio,
  disposicion,
  elegido,
  onInsertar,
  onCambiarProps,
}: {
  padreId: string;
  vacio: boolean;
  disposicion: string;
  elegido: boolean;
  onInsertar: (padreId: string, tipo: string, indice?: number) => void;
  onCambiarProps: (id: string, props: Record<string, unknown>) => void;
}) {
  const [abierto, setAbierto] = useState(false);
  const rapidos = ["Marca", "Encabezado", "Texto", "Imagen", "Botones", "Contenedor"];
  const atajosVacios = [
    { tipo: "Marca", etiqueta: "Logo y nombre" },
    { tipo: "Botones", etiqueta: "Botones" },
    { tipo: "Texto", etiqueta: "Texto" },
  ];

  if (vacio) {
    return (
      <div
        className="flex min-h-36 w-full flex-col items-center justify-center gap-4 rounded-xl border border-dashed border-border bg-muted/20 px-4 py-6"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="text-xs font-medium text-foreground">Caja vacia — elige como ordenar</p>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            title="Columna: piezas una debajo de otra"
            aria-pressed={disposicion === "COLUMNA"}
            onClick={() => onCambiarProps(padreId, { disposicion: "COLUMNA" })}
            className={`flex w-28 flex-col items-center gap-2 rounded-lg border p-3 text-[10px] font-medium transition-colors ${
              disposicion === "COLUMNA"
                ? "border-primary bg-primary/10 text-foreground"
                : "border-border bg-background text-muted-foreground hover:bg-muted"
            }`}
          >
            <Rows3 className="size-4" aria-hidden />
            <span className="flex flex-col gap-0.5">
              <span className="h-1.5 w-10 rounded-sm bg-current/40" />
              <span className="h-1.5 w-10 rounded-sm bg-current/40" />
              <span className="h-1.5 w-10 rounded-sm bg-current/40" />
            </span>
            Columna
          </button>
          <button
            type="button"
            title="Fila: piezas una al lado de otra"
            aria-pressed={disposicion === "FILA"}
            onClick={() => onCambiarProps(padreId, { disposicion: "FILA" })}
            className={`flex w-28 flex-col items-center gap-2 rounded-lg border p-3 text-[10px] font-medium transition-colors ${
              disposicion === "FILA"
                ? "border-primary bg-primary/10 text-foreground"
                : "border-border bg-background text-muted-foreground hover:bg-muted"
            }`}
          >
            <Columns3 className="size-4" aria-hidden />
            <span className="flex gap-0.5">
              <span className="h-6 w-2 rounded-sm bg-current/40" />
              <span className="h-6 w-2 rounded-sm bg-current/40" />
              <span className="h-6 w-2 rounded-sm bg-current/40" />
            </span>
            Fila
          </button>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {atajosVacios.map(({ tipo, etiqueta }) => {
            const def = BLOQUES[tipo];
            if (!def) return null;
            return (
              <button
                key={tipo}
                type="button"
                onClick={() => onInsertar(padreId, tipo)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground hover:bg-muted"
              >
                <def.icono className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
                {etiqueta}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setAbierto((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-border px-2.5 py-1.5 text-xs text-muted-foreground hover:bg-muted"
          >
            <Plus className="size-3.5" aria-hidden />
            Mas
          </button>
        </div>
        {abierto && (
          <div className="z-40 w-48 rounded-xl border border-border bg-background p-1.5 shadow-lg">
            {rapidos.map((tipo) => {
              const def = BLOQUES[tipo];
              if (!def) return null;
              return (
                <button
                  key={tipo}
                  type="button"
                  onClick={() => {
                    onInsertar(padreId, tipo);
                    setAbierto(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs hover:bg-muted"
                >
                  <def.icono className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
                  {def.nombre}
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={`pointer-events-none absolute inset-x-0 bottom-0 z-30 flex justify-center pb-1 transition-opacity ${
        abierto || elegido
          ? "pointer-events-auto opacity-100"
          : "opacity-0 group-hover/caja:pointer-events-auto group-hover/caja:opacity-100"
      }`}
    >
      <div className="relative">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setAbierto((v) => !v);
          }}
          className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/95 px-2.5 py-1 text-[11px] font-medium text-muted-foreground shadow-sm backdrop-blur-sm hover:bg-muted hover:text-foreground"
        >
          <Plus className="size-3.5" aria-hidden />
          Agregar
        </button>
        {abierto && (
          <div
            className="absolute bottom-full left-1/2 z-40 mb-1 w-48 -translate-x-1/2 rounded-xl border border-border bg-background p-1.5 shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            {rapidos.map((tipo) => {
              const def = BLOQUES[tipo];
              if (!def) return null;
              return (
                <button
                  key={tipo}
                  type="button"
                  onClick={() => {
                    onInsertar(padreId, tipo);
                    setAbierto(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs hover:bg-muted"
                >
                  <def.icono className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
                  {def.nombre}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
