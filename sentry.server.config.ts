import * as Sentry from "@sentry/nextjs";

/**
 * Sentry en el servidor de Next (RSC, server actions, route handlers).
 *
 * Puede usar el mismo DSN del navegador o uno solo de servidor (SENTRY_DSN).
 * Preferimos SENTRY_DSN en runtime; si falta, NEXT_PUBLIC_SENTRY_DSN.
 */
const dsn = process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN;

Sentry.init({
  dsn: dsn || undefined,
  enabled: Boolean(dsn),
  environment:
    process.env.SENTRY_ENVIRONMENT ||
    process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT ||
    process.env.NODE_ENV,
  tracesSampleRate: Number(process.env.SENTRY_TRACES_SAMPLE_RATE ?? "0.1"),
  sendDefaultPii: false,
});
