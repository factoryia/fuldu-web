import { notFound } from "next/navigation";

import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { PantallaDeProfesiogramas } from "@/components/profesiogramas/pantalla-de-profesiogramas";
import { RevisionDeVersion } from "@/components/profesiogramas/revision-de-version";
import type { DocumentoDeProfesiograma, EstadoDeVersion, FuenteDeProfesiogramas } from "@/types";

export const metadata = { title: "Profesiogramas (demo)" };

const FECHA = "2026-12-20T10:30:00Z";
const ESTADOS: EstadoDeVersion[] = ["VALIDATED_ACTIVE", "REVIEW_REQUIRED", "PROCESSING", "FAILED"];
const EMPRESAS = ["Transportes Río Claro", "Aceites La Ceiba", "Vigilancia El Faro", "Minas del Sur", "Panadería El Trigal", "Constructora Las Palmas"];

const documentos: DocumentoDeProfesiograma[] = EMPRESAS.map((empresa, i) => ({
  id: `d${i}`, origen: i === 4 ? "MANUAL" : "CODESOFT", sourceId: `${i}`, empresa, codigo: null, archivo: `${i}.xlsx`,
  activoEnFuente: i !== 5, modificadoEn: null, vistoEn: FECHA, ultimaVersion: `v${i}`, estadoUltima: ESTADOS[i % 4], ultimaCreada: FECHA,
}));
const vuelta = { id: "s", iniciada: FECHA, terminada: FECHA, resultado: "OK" as const, documentos: 6, nuevos: 6, cambiados: 0, inactivados: 0, errores: 0, resumen: null };
const conectada: FuenteDeProfesiogramas = {
  configurada: true, baseUrl: "https://intranet.ejemplo.co", usuario: "medicina", macroProceso: "3", subdocumento: "14",
  habilitada: true, ultima: vuelta, ultimaBuena: vuelta, verificada: true,
};
const version = {
  id: "v1", documentoId: "d1", sha256: "abcdef1234567890", tamano: 1, nombreArchivo: "aceites.xlsx", estado: "REVIEW_REQUIRED" as const,
  error: null, avisos: ["La columna H no dice a qué tipo de evaluación aplica."], procesadaEn: FECHA, validadaPor: null, validadaEn: null, creadaEn: FECHA,
};
const examen = (texto: string, celda: string) => ({
  tipo: "INGRESO" as const, clase: "EXAMEN" as const, texto, grupo: "Complementarias", marca: "I - P", hoja: "PERFIL", celda, celdaEncabezado: "C3", extracto: "I - P",
});

/**
 * La pantalla de profesiogramas con datos inventados y sin backend. En produccion no existe.
 *
 *   /dev/profesiogramas-demo               sin conectar
 *   /dev/profesiogramas-demo?vista=lista   conectada y con documentos
 *   /dev/profesiogramas-demo?vista=revisar la revision de uno
 */
export default async function ProfesiogramasDemoPage({ searchParams }: { searchParams: Promise<{ vista?: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const { vista } = await searchParams;
  return (
    <div className="flex h-dvh">
      <PageContainer content>
        <PageHeader title="Profesiogramas" description="Qué exámenes lleva cada cargo, según su empresa." />
        {vista === "revisar" ? (
          <RevisionDeVersion
            businessId="demo"
            detalle={{
              documento: documentos[1], version, otras: [version],
              cargos: ["Operario de planta", "Auxiliar de bodega", "Secretaria"].map((nombre, i) => ({
                id: nombre, nombre, grupo: null, hoja: "PERFIL", celda: `B${i + 4}`, fila: i + 4,
                examenes: [examen("Audiometría", `C${i + 4}`), examen("Optometría", `D${i + 4}`)],
              })),
            }}
          />
        ) : (
          <PantallaDeProfesiogramas
            businessId="demo"
            documentos={vista === "lista" ? documentos : []}
            fuente={vista === "lista" ? conectada : null}
            celulares={vista === "lista" ? [{ id: "c1", telefono: "+573000000001", nombre: "Auxiliar de prueba" }] : []}
            consulta
            administra
          />
        )}
      </PageContainer>
    </div>
  );
}
