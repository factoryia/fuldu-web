# Imagen del frontend para la EC2.
#
# Tres etapas y no una: la de construccion arrastra node_modules completo y el
# codigo fuente -mas de 1 GB- y nada de eso tiene por que viajar a produccion
# ni ocupar memoria en una instancia que va justa.

# ---------- Dependencias ----------
FROM node:22-alpine AS deps
WORKDIR /app

# Solo los manifiestos: asi esta capa se reaprovecha entre builds mientras no
# cambien las dependencias, que es casi siempre.
COPY package.json package-lock.json ./
RUN npm ci

# ---------- Construccion ----------
FROM node:22-alpine AS build
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Las variables NEXT_PUBLIC_* se incrustan en el JavaScript del navegador
# durante el build: en tiempo de ejecucion ya es tarde, el codigo esta escrito.
# Por eso llegan como argumentos y no como entorno del contenedor final.
ARG NEXT_PUBLIC_SITE_URL
ARG NEXT_PUBLIC_REALTIME_URL
ARG NEXT_PUBLIC_SENTRY_DSN
ARG NEXT_PUBLIC_SENTRY_ENVIRONMENT
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL
ENV NEXT_PUBLIC_REALTIME_URL=$NEXT_PUBLIC_REALTIME_URL
ENV NEXT_PUBLIC_SENTRY_DSN=$NEXT_PUBLIC_SENTRY_DSN
ENV NEXT_PUBLIC_SENTRY_ENVIRONMENT=$NEXT_PUBLIC_SENTRY_ENVIRONMENT

ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# ---------- Ejecucion ----------
FROM node:22-alpine AS runtime
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

# Sin privilegios. Si algun dia alguien escapa del proceso de Node, que no
# aterrice como root.
RUN addgroup -g 1001 -S nodejs && adduser -S nextjs -u 1001

# La salida `standalone` trae el servidor y solo las dependencias que usa.
# public/ y .next/static van aparte porque el servidor los sirve pero no los
# empaqueta dentro.
COPY --from=build --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=build --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=build --chown=nextjs:nodejs /app/public ./public

USER nextjs
EXPOSE 3000

CMD ["node", "server.js"]
