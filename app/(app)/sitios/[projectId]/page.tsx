import { redirect } from "next/navigation";

/** Enlaces viejos a /sitios/:id: ahora vive bajo el layout de Tienda. */
export default async function SitioRedirect({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  redirect(`/admin/sitios/${projectId}`);
}
