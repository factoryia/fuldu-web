import { BookOpen, Brain, MessageSquareQuote } from "lucide-react";
import Link from "next/link";

import { listAgents, listKnowledge } from "@/lib/api";
import { getAccess, requirePage } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { PageHeader } from "@/components/layout/page-header";
import { PageContainer } from "@/components/layout/page-container";
import { EmptyState } from "@/components/ui/empty-state";
import { AddKnowledge } from "@/components/conocimiento/add-knowledge";
import { DocumentList } from "@/components/conocimiento/document-list";
import { KnowledgeSearch } from "@/components/conocimiento/knowledge-search";

export const metadata = { title: "Conocimiento" };

export default async function ConocimientoPage() {
  const user = await getUser();

  if (!user?.businessId) {
    return (
      <PageContainer>
        <EmptyState
          icon={BookOpen}
          title="Sin negocio asignado"
          description="La base de conocimiento pertenece a un negocio, y tu usuario no pertenece a ninguno."
        />
      </PageContainer>
    );
  }

  await requirePage("GET_CONOCIMIENTO");
  const businessId = user.businessId;
  const acceso = await getAccess();
  const puedeEditar = can(acceso, "PUT_CONOCIMIENTO");
  const puedeAgregar = can(acceso, "POST_CONOCIMIENTO");
  const documentos = await withValidSession(() => listKnowledge(businessId));
  const listos = documentos.filter((d) => d.usable).length;
  // Para elegir que agente usa cada documento. Solo quien puede cambiarlo, y
  // si no se pueden leer la pagina sale igual: es un ajuste, no el contenido.
  const agentes = puedeEditar
    ? await withValidSession(() => listAgents(businessId)).catch(() => [])
    : [];

  return (
    <PageContainer>
      <PageHeader
        title="Conocimiento"
        description="Lo que tus agentes saben de tu negocio. Cuanto mejor este esto, mejor responden."
      />

      {/* Lo que se ensena pasa por una cola antes de llegar aqui. El enlace
          vive en esta pantalla y no en el rail: son la misma cosa en dos
          momentos -lo que el agente ya sabe y lo que esta por aprender- y
          separarlas en el menu haria buscarlas en sitios distintos. */}
      <div className="mt-1 flex flex-wrap items-center gap-x-5 gap-y-1">
        <Link
          href="/conocimiento/aprendizajes"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground underline underline-offset-2 hover:text-foreground"
        >
          <Brain className="size-4" aria-hidden />
          Lo que aprende el agente
        </Link>
        {/* La voz solo tenia entrada en el menu movil: en un portatil se
            aprendia de un chat y no habia donde verlo. Aqui, al lado de lo
            que sabe, porque son las dos mitades de lo mismo. */}
        <Link
          href="/conocimiento/como-hablamos"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground underline underline-offset-2 hover:text-foreground"
        >
          <MessageSquareQuote className="size-4" aria-hidden />
          Como hablas
        </Link>
      </div>

      {documentos.length > 0 && (
        <p className="mt-1 text-xs text-muted-foreground">
          {listos} de {documentos.length}{" "}
          {documentos.length === 1 ? "fuente lista" : "fuentes listas"} para consultar
        </p>
      )}

      {puedeAgregar && (
        <div className="mt-6">
          <AddKnowledge businessId={businessId} />
        </div>
      )}

      {documentos.length === 0 ? (
        <div className="mt-10 mx-auto max-w-md">
          <EmptyState
            icon={BookOpen}
            title="Tu base de conocimiento esta vacia"
            description={
              puedeAgregar
                ? "Sube tu catalogo, tus politicas o escribe una nota con los horarios y precios. Es lo que tus agentes consultaran para responder."
                : "El dueno del negocio todavia no ha cargado informacion."
            }
          />
        </div>
      ) : (
        <>
          <div className="mt-8">
            <DocumentList
              businessId={businessId}
              documents={documentos}
              canManage={puedeEditar}
              canDelete={can(acceso, "DELETE_CONOCIMIENTO")}
              agents={agentes}
            />
          </div>

          {listos > 0 && (
            <div className="mt-8">
              <KnowledgeSearch businessId={businessId} />
            </div>
          )}
        </>
      )}
    </PageContainer>
  );
}
