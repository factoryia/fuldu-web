"use client";

import { useState, useTransition } from "react";
import { FileSpreadsheet } from "lucide-react";

import { importarListaDeDifusionAction } from "@/lib/actions/listas-de-difusion";
import type { ResultadoDeLista } from "@/lib/api";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import type { SegmentChannel } from "@/types";

/**
 * Importar una lista de difusion: la base de clientes en Excel (Pachamama,
 * 30 oct 2026). Cada telefono queda como chat archivado con la etiqueta de su
 * categoria; despues se buscan aqui mismo con esa etiqueta y "Incluir
 * contactos que nunca han escrito", y la campana sale como cualquier otra.
 */
export function ImportarLista({ businessId, canales }: { businessId: string; canales: SegmentChannel[] }) {
  const [abierto, setAbierto] = useState(false);
  const [archivo, setArchivo] = useState<File | null>(null);
  const [canal, setCanal] = useState(canales[0]?.id ?? "");
  const [resultado, setResultado] = useState<ResultadoDeLista | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [importando, startImportar] = useTransition();

  function cerrar() {
    setAbierto(false);
    setArchivo(null);
    setResultado(null);
    setError(null);
  }

  function importar() {
    if (!archivo) return;
    const datos = new FormData();
    datos.append("file", archivo);
    if (canales.length > 1 && canal) datos.append("channelId", canal);
    startImportar(async () => {
      setError(null);
      const r = await importarListaDeDifusionAction(businessId, datos);
      if (!r.ok) {
        setError(r.message);
        return;
      }
      setResultado(r.resultado);
    });
  }

  return (
    <>
      <Button type="button" variant="secondary" onClick={() => setAbierto(true)} disabled={canales.length === 0}>
        <FileSpreadsheet aria-hidden />
        Importar lista de difusión
      </Button>

      {abierto && (
        <Dialog
          title="Importar lista de difusión"
          description="Sube el Excel con tus clientes: una columna Teléfono y, si quieres, Nombre y Categoría. Cada categoría queda como una etiqueta «Lista: …» para escribirles con una plantilla."
          onClose={cerrar}
          size="lg"
        >
          <div className="w-full space-y-4">
            {error && <Alert variant="error">{error}</Alert>}

            {!resultado ? (
              <>
                <input
                  type="file"
                  aria-label="Excel de la lista"
                  accept=".xlsx,.xls"
                  onChange={(e) => setArchivo(e.target.files?.[0] ?? null)}
                  className="block w-full text-sm file:mr-3 file:rounded-md file:border-0 file:bg-secondary file:px-3 file:py-1.5 file:text-sm"
                />
                {canales.length > 1 && (
                  <label className="block text-sm">
                    <span className="mb-1 block text-xs text-muted-foreground">Número de WhatsApp</span>
                    <select
                      value={canal}
                      onChange={(e) => setCanal(e.target.value)}
                      className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
                    >
                      {canales.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.number}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <p className="text-xs text-muted-foreground">
                  Se lee la primera hoja. Los contactos quedan en Archivados hasta que contesten, y un número que ya
                  tiene chat no se duplica.
                </p>
                <div className="flex justify-end gap-2 border-t border-border pt-4">
                  <Button type="button" variant="ghost" onClick={cerrar}>
                    Cancelar
                  </Button>
                  <Button type="button" onClick={importar} loading={importando} disabled={!archivo}>
                    Importar
                  </Button>
                </div>
              </>
            ) : (
              <>
                <Alert variant="success">
                  {resultado.nuevos} contactos nuevos · {resultado.yaEstaban} ya tenían chat
                  {resultado.repetidos > 0 ? ` · ${resultado.repetidos} repetidos en el Excel` : ""}.
                </Alert>
                <ul className="divide-y divide-border rounded-xl border border-border">
                  {resultado.listas.map((l) => (
                    <li key={l.etiqueta} className="flex items-center justify-between px-3 py-2 text-sm">
                      <span className="font-medium">{l.etiqueta}</span>
                      <Badge>{l.contactos} contactos</Badge>
                    </li>
                  ))}
                </ul>
                {resultado.rechazadas.length > 0 && (
                  <div className="space-y-1">
                    <h3 className="text-sm font-medium">No entraron ({resultado.rechazadas.length})</h3>
                    <ul className="max-h-40 overflow-y-auto text-xs text-muted-foreground">
                      {resultado.rechazadas.map((r) => (
                        <li key={r.fila}>
                          Fila {r.fila}: {r.nombre ?? "sin nombre"}
                          {r.telefono ? ` (${r.telefono})` : ""} · {r.motivo}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                <p className="text-sm text-muted-foreground">
                  Para escribirles: busca con la etiqueta de la lista, marca «Incluir contactos que nunca han escrito»,
                  elige los chats y pulsa Preparar envío.
                </p>
                <div className="flex justify-end border-t border-border pt-4">
                  <Button type="button" onClick={cerrar}>
                    Listo
                  </Button>
                </div>
              </>
            )}
          </div>
        </Dialog>
      )}
    </>
  );
}
