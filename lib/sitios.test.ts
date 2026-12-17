import { describe, expect, it } from "vitest";

import {
  CREDITOS_AGOTADOS,
  VERSION_EN_CURSO,
  archivoInicial,
  baseDelPedido,
  construirArbol,
  historialDeVersiones,
  origenesFueraDeOrden,
  versionesSinOrigen,
  estaGenerando,
  lenguajeDe,
  mensajeDeError,
  modeloInicial,
  ordenarProyectos,
  textoDeCreditos,
  ultimoFragmento,
  validarPrompt,
  avisoDeLargo,
  type NodoArchivo,
} from "@/lib/sitios";
import type { SiteMessage, SiteModel, SiteProject } from "@/types";

/** El arbol como texto: "carpeta/" con sus hijos sangrados. Facil de leer en un fallo. */
function dibujar(nodos: NodoArchivo[], sangria = ""): string[] {
  return nodos.flatMap((n) =>
    n.hijos ? [`${sangria}${n.nombre}/`, ...dibujar(n.hijos, `${sangria}  `)] : [`${sangria}${n.nombre}`],
  );
}

describe("el arbol de archivos", () => {
  it("anida por carpetas, carpetas primero y cada grupo por nombre", () => {
    const arbol = construirArbol({
      "app/page.tsx": "a",
      "README.md": "b",
      "app/layout.tsx": "c",
      "components/ui/button.tsx": "d",
      "app/api/route.ts": "e",
      "components/hero.tsx": "f",
    });

    expect(dibujar(arbol)).toEqual([
      "app/",
      "  api/",
      "    route.ts",
      "  layout.tsx",
      "  page.tsx",
      "components/",
      "  ui/",
      "    button.tsx",
      "  hero.tsx",
      "README.md",
    ]);
  });

  it("guarda la ruta original en cada archivo, aunque traiga barra o ./", () => {
    const arbol = construirArbol({ "/app/page.tsx": "x", "./lib/utils.ts": "y" });

    const rutas = (ns: NodoArchivo[]): string[] => ns.flatMap((n) => (n.hijos ? rutas(n.hijos) : [n.ruta]));
    expect(rutas(arbol)).toEqual(["/app/page.tsx", "./lib/utils.ts"]);
    expect(arbol.map((n) => n.ruta)).toEqual(["app", "lib"]);
  });

  it("un mapa vacio es un arbol vacio", () => {
    expect(construirArbol({})).toEqual([]);
  });

  it("abre primero la pagina principal", () => {
    expect(archivoInicial({ "components/a.tsx": "", "app/page.tsx": "" })).toBe("app/page.tsx");
    expect(archivoInicial({ "b.css": "", "a.json": "" })).toBe("a.json");
    expect(archivoInicial({})).toBeNull();
  });
});

describe("el lenguaje de un archivo", () => {
  it("sale de la extension", () => {
    expect(lenguajeDe("app/page.tsx")).toBe("tsx");
    expect(lenguajeDe("lib/utils.ts")).toBe("typescript");
    expect(lenguajeDe("next.config.mjs")).toBe("javascript");
    expect(lenguajeDe("components/Hero.JSX")).toBe("jsx");
    expect(lenguajeDe("app/globals.css")).toBe("css");
    expect(lenguajeDe("package.json")).toBe("json");
    expect(lenguajeDe("public/logo.svg")).toBe("markup");
  });

  it("sin extension conocida es texto plano", () => {
    expect(lenguajeDe("README.md")).toBe("plain");
    expect(lenguajeDe("Dockerfile")).toBe("plain");
    expect(lenguajeDe(".env")).toBe("plain");
  });
});

describe("los mensajes de error", () => {
  it("sin creditos se dice con calma", () => {
    expect(mensajeDeError(402, "sites_credits_exhausted", "Payment required")).toBe(CREDITOS_AGOTADOS);
    expect(CREDITOS_AGOTADOS).toBe("Se acabaron los créditos de este mes");
  });

  it("una version a medias pide esperar", () => {
    expect(mensajeDeError(409, "conflict", "job running")).toBe(VERSION_EN_CURSO);
    expect(VERSION_EN_CURSO).toBe("Espera a que termine la versión que se está generando");
  });

  it("lo demas se muestra como lo escribe el backend", () => {
    expect(mensajeDeError(400, "bad_request", "Modelo desconocido")).toBe("Modelo desconocido");
    expect(mensajeDeError(500, "x", "")).toBe("No se pudo completar. Intenta de nuevo.");
  });
});

