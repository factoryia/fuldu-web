"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Pencil, Plus } from "lucide-react";

import { agruparPorDueno, ESTADO_CONDUCTOR, ESTADO_VEHICULO, miles, PROPIEDAD, vigencia } from "@/lib/flota";
import { sinTildes } from "@/lib/sedes";
import { AvisoBadge } from "@/components/flota/aviso-badge";
import { FichaForm } from "@/components/flota/ficha-form";
import { VigenciaBadge } from "@/components/flota/vigencia";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { SearchInput } from "@/components/ui/search-input";
import { SelectNative } from "@/components/ui/select-native";
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "@/components/ui/table";
import type { AvisoDeFlota, Conductor, DocumentoDeFlota, TipoDeDocumentoDeFlota, Vehiculo } from "@/types";

type Lista = { dueno: "VEHICULO"; fichas: Vehiculo[] } | { dueno: "CONDUCTOR"; fichas: Conductor[] };

const VARIANTE = {
  DISPONIBLE: "success",
  EN_SERVICIO: "neutral",
  MANTENIMIENTO: "warning",
  SUSPENDIDO: "danger",
  RETIRADO: "neutral",
  ACTIVO: "success",
  INACTIVO: "neutral",
} as const;

export function EstadoBadge({ estado }: { estado: Vehiculo["estado"] | Conductor["estado"] }) {
  return (
    <Badge variant={VARIANTE[estado]} className="whitespace-nowrap">
      {{ ...ESTADO_VEHICULO, ...ESTADO_CONDUCTOR }[estado]}
    </Badge>
  );
}

const COLUMNAS = {
  VEHICULO: ["Placa", "Móvil", "Vehículo", "Capacidad", "Kilometraje", "Estado", "Propiedad", "SOAT", "Técnico-mecánica"],
  CONDUCTOR: ["Conductor", "Documento", "Teléfono", "Estado", "Categorías", "Licencia", "Examen médico"],
} as const;

/** Lo que ya tiene su propia columna: sus avisos no se repiten bajo el nombre. */
const EN_COLUMNA: readonly TipoDeDocumentoDeFlota[] = [
  "SOAT", "REVISION_TECNICOMECANICA", "LICENCIA_CONDUCCION", "EXAMEN_MEDICO",
];

const buscable = (f: Vehiculo | Conductor) =>
  sinTildes(
    ("placa" in f
      ? [f.placa, f.numeroInterno, f.marca, f.linea, f.version, f.propietario]
      : [f.nombres, f.apellidos, f.documento, f.telefono, f.ciudad]
    )
      .filter(Boolean)
      .join(" "),
  );

/** Retirado o inactivo: se conserva, pero no estorba en la lista. */
const fuera = (f: Vehiculo | Conductor) => f.estado === "RETIRADO" || f.estado === "INACTIVO";

