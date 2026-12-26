import { BackendError, verEnlaceDePreoperacional } from "@/lib/api";
import { hoyEnColombia } from "@/lib/flota";
import { Alert } from "@/components/ui/alert";

import { InspeccionPorEnlace } from "./inspeccion-por-enlace";

// La llave va en la direccion: que no salga como referente ni se indexe.
export const metadata = { title: "Inspección preoperacional", referrer: "no-referrer", robots: { index: false } };

export default async function InspeccionPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  let pagina: Awaited<ReturnType<typeof verEnlaceDePreoperacional>> | null = null;
  let error = "";
  try {
    pagina = await verEnlaceDePreoperacional(token);
  } catch (e) {
    error =
      e instanceof BackendError && e.code === "enlace_invalido"
        ? e.message
        : "No pudimos abrir el enlace. Intenta de nuevo en un momento.";
  }

  return (
    <main className="mx-auto min-h-dvh w-full max-w-2xl px-4 py-8">
      <header className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">Inspección preoperacional</h1>
        {pagina && (
          <p className="mt-1 text-sm text-muted-foreground">
            <strong className="text-foreground">{pagina.placa}</strong> · {pagina.vehiculo} · {pagina.negocio}
          </p>
        )}
      </header>
      {pagina ? (
        <InspeccionPorEnlace token={token} pagina={pagina} hoy={hoyEnColombia()} />
      ) : (
        <Alert variant="error">{error}</Alert>
      )}
    </main>
  );
}
