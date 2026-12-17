import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, ChevronLeft } from "lucide-react";

import {
  FICHAS_CORREO,
  INFO_CORREO,
  type ComplementoId,
  type ProveedorCorreo,
} from "@/lib/complementos";
import { CorreoAcciones } from "@/components/ajustes/correo-acciones";
import type { PuedeEnCanales } from "@/components/cuentas/permisos-de-canales";
import { LogoComplemento } from "@/components/ajustes/logo-complemento";
import { Alert } from "@/components/ui/alert";
import type { InboxChannel } from "@/types";

/**
 * Ficha de producto de un correo: Gmail u Outlook.
 *
 * Es la misma pantalla para los dos porque detras es el mismo buzon y el mismo
 * flujo: se autoriza en el dialogo del proveedor y la contrasena no pasa por
 * Mezzi. Lo unico que cambia es la marca y a que dialogo se va.
 *
 * <h3>Los dos a la vez</h3>
 *
 * Un negocio puede tener Gmail y Outlook conectados al mismo tiempo, y cada
 * ficha solo habla de lo suyo: mira si HAY un buzon de SU proveedor, no si hay
 * alguno. Los correos de los dos entran a la misma bandeja y cada respuesta
 * sale por el buzon del hilo.
 */
export function CorreoFicha({
  businessId,
  ficha,
  proveedor,
  logo,
  channel,
  disponible,
  children,
  puede,
}: {
  /** Lo que el paquete deja hacer con el buzon (permisos v2). Sin pasarlo, todo. */
  puede?: PuedeEnCanales;
  businessId: string;
  /** Cual de las dos fichas es esta. */
  ficha: ComplementoId;
  proveedor: ProveedorCorreo;
  logo: string;
  /** El buzon de ESTE proveedor, o null si no hay. */
  channel: InboxChannel | null;
  /** Si el servidor tiene configurada la app de este proveedor. */
  disponible: boolean;
  children?: ReactNode;
}) {
  const texto = FICHAS_CORREO[ficha === "outlook" ? "outlook" : "gmail"];
  const conectado = channel !== null;

  return (
    <div className="mx-auto w-full max-w-2xl">
      <Link
        href="/ajustes/complementos"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ChevronLeft className="size-4" aria-hidden />
        Complementos
      </Link>

      <div className="mt-8">
        <LogoComplemento src={logo} size={56} />
      </div>

      <div className="mt-5 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">{texto.nombre}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{texto.subtitulo}</p>
          {conectado && (
            <p className="mt-1 truncate text-xs text-muted-foreground">{channel.accountRef}</p>
          )}
        </div>
        <CorreoAcciones
          businessId={businessId}
          channelId={channel?.id ?? null}
          proveedor={proveedor}
          conectado={conectado}
          disponible={disponible}
          puede={puede}
        />
      </div>

      {children ? <div className="mt-6">{children}</div> : null}

      {!disponible && !conectado && (
        <div className="mt-6">
          <Alert variant="info">
            {texto.nombre} todavia no esta configurado en el servidor. Escribenos
            y lo dejamos listo.
          </Alert>
        </div>
      )}

      <ul className="mt-8 space-y-2 rounded-2xl bg-muted/60 p-3 sm:p-4">
        {texto.capacidades.map((linea) => (
          <li
            key={linea}
            className="flex items-center gap-3 rounded-full bg-background px-4 py-3 text-sm shadow-sm ring-1 ring-border/60"
          >
            <span className="min-w-0 flex-1 leading-snug">{linea}</span>
            <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          </li>
        ))}
      </ul>

      <p className="mt-6 text-sm text-muted-foreground">{texto.descripcion}</p>

      <section className="mt-10">
        <h2 className="text-sm font-medium">Aplicacion</h2>
        <div className="mt-3 flex items-center gap-2.5">
          <LogoComplemento src={logo} size={22} />
          <span className="text-sm">{texto.aplicacion}</span>
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-sm font-medium">Informacion</h2>
        <dl className="mt-3 divide-y divide-border border-t border-border text-sm">
          <Info fila="Funcionalidades" valor={INFO_CORREO.funcionalidades} />
          <Info fila="Desarrollador" valor={INFO_CORREO.desarrollador} />
          <Info fila="Categoria" valor={INFO_CORREO.categoria} />
          <Info fila="Version" valor={INFO_CORREO.version} />
        </dl>
        <p className="mt-4 text-xs leading-relaxed text-muted-foreground">{texto.aviso}</p>
      </section>
    </div>
  );
}

function Info({ fila, valor }: { fila: string; valor: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-3">
      <dt className="text-muted-foreground">{fila}</dt>
      <dd className="text-right">{valor}</dd>
    </div>
  );
}
