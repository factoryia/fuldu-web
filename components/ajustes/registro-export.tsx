"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Download, Loader2 } from "lucide-react";

import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { toast } from "@/lib/toast";

/**
 * El menu que se lleva el registro en un archivo.
 *
 * <b>Dos formatos, una sola descarga.</b> CSV y Excel piden la misma URL con el
 * mismo filtro y solo cambian el parametro del formato: no son dos
 * funcionalidades, son dos maneras de escribir el mismo archivo, y el backend
 * las resuelve con la misma consulta y la misma reja.
 *
 * <b>Se lleva los filtros que hay en la URL, tal cual.</b> No los traduce: eso
 * lo hace el handler del servidor, que es quien sabe que el backend tiene un
 * filtro por bitacora. Aqui solo se copia lo que el usuario tiene puesto,
 * incluida la pestana, para que el archivo sea el registro que esta mirando.
 *
 * <b>Y se lleva las dos bitacoras, no solo la pestana abierta.</b> La pantalla
 * las separa porque son dos consultas y traerlas juntas siempre seria traer de
 * mas; un archivo de auditoria es lo contrario: lo que se le pide es poder leer
 * en la misma linea de tiempo quien entro y que cambio. Cada fila dice de cual
 * de las dos sale.
 *
 * <h3>Por que se baja con fetch y no con un enlace</h3>
 *
 * Un {@code <a download>} es mas simple y era lo que habia mientras solo existia
 * el CSV, pero deja al usuario sin dos cosas que aqui hacen falta: el aviso de
 * que el archivo se esta generando -un registro grande tarda- y el error
 * cuando algo falla, que con un enlace acaba siendo una pestana con un JSON o,
 * peor, nada. Bajandolo aqui se sabe cuando termina y por que no termino.
 */
export function RegistroExport({ businessId }: { businessId: string }) {
  const params = useSearchParams();
  const [bajando, setBajando] = useState<Formato | null>(null);

  async function descargar(formato: Formato) {
    if (bajando) return;
    setBajando(formato);

    try {
      const consulta = new URLSearchParams({ businessId, format: formato });
      for (const clave of FILTROS) {
        const valor = params.get(clave);
        if (valor) consulta.set(clave, valor);
      }

      const respuesta = await fetch(`/api/registro/exportar?${consulta}`);
      if (!respuesta.ok) {
        toast.error(
          respuesta.status === 403
            ? "No tienes permiso para descargar el registro."
            : "No pudimos generar el archivo. Vuelve a intentarlo.",
        );
        return;
      }

      guardar(
        await respuesta.blob(),
        nombreDe(respuesta.headers.get("Content-Disposition"), formato),
      );
    } catch {
      // Se cayo la red o la peticion se corto a mitad. El registro no se ha
      // tocado -esto solo lee-, asi que basta con volver a intentarlo.
      toast.error("No pudimos contactar el servidor. Vuelve a intentarlo.");
    } finally {
      setBajando(null);
    }
  }

  return (
    <DropdownMenu
      trigger={
        <>
          {bajando ? (
            <Loader2 className="size-3.5 animate-spin" aria-hidden />
          ) : (
            <Download className="size-3.5" aria-hidden />
          )}
          {bajando ? "Generando..." : "Descargar"}
        </>
      }
      triggerClassName="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-[13px] font-medium text-foreground transition-colors hover:bg-accent disabled:opacity-60"
      disabled={bajando !== null}
      items={[
        { label: "CSV", onClick: () => descargar("csv") },
        { label: "Excel (.xlsx)", onClick: () => descargar("xlsx") },
      ]}
    />
  );
}

type Formato = "csv" | "xlsx";

/** Lo que la pantalla puede tener puesto. La pestana entra: decide a que fuente aplica. */
const FILTROS = ["vista", "persona", "userId", "module", "action", "from", "to"];

/**
 * Entrega el archivo al navegador.
 *
 * El enlace temporal se suelta despues de usarlo: sin el revoke, el archivo se
 * queda en memoria de la pestana hasta que se recargue, y un registro grande no
 * es poco.
 */
function guardar(archivo: Blob, nombre: string) {
  const url = URL.createObjectURL(archivo);
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = nombre;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  URL.revokeObjectURL(url);
}

/**
 * El nombre que puso el servidor.
 *
 * Lo decide el backend porque es quien sabe si el registro salio entero o
 * recortado -ese archivo se llama "-parcial", y es la unica senal que sobrevive
 * a que alguien lo adjunte a un correo-. Si por lo que sea no viene, se arma uno
 * con la fecha, que es peor pero no deja al usuario con un "descarga (1)".
 */
function nombreDe(disposition: string | null, formato: Formato): string {
  const encontrado = disposition?.match(/filename="([^"]+)"/);
  if (encontrado) return encontrado[1];

  const fecha = new Date().toISOString().slice(0, 10);
  return `registro-${fecha}.${formato}`;
}
