import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs";

const nextConfig: NextConfig = {
  /*
    Salida autonoma: el build produce una carpeta con el servidor y SOLO las
    dependencias que de verdad usa, en vez de arrastrar node_modules entero.

    No es una optimizacion cosmetica. La imagen pasa de ~1 GB a unos 200 MB y,
    lo que de verdad importa aqui, el servidor arranca con bastante menos
    memoria: la EC2 tiene 3.7 GB y Chatwoot ya se lleva la mayor parte.
  */
  // En Vercel no: su propio empaquetado falla con esta salida
  // (ENOENT next-server.js.nft.json). Docker/EC2 la sigue usando.
  output: process.env.VERCEL ? undefined : "standalone",

  /*
    Las fotos de productos viven en S3 y llegan como enlaces FIRMADOS, que
    caducan. Next exige declarar el host de cualquier imagen remota; sin esto
    la pagina revienta con "Invalid src prop ... is not configured", que es
    justo lo que pasaba con el catalogo recien importado.

    Se permite el patron del bucket, no una URL concreta: el nombre cambia
    entre entornos y la region va en el host cuando no es us-east-1.
  */
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "*.s3.amazonaws.com" },
      { protocol: "https", hostname: "*.s3.*.amazonaws.com" },
    ],
  },

  experimental: {
    /*
      Lo que puede pesar lo que se sube por una accion de servidor, y lo que el
      proxy guarda de cada peticion antes de pasarla.

      Los dos a 52 MB, que es el tope de una peticion en el backend
      (spring.servlet.multipart.max-request-size): asi manda un solo numero y es
      el backend quien lo aplica, con su mensaje. Eran 12 MB hasta el 10 de
      octubre de 2026: el menu en PDF de Pachamama pasaba de eso, Next cortaba
      la peticion antes de la accion y la pantalla de Conocimiento se caia con
      "Algo salio mal". Ahora los documentos admiten hasta 50 MB.

      Antes no estaban y valian lo de Next por defecto: 1 MB para las acciones y
      10 MB para el proxy. Con 1 MB, un pantallazo normal adjunto a una solicitud
      de soporte -o una foto en la bandeja- se cortaba aqui con un error que no
      explica nada, mucho antes de llegar a los 10 MB que el producto promete por
      archivo. El proxy sube tambien porque corre sobre todas las rutas: una
      peticion que pasara de sus 10 MB llegaria recortada a la accion.
    */
    serverActions: { bodySizeLimit: "52mb" },
    proxyClientMaxBodySize: "52mb",
  },
};

/*
  withSentryConfig envuelve el build. Sin auth token no sube source maps
  (sigue capturando errores; solo cuesta leer el stack minificado).
*/
export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  silent: !process.env.CI,
  // Sin token no intenta subir: evita fallar el build en local / CI sin secretos.
  sourcemaps: {
    disable: !process.env.SENTRY_AUTH_TOKEN,
  },
  widenClientFileUpload: true,
  disableLogger: true,
  automaticVercelMonitors: false,
});
