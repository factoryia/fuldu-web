"use client";

import { useState, useSyncExternalStore } from "react";
import { HelpCircle } from "lucide-react";

import { Tour, tourVisto, type PasoDelTour } from "./tour";
import { TourBienvenida } from "./tour-bienvenida";

/** v2: modal de bienvenida nuevo; quien ya vio v1 lo vuelve a ver una vez. */
const CLAVE = "tour-inicio-v2";

function marcarVisto() {
  try {
    localStorage.setItem(CLAVE, "visto");
  } catch {
    /* modo privado: volvera a salir */
  }
}

const NOVEDADES = [
  {
    titulo: "Una sola bandeja",
    texto: "WhatsApp, Instagram, Facebook y correo llegan al mismo sitio.",
  },
  {
    titulo: "Agente que contesta",
    texto: "Atiende cuando tú no estás, con el tono de tu negocio.",
  },
  {
    titulo: "Conocimiento tuyo",
    texto: "Responde con tus precios y horarios; si no sabe, te pasa el chat.",
  },
];

const PASOS: PasoDelTour[] = [
  {
    titulo: "Esto es tu bandeja",
    texto:
      "Todo lo que te escriban por WhatsApp, Instagram, Facebook o correo llega aquí, a un solo sitio. No importa por dónde entre: se contesta igual.",
    ancla: 'a[href="/inbox"]',
  },
  {
    titulo: "El agente contesta por ti",
    texto:
      "Aquí creas el que atiende cuando tú no estás. No tienes que saber escribir instrucciones: le cuentas de qué va tu negocio con tus palabras y el manual se redacta solo, para que tú lo revises.",
    ancla: 'a[href="/agentes"]',
  },
  {
    titulo: "Lo que el agente sabe",
    texto:
      "Sube aquí tus precios, tu carta, tus horarios. El agente responde con esto y no se lo inventa: si algo no está, lo dice y pasa la conversación a una persona.",
    ancla: 'a[href="/conocimiento"]',
  },
  {
    titulo: "Tus canales y complementos",
    texto:
      "Aquí conectas WhatsApp, Instagram, Facebook y el correo, y enciendes lo que use tu negocio. Lo que no enciendas no aparece en el menú.",
    ancla: 'a[href="/ajustes/complementos"]',
  },
  {
    titulo: "Cuando quieras, tú te metes",
    texto:
      "Si contestas tú —desde aquí o desde tu propio WhatsApp en el celular— el agente se calla un rato y te deja la conversación. Vuelve solo cuando tú dejas de escribir.",
  },
];

/** Bienvenida + pasos del recorrido (para el contador 1/N). */
const TOTAL = 1 + PASOS.length;

type Fase = "bienvenida" | "recorrido";

export function TourInicio() {
  const yaLoVio = useSyncExternalStore(
    () => () => {},
    () => tourVisto(CLAVE),
    () => true,
  );

  const [cerradoAMano, setCerradoAMano] = useState(false);
  const [forzado, setForzado] = useState(false);
  const [fase, setFase] = useState<Fase>("bienvenida");

  const abierto = forzado || (!yaLoVio && !cerradoAMano);

  function abrir() {
    setFase("bienvenida");
    setForzado(true);
  }

  function cerrar() {
    marcarVisto();
    setForzado(false);
    setCerradoAMano(true);
    setFase("bienvenida");
  }

  return (
    <>
      <button
        type="button"
        className="ds-btn"
        onClick={abrir}
        title="Ver cómo funciona"
      >
        <HelpCircle className="size-4" aria-hidden strokeWidth={1.6} />
        Ver la guía
      </button>

      {abierto && fase === "bienvenida" && (
        <TourBienvenida
          titulo="¡Bienvenido a mezzi!"
          novedades={NOVEDADES}
          invitacion="Haz este recorrido rápido para familiarizarte con tu panel."
          paso={1}
          total={TOTAL}
          onEmpezar={() => setFase("recorrido")}
          onSaltar={cerrar}
        />
      )}

      {abierto && fase === "recorrido" && (
        <Tour pasos={PASOS} clave={CLAVE} onCerrar={cerrar} />
      )}
    </>
  );
}
