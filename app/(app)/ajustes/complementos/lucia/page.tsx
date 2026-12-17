import Link from "next/link";

import { BackendError, getConexionLucia } from "@/lib/api";
import { requirePage } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminScroll } from "@/components/admin/admin-scroll";
import { ConexionLuciaForm } from "@/components/admin/lucia/conexion-lucia";
import { Alert } from "@/components/ui/alert";
import type { ConexionLucia } from "@/types";

export const metadata = { title: "Complementos · Lucía" };

/** Lucia ya existia en Tienda; esta es su puerta desde Complementos, con la guia completa. */
export default async function LuciaPage() {
  const access = await requirePage("GET_FACTURACION_TIENDA");
  const businessId = (await getUser())!.businessId!;
  let actual: ConexionLucia | null = null;
  let motivo: string | null = null;
  try {
    actual = await withValidSession(() => getConexionLucia(businessId));
  } catch (e) {
    motivo = e instanceof BackendError ? e.message : "No se pudo cargar la conexion con Lucia.";
  }

  return (
    <AdminScroll>
      <AdminPageHeader
        title="Lucía"
        description="Pedidos pagados, productos e inventario conectados con Lucía."
        backHref="/ajustes/complementos"
      />
      <div className="mt-8 max-w-2xl space-y-6">
        <ol className="space-y-2 rounded-xl border border-border bg-muted/40 p-4 text-sm">
          <li>
            <strong>1.</strong> Antes de empezar: en Lucía cada producto necesita un código, y que no se repita.
          </li>
          <li>
            <strong>2.</strong> Pide a Lucía la dirección, el Business-Id y el token, y escríbelos abajo.
          </li>
          <li>
            <strong>3.</strong>{" "}
            <Link href="/admin/productos/lucia" className="underline">
              Carga los productos
            </Link>{" "}
            con el Excel de Lucía y activa desde ahí el aviso de inventario.
          </li>
        </ol>
        {motivo ? (
          <Alert variant="error">{motivo}</Alert>
        ) : (
          <ConexionLuciaForm
            businessId={businessId}
            actual={actual}
            puedeCambiar={can(access, "PUT_FACTURACION_TIENDA")}
            puedeQuitar={can(access, "DELETE_FACTURACION_TIENDA")}
          />
        )}
      </div>
    </AdminScroll>
  );
}
