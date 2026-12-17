"use client";

import { createContext, useContext } from "react";

import type { InboxChannel, KnowledgeDocument, MessageTemplate, Tag } from "@/types";

/**
 * Catalogos del negocio que el hilo necesita para contestar, pero que no
 * cambian al pasar de un chat a otro.
 *
 * Viven en el layout de la bandeja: al cambiar de conversacion solo se vuelve
 * a pedir el hilo, no las plantillas, el conocimiento, las etiquetas ni los
 * canales. Antes cada apertura disparaba cuatro viajes al backend de mas.
 */
type Catalogo = {
  tags: Tag[];
  templates: MessageTemplate[];
  documents: KnowledgeDocument[];
  channels: InboxChannel[];
};

const InboxCatalogContext = createContext<Catalogo>({
  tags: [],
  templates: [],
  documents: [],
  channels: [],
});

export function InboxCatalogProvider({
  tags,
  templates,
  documents,
  channels,
  children,
}: Catalogo & { children: React.ReactNode }) {
  return (
    <InboxCatalogContext.Provider value={{ tags, templates, documents, channels }}>
      {children}
    </InboxCatalogContext.Provider>
  );
}

export function useInboxCatalog() {
  return useContext(InboxCatalogContext);
}
