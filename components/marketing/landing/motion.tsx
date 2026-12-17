"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";
import Lenis from "lenis";

import "lenis/dist/lenis.css";
import "./landing.css";

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);

const EASE = "expo.out";

/** Como se ve una tarjeta de la escena cuando le toca, y cuando no. */
const ENCENDIDA = {
  borderColor: "rgba(239, 81, 85, 0.55)",
  boxShadow: "0 0 0 4px rgba(239, 81, 85, 0.10), 0 16px 40px -12px rgba(239, 81, 85, 0.35)",
};
const APAGADA = {
  borderColor: "rgba(235, 232, 227, 1)",
  boxShadow: "0 1px 2px rgba(27, 26, 25, 0.04), 0 8px 24px -8px rgba(27, 26, 25, 0.12)",
};

/**
 * Todo el movimiento de la portada, en un solo sitio.
 *
 * El marcado es de servidor -se lee y se indexa sin JavaScript- y aqui solo se
 * le da vida por atributos data-*. El scroll lo suaviza Lenis, y ScrollTrigger
 * se mueve con el: un solo reloj (el de GSAP) para los dos, o las animaciones
 * atadas al scroll irian un cuadro por detras.
 *
 * Con "reducir movimiento" no hay Lenis ni animaciones y todo se ve desde el
 * principio (landing.css solo oculta lo que se va a revelar cuando hay
 * movimiento).
 */
export function LandingMotion({ children }: { children: React.ReactNode }) {
  const raiz = useRef<HTMLDivElement>(null);

  // El scroll suave. Solo en la portada: se crea al entrar y se destruye al
  // salir, asi que el panel de la aplicacion sigue con el scroll nativo.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ lerp: 0.1, anchors: { offset: -96 } });
    lenis.on("scroll", ScrollTrigger.update);
    const avanzar = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(avanzar);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(avanzar);
      gsap.ticker.lagSmoothing(500, 33);
      lenis.destroy();
    };
  }, []);

  useGSAP(
    () => {
      const q = gsap.utils.selector(raiz);
      const mm = gsap.matchMedia();

      mm.add(
        {
          movimiento: "(prefers-reduced-motion: no-preference)",
          escritorio: "(min-width: 1024px)",
        },
        (ctx) => {
          const { movimiento, escritorio } = ctx.conditions as {
            movimiento: boolean;
            escritorio: boolean;
          };
          if (!movimiento) return;

          entrada(q);
          ventanaDelHero(q);
          chatDelHero(q);
          escena(q, escritorio);
          revelados(q);
          chatDelTelefono(q);
          if (escritorio) recorridoHorizontal(q);
        },
      );

      // Las fuentes cambian alturas; los disparadores se recalculan al tenerlas.
      document.fonts?.ready.then(() => ScrollTrigger.refresh());

      return () => mm.revert();
    },
    { scope: raiz },
  );

  // El foco de las tarjetas sigue al cursor. Solo con raton.
  useEffect(() => {
    const el = raiz.current;
    if (!el || !window.matchMedia("(pointer: fine)").matches) return;
    const mover = (e: PointerEvent) => {
      const tarjeta = (e.target as HTMLElement).closest<HTMLElement>(".mz-spotlight");
      if (!tarjeta) return;
      const r = tarjeta.getBoundingClientRect();
      tarjeta.style.setProperty("--x", `${e.clientX - r.left}px`);
      tarjeta.style.setProperty("--y", `${e.clientY - r.top}px`);
    };
    el.addEventListener("pointermove", mover, { passive: true });
    return () => el.removeEventListener("pointermove", mover);
  }, []);

  return (
    <div ref={raiz} className="mz-landing min-h-dvh overflow-x-clip">
      {children}
    </div>
  );
}

type Q = (selector: string) => HTMLElement[];

/** La primera pantalla: cabecera, titular palabra por palabra y el resto detras. */
function entrada(q: Q) {
  const [titulo] = q("[data-hero-title]");
  const resto = q("[data-hero-in]:not([data-hero-title])");

  gsap.fromTo(
    resto,
    { autoAlpha: 0, y: 24 },
    { autoAlpha: 1, y: 0, duration: 1.1, stagger: 0.08, ease: EASE, delay: 0.1 },
  );

  if (titulo) {
    gsap.set(titulo, { autoAlpha: 1 });
    SplitText.create(titulo, {
      type: "words,lines",
      mask: "lines",
      autoSplit: true,
      onSplit: (self) => {
        // El degradado del texto es background-clip: text, y deja de pintar
        // en cuanto cada palabra pasa a ser su propia caja: la frase quedaba
        // invisible. Se le pone a cada palabra la clase que tenia su frase.
        self.words.forEach((palabra) => {
          if (palabra.parentElement?.closest(".mz-gradient-text")) {
            palabra.classList.add("mz-gradient-text");
          }
        });
        return gsap.from(self.words, {
          yPercent: 110,
          duration: 1.2,
          stagger: 0.04,
          ease: EASE,
          delay: 0.15,
        });
      },
    });
  }
}

