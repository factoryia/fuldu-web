import * as Sentry from "@sentry/nextjs";

/**
 * Arranca Sentry al levantar Next (App Router).
 *
 * Sin DSN, los imports de config no registran nada util: enabled queda en false.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    await import("./sentry.server.config");
  }
  if (process.env.NEXT_RUNTIME === "edge") {
    await import("./sentry.edge.config");
  }
}

export const onRequestError = Sentry.captureRequestError;
