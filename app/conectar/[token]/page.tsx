import { BackendError, verEnlaceDeConexion } from "@/lib/api";
import { Alert } from "@/components/ui/alert";

import { ConectarConEnlace } from "./conectar-con-enlace";

// La llave va en la direccion: que no salga como referente ni se indexe.
export const metadata = { title: "Conectar WhatsApp", referrer: "no-referrer", robots: { index: false } };

export default async function ConectarPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  let pagina: Awaited<ReturnType<typeof verEnlaceDeConexion>> | null = null;
  let error = "";
  try {
    pagina = await verEnlaceDeConexion(token);
  } catch (e) {
    error =
      e instanceof BackendError && e.code === "enlace_invalido"
        ? e.message
        : "No pudimos abrir el enlace. Intenta de nuevo en un momento.";
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-5 p-6">
      <header className="text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/marca/duu.png" alt="" className="mx-auto h-16 w-auto" />
        <h1 className="mt-3 text-2xl font-semibold tracking-tight">Conecta tu WhatsApp</h1>
        {pagina && (
          <p className="mt-1 text-sm text-muted-foreground">
            Para que <strong>{pagina.negocio}</strong> reciba y responda desde fuldu.
          </p>
        )}
      </header>
      {pagina ? <ConectarConEnlace token={token} setup={pagina} /> : <Alert variant="error">{error}</Alert>}
    </main>
  );
}
