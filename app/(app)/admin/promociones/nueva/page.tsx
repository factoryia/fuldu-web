import { unstable_rethrow } from "next/navigation";

import { BackendError, getPromotionOptions } from "@/lib/api";
import { requirePage } from "@/lib/access";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import type { PromotionOptions } from "@/lib/admin/promociones";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminScroll } from "@/components/admin/admin-scroll";
import { Alert } from "@/components/ui/alert";
import { PromocionFormulario } from "@/components/admin/promociones/promocion-formulario";

export const metadata = { title: "Crear promocion" };

export default async function NuevaPromocionPage() {
  await requirePage("POST_PROMOCIONES");
  const user = await getUser();
  const businessId = user!.businessId!;

  let opciones: PromotionOptions | null = null;
  let error = "No se pudo preparar el formulario.";
  try {
    opciones = await withValidSession(() => getPromotionOptions(businessId));
  } catch (e) {
    unstable_rethrow(e);
    if (e instanceof BackendError) error = e.message;
  }

  if (!opciones) {
    return (
      <AdminScroll>
        <AdminPageHeader title="Crear promocion" backHref="/admin/promociones" backLabel="Promociones" />
        <Alert variant="error" className="mt-6">
          {error}
        </Alert>
      </AdminScroll>
    );
  }
  return <PromocionFormulario businessId={businessId} opciones={opciones} detalle={null} puedeEditar />;
}