/** La ventana de la aplicacion llega inclinada y se endereza al bajar. */
function ventanaDelHero(q: Q) {
  const [app] = q("[data-hero-app]");
  if (!app) return;
  gsap.fromTo(
    app,
    { rotateX: 14, scale: 0.94, transformPerspective: 2000 },
    {
      rotateX: 0,
      scale: 1,
      ease: "none",
      scrollTrigger: { trigger: app, start: "top 92%", end: "top 25%", scrub: 0.6 },
    },
  );
}

/**
 * El chat de la ventana del hero se escribe solo, en bucle: pregunta el
 * cliente, el agente "escribe", responde con el producto y sale el link de
 * pago. Se pausa cuando no se ve.
 */
function chatDelHero(q: Q) {
  const [pregunta] = q('[data-demo="1"]');
  const [escribiendo] = q('[data-demo="typing"]');
  const [respuesta] = q('[data-demo="2"]');
  const [pago] = q('[data-demo="3"]');
  if (!pregunta || !escribiendo || !respuesta || !pago) return;

  const aparecer = { autoAlpha: 1, y: 0, scale: 1, duration: 0.5, ease: "back.out(1.5)" };
  const desde = { autoAlpha: 0, y: 14, scale: 0.97 };

  const tl = gsap.timeline({ repeat: -1, repeatDelay: 0.6, paused: true });
  tl.set([respuesta, pago, escribiendo], { display: "none" })
    .set(pregunta, desde)
    .to(pregunta, { ...aparecer, transformOrigin: "left bottom" }, 0.3)
    .set(escribiendo, { display: "flex" }, 1.1)
    .fromTo(escribiendo, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.25 }, 1.1)
    .set(escribiendo, { display: "none" }, 2.6)
    .set(respuesta, { display: "block" }, 2.6)
    .fromTo(respuesta, desde, { ...aparecer, transformOrigin: "right bottom" }, 2.6)
    .set(pago, { display: "flex" }, 3.5)
    .fromTo(pago, desde, { ...aparecer, transformOrigin: "right bottom" }, 3.5)
    .to([pregunta, respuesta, pago], { autoAlpha: 0, duration: 0.5, ease: "power2.in" }, 7.2);

  ScrollTrigger.create({
    trigger: pregunta.closest<HTMLElement>("[data-hero-app]") ?? pregunta,
    start: "top bottom",
    end: "bottom top",
    onToggle: (s) => (s.isActive ? tl.play() : tl.pause()),
  });
}

/**
 * La escena del producto: entran los mensajes, aparece el nucleo y salen los
 * resultados. Despues, en bucle, cada mensaje viaja hasta el agente y del
 * agente a lo que consiguio. Se pausa fuera de pantalla.
 */
function escena(q: Q, escritorio: boolean) {
  const [contenedor] = q("[data-scene]");
  if (!contenedor) return;

  const entradas = q("[data-in-card]");
  const salidas = q("[data-out-card]");
  const lineas = q("[data-line]");
  const [nucleo] = q("[data-core]");
  const [orbe] = q("[data-core-orb]");

  const intro = gsap.timeline({
    defaults: { ease: EASE },
    scrollTrigger: { trigger: contenedor, start: "top 80%", once: true },
  });
  intro
    .from(entradas, { autoAlpha: 0, x: escritorio ? -48 : 0, y: escritorio ? 0 : 20, duration: 0.9, stagger: 0.09 })
    .from(nucleo, { autoAlpha: 0, scale: 0.6, duration: 1.1 }, "<0.15")
    .from(lineas, { autoAlpha: 0, duration: 0.8, stagger: 0.03 }, "<0.2")
    .from(salidas, { autoAlpha: 0, x: escritorio ? 48 : 0, y: escritorio ? 0 : 20, duration: 0.9, stagger: 0.09 }, "<0.3");

  // Cada pulso es un trazo de 14 con un hueco de 200, sobre una linea de 100
  // (pathLength): nunca asoman dos a la vez. En 18 queda antes del inicio,
  // oculto -el margen de 4 es para la punta redondeada-; en -104, despues del
  // final. Ir de uno a otro lo hace recorrer la linea entera.
  const bucle = gsap.timeline({ repeat: -1, paused: true, repeatDelay: 0.4 });
  entradas.forEach((entrada, i) => {
    const salida = salidas[i];
    const [ida] = q(`[data-pulse-in="${i}"]`);
    const [vuelta] = q(`[data-pulse-out="${i}"]`);
    const t = i * 2.4;

    bucle.to(entrada, { ...ENCENDIDA, duration: 0.35 }, t);
    if (ida) bucle.fromTo(ida, { strokeDashoffset: 18 }, { strokeDashoffset: -104, duration: 0.8, ease: "power2.in" }, t + 0.2);
    if (orbe) bucle.to(orbe, { scale: 1.12, duration: 0.25, yoyo: true, repeat: 1, ease: "power2.out" }, t + 0.95);
    if (vuelta) bucle.fromTo(vuelta, { strokeDashoffset: 18 }, { strokeDashoffset: -104, duration: 0.8, ease: "power2.out" }, t + 1.2);
    if (salida) bucle.to(salida, { ...ENCENDIDA, duration: 0.35 }, t + 1.7);
    bucle.to([entrada, salida].filter(Boolean), { ...APAGADA, duration: 0.6 }, t + 2.25);
  });

  intro.eventCallback("onComplete", () => {
    ScrollTrigger.create({
      trigger: contenedor,
      start: "top bottom",
      end: "bottom top",
      onToggle: (s) => (s.isActive ? bucle.play() : bucle.pause()),
    });
    if (ScrollTrigger.isInViewport(contenedor)) bucle.play();
  });
}