describe("el pedido", () => {
  it("no puede ir vacio ni pasar de 4.000 caracteres", () => {
    expect(validarPrompt("   ")).toBe("Escribe qué página quieres.");
    expect(validarPrompt("a".repeat(4001))).toMatch(/^Máximo 4.000 caracteres/);
    expect(validarPrompt(` ${"a".repeat(4000)} `)).toBeNull();
  });

  it("SIT-15 si es el codigo de una pagina sugiere pegar el enlace", () => {
    const html = `<html><head><style>.a{}</style></head><body>${"x".repeat(5000)}</body></html>`;
    expect(avisoDeLargo(html)).toMatch(/^Eso es el código de una página \(5\.\d{3} de 4\.000 caracteres\)/);
    expect(avisoDeLargo(html)).toContain("https://");
    expect(avisoDeLargo("a".repeat(4001))).toContain("Resume el pedido");
    expect(avisoDeLargo("que se vea como https://urbrandsclothing.com")).toBeNull();
  });
});

describe("el modelo inicial", () => {
  const MODELOS: SiteModel[] = [
    { key: "claude", label: "Claude", description: "", available: false },
    { key: "gpt", label: "GPT", description: "", available: true },
    { key: "kimi", label: "Kimi", description: "", available: true },
  ];

  it("es el primero disponible", () => {
    expect(modeloInicial(MODELOS)).toBe("gpt");
  });

  it("respeta el preferido si se puede usar, y si no lo ignora", () => {
    expect(modeloInicial(MODELOS, "kimi")).toBe("kimi");
    expect(modeloInicial(MODELOS, "claude")).toBe("gpt");
  });

  it("sin ninguno disponible no hay modelo", () => {
    expect(modeloInicial(MODELOS.map((m) => ({ ...m, available: false })))).toBeNull();
  });
});

describe("los proyectos", () => {
  const p = (id: string, updatedAt: string): SiteProject => ({ id, name: id, createdAt: updatedAt, updatedAt });

  it("se ordenan del mas reciente al mas viejo, sin tocar la lista", () => {
    const lista = [p("viejo", "2026-10-01T10:00:00Z"), p("nuevo", "2026-10-10T10:00:00Z"), p("medio", "2026-10-05T10:00:00Z")];
    expect(ordenarProyectos(lista).map((x) => x.id)).toEqual(["nuevo", "medio", "viejo"]);
    expect(lista[0].id).toBe("viejo");
  });
});

