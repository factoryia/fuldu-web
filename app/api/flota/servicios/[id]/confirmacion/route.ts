import { pdfDeFlota } from "@/lib/pdf-del-backend";

/** La confirmacion firmada de un servicio terminado. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  return pdfDeFlota(`servicios/${encodeURIComponent((await params).id)}/confirmacion`);
}
