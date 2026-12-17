import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { CANAL_A, etiqueta, hilo } from "@/lib/pruebas/bandeja";
import type { Conversation } from "@/types";

import {
  InboxFilters,
  matchesFilter,
  resolverFiltro,
  slugDeEtiqueta,
  TODAS,
  valorDeFiltro,
} from "./inbox-filters";

/**
 * La barra de filtros de la bandeja.
 *
 * "Todos" es el unico fijo; lo demas son las etiquetas que el negocio marco en
 * Seguimiento. Lo que se comprueba aqui es lo que ve y lo que pulsa quien
 * atiende: que salgan las que son, que la URL lleve un id estable, y que
 * ninguna URL rara -inventada, heredada de los filtros que se quitaron, o con
 * el id de otra empresa- deje la pantalla en un estado que no existe.
 *
 * Y que la etiqueta filtre DENTRO de lo que se mira: la barra es un eje
 * -que etiqueta- y el estado -bandeja o archivados- es otro. Elegir una
 * etiqueta desde Archivados daba conversaciones de la bandeja porque los dos
 * ejes compartian `?filtro=`.
 */

afterEach(cleanup);

const LEAD = etiqueta("t-lead", "Lead caliente");
const POTENCIAL = etiqueta("t-pot", "Cliente potencial");
const FILTROS = [POTENCIAL, LEAD];

/** El texto de cada boton de la barra, en orden. */
function botones() {
  return screen.getAllByRole("link").map((a) => a.textContent?.trim());
}

function seleccionado() {
  return screen.getAllByRole("link").find((a) => a.getAttribute("aria-current") === "true");
}

describe("la barra de filtros", () => {
  it("sin etiquetas configuradas solo ensena Todos", () => {
    render(<InboxFilters active={TODAS} etiquetas={[]} />);

    expect(botones()).toEqual(["Todos"]);
    expect(seleccionado()?.textContent).toContain("Todos");
  });

  it("ensena una por cada etiqueta configurada, detras de Todos", () => {
    render(<InboxFilters active={TODAS} etiquetas={FILTROS} total={7} />);

    expect(botones()).toEqual(["Todos7", "Cliente potencial", "Lead caliente"]);
  });

  it("el enlace de una etiqueta lleva su id en ?filtro=, y Todos no lleva nada", () => {
    render(<InboxFilters active={TODAS} etiquetas={FILTROS} />);

    const [todos, potencial] = screen.getAllByRole("link");
    expect(todos.getAttribute("href")).toBe("/inbox");
    expect(potencial.getAttribute("href")).toBe(`/inbox?filtro=${POTENCIAL.id}`);
  });

  it("al cambiar de filtro no se pierde la busqueda, el canal ni el numero", () => {
    render(
      <InboxFilters
        active={TODAS}
        etiquetas={[LEAD]}
        query="ana"
        canal="gmail"
        numero={CANAL_A.id}
      />,
    );

    const lead = screen.getAllByRole("link")[1];
    const url = new URL(lead.getAttribute("href")!, "http://local");
    expect(url.searchParams.get("filtro")).toBe(LEAD.id);
    expect(url.searchParams.get("q")).toBe("ana");
    expect(url.searchParams.get("canal")).toBe("gmail");
    expect(url.searchParams.get("numero")).toBe(CANAL_A.id);
  });

  it("solo Todos lleva insignia: las etiquetas no traen conteo", () => {
    render(<InboxFilters active={TODAS} etiquetas={FILTROS} total={12} />);

    // El 12 va pegado al texto porque es un <span> hermano dentro del enlace.
    expect(botones()).toEqual(["Todos12", "Cliente potencial", "Lead caliente"]);
  });

  it("la etiqueta elegida es la que sale marcada", () => {
    render(
      <InboxFilters
        active={{ tipo: "etiqueta", id: LEAD.id, nombre: LEAD.name }}
        etiquetas={FILTROS}
      />,
    );

    expect(seleccionado()?.textContent).toContain("Lead caliente");
  });

  it("en Archivados, Todos es lo archivado: sale marcado igual que en la bandeja", () => {
    render(<InboxFilters active={TODAS} estado="archivadas" etiquetas={FILTROS} />);

    expect(seleccionado()?.textContent).toContain("Todos");
  });

  it("desde Archivados, elegir una etiqueta NO devuelve a la bandeja", () => {
    render(<InboxFilters active={TODAS} estado="archivadas" etiquetas={[LEAD]} />);

    const [todos, lead] = screen.getAllByRole("link");
    // Esto es el fallo que se corrige: el enlace iba a `/inbox?filtro=<id>`,
    // sin estado, asi que la lista volvia a los hilos abiertos.
    const url = new URL(lead.getAttribute("href")!, "http://local");
    expect(url.searchParams.get("estado")).toBe("archivadas");
    expect(url.searchParams.get("filtro")).toBe(LEAD.id);
    // Y "Todos" dentro de Archivados sigue siendo todo lo archivado.
    expect(todos.getAttribute("href")).toBe("/inbox?estado=archivadas");
  });

  it("desde Archivados se conservan tambien el canal, el numero y la busqueda", () => {
    render(
      <InboxFilters
        active={TODAS}
        estado="archivadas"
        etiquetas={[LEAD]}
        query="ana"
        canal="gmail"
        numero={CANAL_A.id}
      />,
    );

    const url = new URL(screen.getAllByRole("link")[1].getAttribute("href")!, "http://local");
    expect(url.searchParams.get("estado")).toBe("archivadas");
    expect(url.searchParams.get("filtro")).toBe(LEAD.id);
    expect(url.searchParams.get("canal")).toBe("gmail");
    expect(url.searchParams.get("numero")).toBe(CANAL_A.id);
    expect(url.searchParams.get("q")).toBe("ana");
  });

  it("en la bandeja no se escribe estado: /inbox a secas sigue siendo la bandeja", () => {
    render(<InboxFilters active={TODAS} etiquetas={[LEAD]} />);

    const [todos, lead] = screen.getAllByRole("link");
    expect(todos.getAttribute("href")).toBe("/inbox");
    expect(lead.getAttribute("href")).toBe(`/inbox?filtro=${LEAD.id}`);
  });
});

