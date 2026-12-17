"use client";

import { useMemo } from "react";

import { NextlyRoot } from "@/components/sitios/nextly/nextly-root";
import {
  FuenteSitiosProvider,
  type FuenteSitios,
} from "@/components/sitios/nextly/fuente";
import { HomePage } from "@/components/sitios/nextly/home/home-page";
import { ProjectView } from "@/components/sitios/nextly/projects/views/project-view";
import type {
  SiteFragment,
  SiteMessage,
  SiteModel,
  SiteProject,
  SiteUsage,
} from "@/types";

const NEGOCIO = "demo-negocio";
// Hace las veces del sandbox de E2B: una landing de prueba servida por la
// propia demo (vista/route.ts), para no depender de la red.
const URL_DEMO = "/dev/sitios-demo/vista";

const MODELOS: SiteModel[] = [
  {
    key: "claude-haiku",
    label: "Claude Haiku 5.5",
    description: "Buenos diseños, rápido y barato (Anthropic)",
    available: true,
  },
  {
    key: "claude-sonnet",
    label: "Claude Sonnet 5.5",
    description: "La mejor calidad de diseño (Anthropic)",
    available: false,
  },
  {
    key: "kimi",
    label: "Kimi K2.7 Code",
    description: "Enfocado en código (Moonshot)",
    available: true,
  },
  {
    key: "gpt5-mini",
    label: "GPT-5 Mini",
    description: "Buen código a menor costo",
    available: true,
  },
  {
    key: "codex",
    label: "GPT-4.1",
    description: "Modelo fuerte de código (OpenAI)",
    available: false,
  },
  {
    key: "gemini",
    label: "Gemini 2.5 Flash",
    description: "Rápido, de Google (OpenRouter)",
    available: true,
  },
];

const USO: SiteUsage = {
  used: 3,
  limit: 100,
  remaining: 97,
  resetsAt: "2026-11-01T05:00:00Z",
};

const hace = (min: number) => new Date(Date.now() - min * 60_000).toISOString();

const PROYECTOS: SiteProject[] = [
  {
    id: "p1",
    name: "Panadería La Espiga",
    createdAt: hace(60 * 30),
    updatedAt: hace(12),
  },
  {
    id: "p2",
    name: "Al Carbón — menú y reservas",
    createdAt: hace(60 * 50),
    updatedAt: hace(60 * 3),
  },
  {
    id: "p3",
    name: "Tienda de ropa Mía",
    createdAt: hace(60 * 24 * 4),
    updatedAt: hace(60 * 24 * 2),
  },
  {
    id: "p4",
    name: "Portafolio de fotografía",
    createdAt: hace(60 * 24 * 9),
    updatedAt: hace(60 * 24 * 6),
  },
  {
    id: "p5",
    name: "Clínica dental Sonrisa",
    createdAt: hace(60 * 24 * 12),
    updatedAt: hace(60 * 24 * 10),
  },
  {
    id: "p6",
    name: "Gimnasio Fuerza",
    createdAt: hace(60 * 24 * 20),
    updatedAt: hace(60 * 24 * 15),
  },
  {
    id: "p7",
    name: "Café de especialidad",
    createdAt: hace(60 * 24 * 40),
    updatedAt: hace(60 * 24 * 30),
  },
];

const V1 = { id: "f1", title: "Landing de la panadería", sandboxUrl: URL_DEMO };
const V2 = {
  id: "f2",
  title: "Con botón de WhatsApp y horario",
  sandboxUrl: URL_DEMO,
};

const CHAT: SiteMessage[] = [
  {
    id: "m1",
    role: "USER",
    type: "RESULT",
    model: "claude-haiku",
    createdAt: hace(40),
    fragment: null,
    content:
      "Una landing para mi panadería: portada con foto, productos con precios, horario y ubicación.",
  },
  {
    id: "m2",
    role: "ASSISTANT",
    type: "RESULT",
    model: "claude-haiku",
    createdAt: hace(37),
    fragment: V1,
    content:
      "Listo. Armé la portada con una foto a todo el ancho, una cuadrícula de productos con precios, el horario de la semana y un mapa con la ubicación.",
  },
  {
    id: "m3",
    role: "USER",
    type: "RESULT",
    model: "claude-haiku",
    createdAt: hace(20),
    fragment: null,
    content: "Agrega un botón flotante de WhatsApp y pon el horario arriba.",
  },
  {
    id: "m4",
    role: "ASSISTANT",
    type: "ERROR",
    model: "claude-haiku",
    createdAt: hace(18),
    fragment: null,
    content:
      "No pude terminar esta versión: el sandbox no respondió. Pídelo otra vez.",
  },
  {
    id: "m5",
    role: "USER",
    type: "RESULT",
    model: "claude-haiku",
    createdAt: hace(15),
    fragment: null,
    content: "Inténtalo de nuevo, por favor.",
  },
  {
    id: "m6",
    role: "ASSISTANT",
    type: "RESULT",
    model: "claude-haiku",
    createdAt: hace(12),
    fragment: V2,
    content:
      "Hecho: el horario va ahora en la franja de arriba y hay un botón de WhatsApp fijo abajo a la derecha.",
  },
];