/** La lista de vehiculos o la de conductores: cuantos hay, buscar, filtrar, crear y editar. Cada fila abre su ficha. */
export function FlotaManager({
  businessId,
  lista,
  avisos,
  documentos,
  hoy,
  puedeCrear,
  puedeEditar,
}: {
  businessId: string;
  lista: Lista;
  avisos: readonly AvisoDeFlota[];
  documentos: readonly DocumentoDeFlota[];
  /** 2026-12-26: lo dice el servidor, para que el color no cambie al hidratar. */
  hoy: string;
  puedeCrear: boolean;
  puedeEditar: boolean;
}) {
  const router = useRouter();
  const [busqueda, setBusqueda] = useState("");
  const [estado, setEstado] = useState("");
  const [pagina, setPagina] = useState(1);
  const [porPagina, setPorPagina] = useState(12);
  const [editando, setEditando] = useState<string | "nueva" | null>(null);

  const esVehiculo = lista.dueno === "VEHICULO";
  const base = esVehiculo ? "/flota/vehiculos" : "/flota/conductores";
  const estados: Record<string, string> = esVehiculo ? ESTADO_VEHICULO : ESTADO_CONDUCTOR;
  const fichas: readonly (Vehiculo | Conductor)[] = lista.fichas;
  const porDueno = useMemo(() => agruparPorDueno(avisos), [avisos]);
  const documentosDe = useMemo(() => agruparPorDueno(documentos), [documentos]);

  const cuantos = (e: string) => fichas.filter((f) => f.estado === e).length;
  const resumen = esVehiculo
    ? [
        ["Total", fichas.length - cuantos("RETIRADO")],
        ["Disponibles", cuantos("DISPONIBLE")],
        ["En servicio", cuantos("EN_SERVICIO")],
        ["En mantenimiento", cuantos("MANTENIMIENTO")],
      ]
    : [
        ["Total", fichas.length],
        ["Activos", cuantos("ACTIVO")],
        ["Inactivos", cuantos("INACTIVO")],
        ["Suspendidos", cuantos("SUSPENDIDO")],
      ];

  const buscado = sinTildes(busqueda.trim());
  // Buscando se mira todo: quien busca una placa retirada quiere encontrarla.
  const encontradas = fichas.filter(
    (f) => (estado ? f.estado === estado : buscado || !fuera(f)) && buscable(f).includes(buscado),
  );
  const paginas = Math.max(1, Math.ceil(encontradas.length / porPagina));
  const actual = Math.min(pagina, paginas);
  const visibles = encontradas.slice((actual - 1) * porPagina, actual * porPagina);

  function celdas(f: Vehiculo | Conductor) {
    const suyos = documentosDe.get(f.id) ?? [];
    const como = (tipo: TipoDeDocumentoDeFlota) => <VigenciaBadge vigencia={vigencia(suyos, tipo, hoy)} />;
    if ("placa" in f) {
      return [
        f.numeroInterno ?? "—",
        [f.marca, f.linea, f.modelo].filter(Boolean).join(" "),
        f.pasajeros,
        `${miles(f.kilometraje)} km`,
        <EstadoBadge key="e" estado={f.estado} />,
        PROPIEDAD[f.propiedad],
        como("SOAT"),
        como("REVISION_TECNICOMECANICA"),
      ];
    }
    return [
      `${f.tipoDocumento} ${f.documento}`,
      f.telefono ?? "—",
      <EstadoBadge key="e" estado={f.estado} />,
      vigencia(suyos, "LICENCIA_CONDUCCION", hoy).documento?.categoriasLicencia.join(", ") || "—",
      como("LICENCIA_CONDUCCION"),
      como("EXAMEN_MEDICO"),
    ];
  }

  return (
    <section>
      <dl className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {resumen.map(([label, n]) => (
          <div key={label} className="rounded-xl border border-border bg-card px-4 py-3">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums">{n}</dd>
          </div>
        ))}
      </dl>

      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <SearchInput
          className="min-w-0 sm:flex-1"
          aria-label="Buscar"
          value={busqueda}
          onChange={(e) => {
            setBusqueda(e.target.value);
            setPagina(1);
          }}
          placeholder={esVehiculo ? "Buscar placa, móvil, marca o modelo" : "Buscar nombre, documento o teléfono"}
        />
        <SelectNative
          aria-label="Estado"
          className="sm:w-56"
          value={estado}
          onChange={(e) => {
            setEstado(e.target.value);
            setPagina(1);
          }}
        >
          <option value="">{esVehiculo ? "Todos menos retirados" : "Todos menos inactivos"}</option>
          {Object.entries(estados).map(([valor, label]) => (
            <option key={valor} value={valor}>
              {label}
            </option>
          ))}
        </SelectNative>
        {puedeCrear && (
          <Button className="h-10" onClick={() => setEditando("nueva")}>
            <Plus aria-hidden />
            {esVehiculo ? "Agregar vehículo" : "Agregar conductor"}
          </Button>
        )}
      </div>

      {visibles.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
          {buscado || estado
            ? "Nada coincide con la búsqueda."
            : esVehiculo
              ? "Todavía no hay vehículos en la flota."
              : "Todavía no hay conductores activos."}
        </p>
      ) : (
        <div className="rounded-xl border border-border bg-card">
          <Table>
            <TableHead>
              <tr>
                {COLUMNAS[lista.dueno].map((c) => (
                  <TableHeaderCell key={c} className="whitespace-nowrap">
                    {c}
                  </TableHeaderCell>
                ))}
                {puedeEditar && (
                  <TableHeaderCell className="relative">
                    <span className="sr-only">Acciones</span>
                  </TableHeaderCell>
                )}
              </tr>
            </TableHead>
            <TableBody>
              {visibles.map((f) => {
                const nombre = "placa" in f ? f.placa : `${f.nombres} ${f.apellidos}`;
                const otros = porDueno.get(f.id)?.filter((a) => !EN_COLUMNA.includes(a.tipo)) ?? [];
                return (
                  <TableRow key={f.id}>
                    <TableCell className="py-2">
                      <Link href={`${base}/${f.id}`} className="whitespace-nowrap font-semibold hover:underline">
                        {nombre}
                      </Link>
                      {otros.length > 0 && (
                        <span className="mt-1 flex flex-col items-start gap-1">
                          {otros.map((a) => (
                            <AvisoBadge key={a.documento} aviso={a} conDocumento />
                          ))}
                        </span>
                      )}
                    </TableCell>
                    {celdas(f).map((c, i) => (
                      <TableCell key={i} className="whitespace-nowrap tabular-nums">
                        {c}
                      </TableCell>
                    ))}
                    {puedeEditar && (
                      <TableCell>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="size-8 text-muted-foreground"
                          aria-label={`Editar ${nombre}`}
                          onClick={() => setEditando(f.id)}
                        >
                          <Pencil aria-hidden />
                        </Button>
                      </TableCell>
                    )}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
      {encontradas.length > 6 && (
        <Pagination
          className="mt-4"
          page={actual}
          totalPages={paginas}
          pageSize={porPagina}
          onPageChange={setPagina}
          onPageSizeChange={(n) => {
            setPorPagina(n);
            setPagina(1);
          }}
        />
      )}

      {editando && (
        <FichaForm
          businessId={businessId}
          dueno={lista.dueno}
          ficha={lista.fichas.find((f) => f.id === editando) ?? null}
          onCerrar={() => setEditando(null)}
          onGuardada={(id) => {
            // Recien creado, lo que sigue son sus documentos y sus fotos: estan en su ficha.
            if (editando === "nueva") router.push(`${base}/${id}`);
            setEditando(null);
          }}
        />
      )}
    </section>
  );
}
