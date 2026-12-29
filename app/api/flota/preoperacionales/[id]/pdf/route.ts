import { pdfDeFlota } from "@/lib/pdf-del-backend";

/** El PDF de un preoperacional. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  return pdfDeFlota(`preoperacionales/${encodeURIComponent((await params).id)}/pdf`);
}