const ARCHIVOS: Record<string, string> = {
  "app/page.tsx": `import { Hero } from "@/components/hero";
import { Productos } from "@/components/productos";
import { BotonWhatsapp } from "@/components/boton-whatsapp";

export default function Page() {
  return (
    <main className="min-h-screen bg-amber-50">
      <Hero />
      <Productos />
      <BotonWhatsapp telefono="573001234567" />
    </main>
  );
}
`,
  "app/layout.tsx": `import "./globals.css";

export const metadata = { title: "Panadería La Espiga" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
`,
  "app/globals.css": `@import "tailwindcss";

body {
  font-family: system-ui, sans-serif;
}
`,
  "components/hero.tsx": `export function Hero() {
  return (
    <section className="px-6 py-24 text-center">
      <p className="text-sm uppercase tracking-widest text-amber-700">Desde 1987</p>
      <h1 className="mt-3 text-5xl font-bold">Pan recién horneado, todos los días</h1>
    </section>
  );
}
`,
  "components/productos.tsx": `const PRODUCTOS = [
  { nombre: "Pan de bono", precio: 2500 },
  { nombre: "Croissant", precio: 4800 },
  { nombre: "Pan campesino", precio: 9000 },
];

export function Productos() {
  return (
    <ul className="grid gap-4 p-6 sm:grid-cols-3">
      {PRODUCTOS.map((p) => (
        <li key={p.nombre} className="rounded-xl bg-white p-4 shadow">
          {p.nombre} — \${p.precio.toLocaleString("es-CO")}
        </li>
      ))}
    </ul>
  );
}
`,
  "components/boton-whatsapp.tsx": `export function BotonWhatsapp({ telefono }: { telefono: string }) {
  return (
    <a
      href={\`https://wa.me/\${telefono}\`}
      className="fixed right-6 bottom-6 rounded-full bg-green-500 px-5 py-3 text-white"
    >
      WhatsApp
    </a>
  );
}
`,
  "package.json": `{
  "name": "panaderia-la-espiga",
  "private": true,
  "dependencies": { "next": "15.4.10", "react": "19.1.0" }
}
`,
};

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

function fuenteDemo(): FuenteSitios {
  return {
    crearProyecto: async () => {
      await espera(600);
      return {
        ok: false,
        message: "Esto es una demostración: no se crean sitios.",
      };
    },
    enviarMensaje: async () => {
      await espera(600);
      return {
        ok: false,
        message: "Espera a que termine la versión que se está generando",
      };
    },
    cargarUso: async () => ({ ok: true, usage: USO }),
    borrarProyecto: async () => ({
      ok: false,
      message: "Esto es una demostración: no se borra nada.",
    }),
    // El sondeo devuelve el mismo chat: la demo no cambia sola.
    cargarProyecto: async () => ({ ok: false, status: 0, message: "demo" }),
    cargarFragmento: async (id: string) => {
      await espera(300);
      const ref = id === V1.id ? V1 : V2;
      const fragment: SiteFragment = { ...ref, files: ARCHIVOS };
      return { ok: true, fragment };
    },
    revivirSandbox: async (id: string) => {
      await espera(400);
      return {
        ok: true,
        sandboxUrl: id === V1.id ? V1.sandboxUrl : V2.sandboxUrl,
        restored: false,
      };
    },
    cargarPublicacion: async () => ({
      ok: true,
      state: {
        live: {
          id: "pub1",
          projectId: PROYECTOS[0].id,
          status: "LIVE",
          error: null,
          files: 45,
          createdAt: hace(60),
          finishedAt: hace(58),
        },
        latest: {
          id: "pub1",
          projectId: PROYECTOS[0].id,
          status: "LIVE",
          error: null,
          files: 45,
          createdAt: hace(60),
          finishedAt: hace(58),
        },
        url: "https://panaderia-la-espiga.mezzi.app",
        domains: [
          {
            id: "d1",
            domain: "www.laespiga.co",
            verified: true,
            verifiedAt: hace(30),
            checkError: null,
            url: "https://www.laespiga.co",
          },
          {
            id: "d2",
            domain: "laespiga.co",
            verified: false,
            verifiedAt: null,
            checkError: "Tu dominio todavia no apunta a ningun lado.",
            url: "https://laespiga.co",
          },
        ],
        dnsTarget: "sitios.mezzi.app",
      },
    }),
    publicar: async () => ({
      ok: false,
      message: "Esto es una demostración: no se publica nada.",
    }),
    agregarDominio: async () => ({
      ok: false,
      message: "Esto es una demostración.",
    }),
    verificarDominio: async () => ({
      ok: false,
      message: "Esto es una demostración.",
    }),
    quitarDominio: async () => ({
      ok: false,
      message: "Esto es una demostración.",
    }),
  };
}

export function DemoSitios({
  vista,
  generando,
  oscuro,
}: {
  vista: "inicio" | "proyecto";
  generando: boolean;
  oscuro: boolean;
}) {
  const fuente = useMemo(() => fuenteDemo(), []);
  const proyecto: SiteProject = { ...PROYECTOS[0], working: generando };
  const mensajes = generando
    ? [
        ...CHAT,
        {
          id: "m7",
          role: "USER" as const,
          type: "RESULT" as const,
          model: "claude-haiku",
          createdAt: hace(1),
          fragment: null,
          content:
            "Ahora cambia la paleta a tonos tierra y agrega una sección de testimonios.",
        },
      ]
    : CHAT;

  return (
    <FuenteSitiosProvider value={fuente}>
      <div className="flex h-dvh flex-col">
        <NextlyRoot className={oscuro ? "dark" : undefined}>
          {vista === "proyecto" ? (
            <ProjectView
              businessId={NEGOCIO}
              project={proyecto}
              messages={mensajes}
              models={MODELOS}
              usage={USO}
              puedeEditar
            />
          ) : (
            <HomePage
              businessId={NEGOCIO}
              projects={PROYECTOS}
              models={MODELOS}
              usage={USO}
              puedeEditar
            />
          )}
        </NextlyRoot>
      </div>
    </FuenteSitiosProvider>
  );
}
