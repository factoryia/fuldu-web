import { notFound } from "next/navigation";

import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { CaminoDePasos } from "@/components/abastecimiento/camino-de-pasos";
import { DemoDeAbastecimientoCompleto } from "@/components/abastecimiento/demo-de-abastecimiento";

export const metadata = { title: "Abastecimiento (demo)" };

/** La misma demostracion de /abastecimiento/demo, sin sesion: solo en desarrollo. */
export default function AbastecimientoDemoPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <PageContainer>
      <PageHeader
        title="Abastecimiento · demostración"
        description="Cómo se calcula lo que hay que pedir, qué pide cada sede y cómo le llega a la bodega."
      />
      <CaminoDePasos actual="abastecimiento" />
      <DemoDeAbastecimientoCompleto hoy="2026-10-24" />
    </PageContainer>
  );
}
