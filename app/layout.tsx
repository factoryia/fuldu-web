import type { Metadata } from "next";
import {
  DM_Sans,
  Geist,
  Geist_Mono,
  Inter,
  Outfit,
  Plus_Jakarta_Sans,
  Poppins,
} from "next/font/google";
import Script from "next/script";

import { ApplyAppearance } from "@/components/shell/apply-appearance";
import { Confirmacion } from "@/components/ui/confirmacion";
import { Toaster } from "@/components/ui/toaster";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});
const outfit = Outfit({ variable: "--font-outfit", subsets: ["latin"] });
const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
});
const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
});

/*
  metadataBase es lo que convierte en absolutas las rutas de la imagen social:
  sin ella, Next avisa y las redes reciben una URL relativa que no saben
  resolver.

  Se pone por variable en el despliegue. VERCEL_PROJECT_PRODUCTION_URL sigue
  como respaldo por si algun dia se vuelve a desplegar ahi, pero ya no es el
  camino normal: la aplicacion corre en la EC2 detras de Caddy, y ahi esa
  variable no existe.
*/
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL
  ? new URL(process.env.NEXT_PUBLIC_SITE_URL)
  : process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? new URL(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`)
    : new URL("http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: siteUrl,
  // El titulo de cada pagina se antepone; la portada usa el absoluto.
  title: {
    default: "fuldu \u00b7 Automatiza, conecta y ejecuta tus procesos",
    template: "%s \u00b7 fuldu",
  },
  description:
    "WhatsApp, Instagram, Facebook y correo en una sola bandeja, con agentes de IA que atienden, venden y agendan por tu negocio las 24 horas.",
  applicationName: "fuldu",
  openGraph: {
    type: "website",
    siteName: "fuldu",
    locale: "es_CO",
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: el tema se resuelve antes de hidratar y el
    // atributo class del <html> difiere entre servidor y cliente.
    <html lang="es" suppressHydrationWarning>
      <body
        // Extensiones (ColorZilla y similares) inyectan atributos en <body>
        // antes de hidratar. Sin esto, React avisa en cada recarga.
        suppressHydrationWarning
        className={`${geistSans.variable} ${geistMono.variable} ${inter.variable} ${poppins.variable} ${outfit.variable} ${jakarta.variable} ${dmSans.variable} font-sans`}
      >
        {/*
          Tema, fuente y tamano antes del primer pintado. next/script con
          beforeInteractive: un <script> crudo en el layout React 19 no lo
          ejecuta y avisa en consola.
        */}
        <Script id="apariencia-inicial" strategy="beforeInteractive">
          {`(function(){try{var r=document.documentElement;var t=localStorage.getItem('theme');var d=window.matchMedia('(prefers-color-scheme: dark)').matches;if(t==='dark'||(t!=='light'&&d))r.classList.add('dark');var f=localStorage.getItem('fuldu-font');var ok={geist:1,inter:1,poppins:1,outfit:1,jakarta:1,'dm-sans':1,system:1,mono:1};if(!ok[f])f='jakarta';r.classList.add('font-'+f);var s=localStorage.getItem('ui-font-size');if(s!=='sm'&&s!=='lg')s='base';r.classList.add('text-size-'+s);}catch(e){}})();`}
        </Script>
        <ApplyAppearance />
        <Confirmacion />
        <Toaster />
        {children}
      </body>
    </html>
  );
}
