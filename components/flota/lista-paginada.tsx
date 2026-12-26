"use client";

import { useState } from "react";

import { Pagination } from "@/components/ui/pagination";
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "@/components/ui/table";

/** Cuantos hay de cada cosa, arriba de la lista. */
export function TotalesDeFlota({ totales }: { totales: readonly (readonly [string, number])[] }) {
  return (
    <dl className="mb-4 grid grid-cols-3 gap-3">
      {totales.map(([label, n]) => (
        <div key={label} className="rounded-xl border border-border bg-card px-4 py-3">
          <dt className="text-xs text-muted-foreground">{label}</dt>
          <dd className="mt-1 text-2xl font-semibold tabular-nums">{n}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Una tabla por paginas. Quien la usa le cambia la `key` al filtrar: asi vuelve a la primera. */
export function ListaPaginada<T extends { id: string }>({
  filas,
  columnas,
  celdas,
  acciones,
  vacio,
}: {
  filas: readonly T[];
  columnas: readonly string[];
  /** Una por columna. */
  celdas: (fila: T) => React.ReactNode[];
  /** Los botones del final; sin permiso, no van. */
  acciones?: (fila: T) => React.ReactNode;
  vacio: string;
}) {
  const [pagina, setPagina] = useState(1);
  const [porPagina, setPorPagina] = useState(12);
  const paginas = Math.max(1, Math.ceil(filas.length / porPagina));
  const actual = Math.min(pagina, paginas);

  if (filas.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">{vacio}</p>
    );
  }
  return (
    <>
      <div className="rounded-xl border border-border bg-card">
        <Table>
          <TableHead>
            <tr>
              {columnas.map((c) => (
                <TableHeaderCell key={c} className="whitespace-nowrap">
                  {c}
                </TableHeaderCell>
              ))}
              {acciones && (
                <TableHeaderCell className="relative">
                  <span className="sr-only">Acciones</span>
                </TableHeaderCell>
              )}
            </tr>
          </TableHead>
          <TableBody>
            {filas.slice((actual - 1) * porPagina, actual * porPagina).map((f) => (
              <TableRow key={f.id}>
                {celdas(f).map((c, i) => (
                  <TableCell key={i} className="py-2">
                    {c}
                  </TableCell>
                ))}
                {acciones && (
                  <TableCell>
                    <span className="flex justify-end">{acciones(f)}</span>
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      {filas.length > 6 && (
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
    </>
  );
}