describe("resolverFiltro", () => {
  it("sin parametro, o con todas, es la bandeja entera", () => {
    expect(resolverFiltro(null, FILTROS)).toEqual(TODAS);
    expect(resolverFiltro("todas", FILTROS)).toEqual(TODAS);
  });

  it("archivadas ya no es un filtro: es un estado, y aqui cae a Todos", () => {
    // La URL vieja `?filtro=archivadas` se sigue entendiendo, pero la lee
    // estadoDe. En este eje -el de la etiqueta- no significa nada.
    expect(resolverFiltro("archivadas", FILTROS)).toEqual(TODAS);
  });

  it("el id de una etiqueta configurada la encuentra", () => {
    expect(resolverFiltro(LEAD.id, FILTROS)).toEqual({
      tipo: "etiqueta",
      id: LEAD.id,
      nombre: "Lead caliente",
    });
  });

  it("tambien encuentra el nombre escrito como slug, para una URL a mano", () => {
    expect(resolverFiltro("lead-caliente", FILTROS)).toEqual({
      tipo: "etiqueta",
      id: LEAD.id,
      nombre: "Lead caliente",
    });
  });

  it("los tres filtros que se quitaron caen a Todos", () => {
    for (const viejo of ["sin-leer", "espera", "asignadas"]) {
      expect(resolverFiltro(viejo, FILTROS)).toEqual(TODAS);
    }
  });

  it("un valor inventado cae a Todos y no deja la pantalla vacia", () => {
    expect(resolverFiltro("lo-que-sea", FILTROS)).toEqual(TODAS);
  });

  it("una etiqueta borrada, o sacada de la barra, cae a Todos", () => {
    // La URL de ayer con una etiqueta que ya no se ofrece: la lista de filtros
    // es la unica verdad, y esa etiqueta no esta en ella.
    expect(resolverFiltro(LEAD.id, [POTENCIAL])).toEqual(TODAS);
  });

  it("el id de la etiqueta de otro negocio no significa nada aqui", () => {
    // El servidor solo manda los filtros del negocio de la sesion, asi que un
    // id ajeno no encuentra nada y ni se le pide la bandeja al servidor.
    const deOtraEmpresa = "c0ffee00-0000-4000-8000-000000000999";
    expect(resolverFiltro(deOtraEmpresa, FILTROS)).toEqual(TODAS);
  });

  it("sin etiquetas configuradas no hay filtro posible mas que Todos", () => {
    expect(resolverFiltro(LEAD.id, [])).toEqual(TODAS);
    expect(resolverFiltro("lead-caliente", [])).toEqual(TODAS);
  });
});

describe("valorDeFiltro y slugDeEtiqueta", () => {
  it("el valor de la URL es el id de la etiqueta, no su nombre", () => {
    expect(valorDeFiltro({ tipo: "etiqueta", id: LEAD.id, nombre: LEAD.name })).toBe(LEAD.id);
    expect(valorDeFiltro(TODAS)).toBe("todas");
  });

  it("el slug no lleva tildes, mayusculas ni signos", () => {
    expect(slugDeEtiqueta("Lead caliente")).toBe("lead-caliente");
    expect(slugDeEtiqueta("Cotización / Envío")).toBe("cotizacion-envio");
  });
});

