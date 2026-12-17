import { NotebookPen, SearchX } from "lucide-react";

import { listNotes, listTags, listTeam } from "@/lib/api";
import { getUser } from "@/lib/session";
import { requirePage } from "@/lib/access";
import { withValidSession } from "@/lib/session-guard";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { ButtonLink } from "@/components/ui/button-link";
import { UrlPagination } from "@/components/ui/url-pagination";
import { NotesFeed } from "@/components/notas/notes-feed";
import { NotesFilters } from "@/components/notas/notes-filters";

export const metadata = { title: "Notas e historial" };

type Filtros = {
  /** Repetible: ?tagId=a&tagId=b. Next lo entrega como array cuando hay varios. */
  tagId?: string | string[];
  from?: string;
  to?: string;
  page?: string;
};

export default async function NotasPage({
  searchParams,
}: {
  searchParams: Promise<Filtros>;
}) {
  const user = await getUser();
  await requirePage("GET_CHATS");

  if (!user?.businessId) {
    return (
      <PageContainer>
        <EmptyState
          icon={NotebookPen}
          title="Sin negocio asignado"
          description="Las notas pertenecen a un negocio, y tu usuario no pertenece a ninguno."
        />
      </PageContainer>
    );
  }

  const filtros = await searchParams;
  const tagId = filtros.tagId
    ? Array.isArray(filtros.tagId)
      ? filtros.tagId
      : [filtros.tagId]
    : [];

  // Del <input type="date"> viene "2026-09-01", sin hora. Se manda como el
  // instante de ese dia y "hasta" incluye el dia entero: quien filtra "hasta el
  // 17" espera ver lo del 17, no lo anterior a su medianoche. Es el mismo
  // criterio que usa el registro, para que las dos pantallas cuenten igual.
  const from = filtros.from ? `${filtros.from}T00:00:00Z` : undefined;
  const to = filtros.to ? `${filtros.to}T23:59:59Z` : undefined;
  const page = Number(filtros.page ?? 0) || 0;

  const hayFiltros = tagId.length > 0 || Boolean(filtros.from || filtros.to);

  const [pagina, tags, team] = await Promise.all([
    withValidSession(() => listNotes({ tagId, from, to, page })),
    withValidSession(() => listTags()).catch(() => []),
    withValidSession(() => listTeam(user.businessId!)).catch(() => []),
  ]);

  const teamNames = Object.fromEntries(team.map((m) => [m.id, m.name]));

  // Sin una sola nota y sin filtros, la pantalla no tiene nada que explicar
  // todavia: se ensena como entrar, y no un filtro vacio sobre la nada.
  if (pagina.total === 0 && !hayFiltros) {
    return (
      <PageContainer content>
        <Cabecera />
        <EmptyState
          icon={NotebookPen}
          title="Sin notas todavia"
          description="Dentro de un chat, cambia a modo nota para dejarle un apunte a tu equipo sin enviarselo al cliente."
          action={<ButtonLink href="/inbox">Ir a la bandeja</ButtonLink>}
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer content>
      <Cabecera />

      <div className="space-y-4">
        <NotesFilters tags={tags} />

        {pagina.items.length === 0 ? (
          <div className="rounded-xl border border-border bg-card">
            <EmptyState
              icon={SearchX}
              title="No encontramos notas con estos filtros"
              description="Prueba con un rango de fechas mas amplio, u otra etiqueta."
            />
          </div>
        ) : (
          <>
            <NotesFeed notes={pagina.items} teamNames={teamNames} />
            <UrlPagination
              page={pagina.page}
              size={pagina.size}
              total={pagina.total}
              basePath="/notas"
            />
          </>
        )}
      </div>
    </PageContainer>
  );
}

function Cabecera() {
  return (
    <PageHeader
      title="Notas e historial"
      description="Lo que tu equipo se deja escrito dentro de las conversaciones. El cliente nunca lo ve."
    />
  );
}