/**
 * Las funciones, de lado: la seccion se fija y el scroll vertical desplaza la
 * fila hasta la ultima tarjeta. La barra de abajo dice por donde se va. La
 * distancia se recalcula al cambiar el tamano de la ventana.
 */
function recorridoHorizontal(q: Q) {
  const [seccion] = q("[data-hscroll]");
  const [pista] = q("[data-hscroll-track]");
  const [progreso] = q("[data-hscroll-progress]");
  if (!seccion || !pista) return;

  const distancia = () => Math.max(0, pista.scrollWidth - window.innerWidth);

  gsap.to(pista, {
    x: () => -distancia(),
    ease: "none",
    scrollTrigger: {
      trigger: seccion,
      start: "top top",
      end: () => `+=${distancia()}`,
      pin: true,
      scrub: 0.6,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onUpdate: (s) => {
        if (progreso) gsap.set(progreso, { scaleX: s.progress });
      },
    },
  });
}

/** Encabezados y grupos de tarjetas que aparecen al llegar. */
function revelados(q: Q) {
  q("[data-reveal]").forEach((el) => {
    gsap.from(el, {
      autoAlpha: 0,
      y: 28,
      duration: 1,
      ease: EASE,
      scrollTrigger: { trigger: el, start: "top 88%", once: true },
    });
  });

  q("[data-reveal-group]").forEach((grupo) => {
    gsap.from(grupo.children, {
      autoAlpha: 0,
      y: 36,
      duration: 0.9,
      stagger: 0.08,
      ease: EASE,
      scrollTrigger: { trigger: grupo, start: "top 85%", once: true },
    });
  });

  q("[data-cta-glow]").forEach((luz) => {
    gsap.fromTo(
      luz,
      { scale: 0.6, opacity: 0.4 },
      {
        scale: 1.15,
        opacity: 1,
        ease: "none",
        scrollTrigger: { trigger: luz.parentElement, start: "top bottom", end: "center center", scrub: true },
      },
    );
  });
}

/**
 * El chat del telefono se escribe solo al llegar: antes de cada respuesta del
 * asistente aparece el "escribiendo...". Los mensajes arrancan fuera del flujo
 * (display: none) para que el indicador quede siempre debajo del ultimo.
 */
function chatDelTelefono(q: Q) {
  const [telefono] = q("[data-phone]");
  const mensajes = q("[data-chat-msg]");
  const [escribiendo] = q("[data-chat-typing]");
  if (!telefono || mensajes.length === 0) return;

  gsap.set(mensajes, { display: "none" });
  const tl = gsap.timeline({
    scrollTrigger: { trigger: telefono, start: "top 70%", once: true },
  });

  mensajes.forEach((m) => {
    const delAsistente = m.dataset.chatMsg === "asistente";
    if (delAsistente && escribiendo) {
      tl.set(escribiendo, { autoAlpha: 1 }).to({}, { duration: 0.9 }).set(escribiendo, { autoAlpha: 0 });
    }
    tl.set(m, { display: "block" }).fromTo(
      m,
      { autoAlpha: 0, y: 12, scale: 0.96, transformOrigin: delAsistente ? "left bottom" : "right bottom" },
      { autoAlpha: 1, y: 0, scale: 1, duration: 0.45, ease: "back.out(1.6)" },
    );
    tl.to({}, { duration: delAsistente ? 0.5 : 0.7 });
  });
}