describe("matchesFilter", () => {
  const conLead: Conversation = hilo(CANAL_A, "+573001", { tags: [LEAD] });
  const sinNada: Conversation = hilo(CANAL_A, "+573002");
  const resueltaConLead: Conversation = hilo(CANAL_A, "+573003", {
    tags: [LEAD],
    status: "RESOLVED",
  });
  const resueltaSinNada: Conversation = hilo(CANAL_A, "+573005", { status: "RESOLVED" });
  const LEAD_FILTRO = { tipo: "etiqueta", id: LEAD.id, nombre: LEAD.name } as const;

  it("Todos en la bandeja son las que siguen abiertas", () => {
    expect(matchesFilter(conLead, TODAS)).toBe(true);
    expect(matchesFilter(sinNada, TODAS)).toBe(true);
    expect(matchesFilter(resueltaConLead, TODAS)).toBe(false);
  });

  it("una etiqueta en la bandeja son las ABIERTAS que la llevan", () => {
    expect(matchesFilter(conLead, LEAD_FILTRO, "abiertas")).toBe(true);
    expect(matchesFilter(sinNada, LEAD_FILTRO, "abiertas")).toBe(false);
    // Las resueltas tienen su propio apartado: mezclarlas aqui enterraria lo
    // que hay que atender.
    expect(matchesFilter(resueltaConLead, LEAD_FILTRO, "abiertas")).toBe(false);
  });

  it("Todos en Archivados son exactamente las resueltas", () => {
    expect(matchesFilter(resueltaConLead, TODAS, "archivadas")).toBe(true);
    expect(matchesFilter(resueltaSinNada, TODAS, "archivadas")).toBe(true);
    expect(matchesFilter(conLead, TODAS, "archivadas")).toBe(false);
  });

  it("una etiqueta en Archivados son las ARCHIVADAS que la llevan", () => {
    // El caso que no existia: el filtro se cruzaba con el estado en el mismo
    // parametro, asi que "archivadas + etiqueta" acababa siendo la bandeja.
    expect(matchesFilter(resueltaConLead, LEAD_FILTRO, "archivadas")).toBe(true);
    // Archivada pero sin la etiqueta: fuera.
    expect(matchesFilter(resueltaSinNada, LEAD_FILTRO, "archivadas")).toBe(false);
    // Con la etiqueta pero abierta: esa esta en la bandeja, no aqui.
    expect(matchesFilter(conLead, LEAD_FILTRO, "archivadas")).toBe(false);
  });

  it("cambiar de estado con la misma etiqueta cambia el conjunto, no el filtro", () => {
    const etiquetada = [conLead, resueltaConLead, sinNada, resueltaSinNada];

    expect(etiquetada.filter((c) => matchesFilter(c, LEAD_FILTRO, "abiertas"))).toEqual([conLead]);
    expect(etiquetada.filter((c) => matchesFilter(c, LEAD_FILTRO, "archivadas"))).toEqual([
      resueltaConLead,
    ]);
  });

  it("una etiqueta sin conversaciones en el estado actual da cero, no las del otro", () => {
    const otra = { tipo: "etiqueta", id: POTENCIAL.id, nombre: POTENCIAL.name } as const;
    const todo = [conLead, resueltaConLead, sinNada, resueltaSinNada];

    expect(todo.filter((c) => matchesFilter(c, otra, "archivadas"))).toEqual([]);
    expect(todo.filter((c) => matchesFilter(c, otra, "abiertas"))).toEqual([]);
  });

  it("una desactivada no sale en ningun filtro, ni siquiera en Archivados", () => {
    // Un hilo abandonado que el servidor escondio. No deberia llegar hasta
    // aqui -las consultas de la bandeja ya lo excluyen-, pero si llega por una
    // lista cargada antes del barrido, no puede colarse en ninguna vista: ni
    // en la bandeja, ni en su etiqueta, ni en Archivados.
    const escondida: Conversation = hilo(CANAL_A, "+573004", {
      tags: [LEAD],
      status: "DEACTIVATED",
    });

    expect(matchesFilter(escondida, TODAS)).toBe(false);
    expect(matchesFilter(escondida, TODAS, "archivadas")).toBe(false);
    expect(matchesFilter(escondida, LEAD_FILTRO, "abiertas")).toBe(false);
    expect(matchesFilter(escondida, LEAD_FILTRO, "archivadas")).toBe(false);
  });
});
