import { audioPersonal } from "@/lib/asistentes-personales";
import { BackendError } from "@/lib/api";

const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  try {
    const result = await audioPersonal(query.get("asistente") ?? "", query.get("conversacion") ?? "", query.get("mensaje") ?? "");
    if (!result.ok) return new Response(null, { status: result.status, headers });
    return new Response(result.body, {
      headers: { ...headers, "Content-Type": "application/octet-stream", "Content-Disposition": "attachment" },
    });
  } catch (error) {
    return new Response(null, { status: error instanceof BackendError ? error.status : 503, headers });
  }
}