describe("el estado del chat", () => {
  const msg = (id: string, role: SiteMessage["role"], fragment: SiteMessage["fragment"] = null): SiteMessage => ({
    id,
    role,
    type: "RESULT",
    content: id,
    model: null,
    createdAt: "2026-10-10T10:00:00Z",
    fragment,
  });

  it("genera si el backend lo dice o si el ultimo mensaje es del usuario", () => {
    expect(estaGenerando({ working: true }, [msg("1", "ASSISTANT")])).toBe(true);
    expect(estaGenerando({ working: false }, [msg("1", "USER")])).toBe(true);
    expect(estaGenerando({ working: false }, [msg("1", "USER"), msg("2", "ASSISTANT")])).toBe(false);
    expect(estaGenerando(null, [])).toBe(false);
  });

  it("la version abierta es la de la ultima respuesta que dejo una", () => {
    const f1 = { id: "f1", title: "Uno", sandboxUrl: null };
    const f2 = { id: "f2", title: "Dos", sandboxUrl: null };
    expect(ultimoFragmento([msg("1", "ASSISTANT", f1), msg("2", "ASSISTANT", f2), msg("3", "USER")])).toEqual(f2);
    expect(ultimoFragmento([msg("1", "USER")])).toBeNull();
  });

  it("SIT-22 la base del pedido es la version abierta y dice si es la ultima", () => {
    const f1 = { id: "f1", title: "Uno", sandboxUrl: null };
    const f2 = { id: "f2", title: "Dos", sandboxUrl: null, parentId: "f1" };
    const chat = [msg("1", "ASSISTANT", f1), msg("2", "USER"), msg("3", "ASSISTANT", f2)];
    expect(baseDelPedido(f2, chat)).toEqual({ id: "f2", title: "Dos", esLaUltima: true, puedeEstarIncompleta: false });
    expect(baseDelPedido(f1, chat)).toEqual({ id: "f1", title: "Uno", esLaUltima: false, puedeEstarIncompleta: false });
    expect(baseDelPedido(null, chat)).toBeNull();
  });

  it("SIT-22 marca de donde salio una version solo si no es la anterior del chat", () => {
    const f1 = { id: "f1", title: "Uno", sandboxUrl: null };
    const f2 = { id: "f2", title: "Dos", sandboxUrl: null, parentId: "f1" };
    const f3 = { id: "f3", title: "Tres", sandboxUrl: null, parentId: "f1" };
    const f4 = { id: "f4", title: "Cuatro", sandboxUrl: null, parentId: "no-esta-en-el-chat" };
    const origenes = origenesFueraDeOrden([
      msg("1", "ASSISTANT", f1),
      msg("2", "ASSISTANT", f2),
      msg("3", "USER"),
      msg("4", "ASSISTANT", f3),
      msg("5", "ASSISTANT", f4),
    ]);
    expect([...origenes.entries()]).toEqual([["f3", "Uno"]]);
  });
  it("SIT-22 puede estar incompleta: la que no es la primera y no dice de cual salio (de antes de V258)", () => {
    const f1 = { id: "f1", title: "Uno", sandboxUrl: null };
    const vieja = { id: "f2", title: "Dos", sandboxUrl: null };
    const nueva = { id: "f3", title: "Tres", sandboxUrl: null, parentId: "f2" };
    const chat = [msg("1", "ASSISTANT", f1), msg("2", "ASSISTANT", vieja), msg("3", "ASSISTANT", nueva)];
    expect([...versionesSinOrigen(chat)]).toEqual(["f2"]);
    expect(baseDelPedido(vieja, chat)?.puedeEstarIncompleta).toBe(true);
    expect(baseDelPedido(f1, chat)?.puedeEstarIncompleta).toBe(false);
  });

  it("el historial lista las versiones de la mas reciente a la mas antigua con su pedido", () => {
    const f1 = { id: "f1", title: "Uno", sandboxUrl: null };
    const f2 = { id: "f2", title: "Dos", sandboxUrl: null, parentId: "f1" };
    const f3 = { id: "f3", title: "Tres", sandboxUrl: null, parentId: "f1" };
    const pedido = (id: string, content: string, model: string): SiteMessage => ({
      ...msg(id, "USER"),
      content,
      model,
    });
    const chat = [
      pedido("1", "Una tienda de cafe", "claude"),
      { ...msg("2", "ASSISTANT", f1), createdAt: "2026-11-01T10:00:00Z" },
      pedido("3", "  Cambia el color  ", "gpt"),
      { ...msg("4", "ASSISTANT"), type: "ERROR" as const },
      { ...msg("5", "ASSISTANT", f2), createdAt: "2026-11-02T10:00:00Z" },
      pedido("6", "Vuelve al menu de la primera", "claude"),
      { ...msg("7", "ASSISTANT", f3), createdAt: "2026-11-03T10:00:00Z" },
    ];

    const historial = historialDeVersiones(chat);

    expect(historial.map((e) => [e.fragment.id, e.numero, e.esLaUltima])).toEqual([
      ["f3", 3, true],
      ["f2", 2, false],
      ["f1", 1, false],
    ]);
    expect(historial[0]).toMatchObject({ pedido: "Vuelve al menu de la primera", modelo: "claude", origen: "Uno" });
    expect(historial[0].createdAt).toBe("2026-11-03T10:00:00Z");
    // El error cerro el pedido "Cambia el color": la version siguiente no lo hereda.
    expect(historial[1]).toMatchObject({ pedido: null, modelo: null, origen: null });
    expect(historial[2]).toMatchObject({ pedido: "Una tienda de cafe", puedeEstarIncompleta: false });
    expect(historialDeVersiones([pedido("1", "Hola", "claude")])).toEqual([]);
  });
});

describe("los creditos", () => {
  it("dicen cuantos quedan, en singular o plural", () => {
    const base = { used: 0, limit: 100, resetsAt: "2026-11-01T05:00:00Z" };
    expect(textoDeCreditos({ ...base, remaining: 97 })).toBe("Te quedan 97 créditos de 100 este mes.");
    expect(textoDeCreditos({ ...base, remaining: 1 })).toBe("Te queda 1 crédito de 100 este mes.");
    expect(textoDeCreditos({ ...base, remaining: 0 })).toBe("Se acabaron los créditos de este mes.");
  });
});
