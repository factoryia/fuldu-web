import { Assistant } from "./landing/assistant";
import { LogosStrip, Trust } from "./landing/channels";
import { Faq } from "./landing/faq";
import { Features } from "./landing/features";
import { FinalCta } from "./landing/final-cta";
import { Flow } from "./landing/flow";
import { Hero } from "./landing/hero";
import { LandingHeader } from "./landing/landing-header";
import { LandingMotion } from "./landing/motion";
import { Steps } from "./landing/steps";
import { SiteFooter } from "./site-footer";

/**
 * Pagina publica de mezzi.
 *
 * El orden cuenta la historia: que es (el inicio, con la aplicacion delante),
 * con que se conecta, que hace el agente, todo lo que incluye (de lado), como
 * se empieza, lo que mas sorprende (el asistente por WhatsApp), por que es de
 * fiar, las dudas de siempre y la llamada final.
 *
 * Todo el marcado es de servidor; LandingMotion solo le pone el movimiento.
 */
export function Landing() {
  return (
    <LandingMotion>
      <LandingHeader />
      <main>
        <Hero />
        <LogosStrip />
        <Flow />
        <Features />
        <Steps />
        <Assistant />
        <Trust />
        <Faq />
        <FinalCta />
      </main>
      <SiteFooter />
    </LandingMotion>
  );
}
