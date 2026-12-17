import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { getUser } from "@/lib/session";
import { ButtonLink } from "@/components/ui/button-link";
import { Alert } from "@/components/ui/alert";
import { CreateBusinessForm } from "@/components/negocios/create-business-form";

export const metadata = { title: "Nuevo negocio" };

export default async function NewBusinessPage() {
  const user = await getUser();
  // Solo el super admin da de alta tenants. El backend lo exige igualmente;
  // esto evita mostrar un formulario que acabaria en un 403.
  if (user?.role !== "SUPER_ADMIN") redirect("/negocios");

  return (
    <div className="overflow-y-auto px-4 py-6 sm:px-6 lg:px-8 mx-auto max-w-xl">
      <ButtonLink href="/negocios" variant="ghost" size="sm" className="-ml-3 mb-4">
        <ArrowLeft aria-hidden />
        Volver
      </ButtonLink>

      <div className="mb-6 space-y-1">
        <h1 className="text-xl font-semibold tracking-tight">Nuevo negocio</h1>
        <p className="text-sm text-muted-foreground">
          Elige quien aloja la bandeja: se la creamos en Chatwoot o conectamos la que el
          cliente ya tenga en YCloud.
        </p>
      </div>

      <Alert variant="info" className="mb-6">
        Si el proveedor no responde, el negocio queda como <strong>pendiente</strong> y podras
        reintentar la conexion desde la lista sin volver a crear nada.
      </Alert>

      <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
        <CreateBusinessForm />
      </div>
    </div>
  );
}
