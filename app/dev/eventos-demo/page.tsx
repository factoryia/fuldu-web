import { notFound } from "next/navigation";

import { DemoEventos } from "./demo";

export const metadata = { title: "Eventos (demo)" };

/**
 * Demo de desarrollo del formulario de eventos: el Halloween de Pachamama tal
 * como estaba guardado, con un precio en la condicion de entrada. En
 * produccion no existe.
 */
export default function EventosDemoPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <DemoEventos />;
}
