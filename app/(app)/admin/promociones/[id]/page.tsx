import { notFound, unstable_rethrow } from "next/navigation";

import { BackendError, getPromotion, getPromotionOptions } from "@/lib/api";
import { requirePage } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import type { PromotionDetail, PromotionOptions } from "@/lib/admin/promociones";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminScroll } from "@/components/admin/admin-scroll";
import { Alert } from "@/components/ui/alert";
import { PromocionFormulario } from "@/components/admin/promociones/promocion-formulario";

export const metadata = { title: "Promocion" };

/** Una promocion: sus datos, a quienes va y sus productos. Cambiarla pide PUT_PROMOCIONES. */
export default async function PromocionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const acceso = await requirePage("GET_PROMOCIONES");
  const user = await getUser();
  const businessId = user!.businessId!;

  let datos: [PromotionDetail, PromotionOptions] | null = null;
  let error = "No se pudo cargar la promocion.";
  let noExiste = false;
  try {
    datos = await Promise.all([
      withValidSession(() => getPromotion(businessId, id)),
      withValidSession(() => getPromotionOptions(businessId)),
    ]);
  } catch (e) {
    unstable_rethrow(e);
    if (e instanceof BackendError) {
      error = e.message;
      noExiste = e.status === 404;
    }
  }

  if (noExiste) notFound();
  if (!datos) {
    return (
      <AdminScroll>
        <AdminPageHeader title="Promocion" backHref="/admin/promociones" backLabel="Promociones" />
        <Alert variant="error" className="mt-6">
          {error}
        </Alert>
      </AdminScroll>
    );
  }
  const [detalle, opciones] = datos;
  return (
    <PromocionFormulario
      key={`${detalle.promotion.id}-${detalle.promotion.updatedAt}`}
      businessId={businessId}
      opciones={opciones}
      detalle={detalle}
      puedeEditar={can(acceso, "PUT_PROMOCIONES")}
    />
  );
}
