import { notFound } from "next/navigation";

import { DemoReservas } from "./demo";

export const metadata = { title: "Reservas (demo)" };

/**
 * Demo de desarrollo del tablero de Reservas con datos de prueba y sin
 * backend: mover una tarjeta muestra el error del servidor y la regresa.
 * En produccion no existe.
 */
export default function ReservasDemoPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <DemoReservas />;
}
