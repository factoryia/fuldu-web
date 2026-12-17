# omnichannel-frontend

Panel de administracion. Next.js 16 (App Router), React 19, Tailwind v4, TypeScript.

## La decision que define todo lo demas

**El navegador nunca habla con el backend Java.** Todo el trafico sale del
servidor de Next: Server Components para leer, Server Actions para escribir.

```
Navegador  ──►  Servidor de Next  ──►  Backend Java (:8080)  ──►  CockroachDB
           cookie httpOnly      Authorization: Bearer
```

Tres cosas se resuelven solas con esa decision:

- **El JWT vive en una cookie `httpOnly`.** El JavaScript del cliente no puede
  leerla, asi que un XSS no puede robar la sesion.
- **No hace falta CORS.** El navegador nunca pide nada a `:8080`.
- **La URL del backend no se expone.** Por eso `BACKEND_URL` no lleva el
  prefijo `NEXT_PUBLIC_`.

## Estructura

```
app/
├── (auth)/login/       formulario de acceso
└── (app)/              zona privada (shell con barra lateral)
    └── negocios/       lista, alta, estados de carga y error
components/
├── ui/                 primitivas (Button, Input, Field, Card, Badge...)
├── layout/             shell, navegacion, menu de usuario
└── negocios/           tabla, formulario, badge de estado
lib/
├── api.ts              cliente del backend (solo servidor)
├── session.ts          cookie httpOnly (solo servidor)
└── actions/            Server Actions
proxy.ts                proteccion de rutas (en Next 16 ya no se llama middleware.ts)
```

Los componentes son de servidor salvo donde hace falta estado: `login-form`,
`create-business-form`, `provision-button`, `user-menu`, `mobile-nav` y
`nav-links`. La frontera de cliente se empuja lo mas abajo posible: una pagina
no se vuelve cliente porque un boton necesite `onClick`.

## Estados cubiertos

Cada pantalla con datos trae carga, vacio y error, no solo el camino feliz:

| Estado | Donde |
|---|---|
| Carga | `negocios/loading.tsx` — esqueleto con la forma real, no un spinner |
| Vacio | Sin negocios, y "sin resultados" al buscar (son distintos) |
| Error | `negocios/error.tsx` — detecta el backend caido y lo dice |
| Pendiente | Botones con spinner y deshabilitados durante el envio |

## Detalles que no son evidentes

- **El slug se sugiere desde el nombre pero deja de seguirlo** en cuanto lo
  editas a mano. Sobrescribir lo que alguien acaba de escribir es de las cosas
  mas molestas que puede hacer un formulario.
- **La busqueda es un formulario GET.** El termino viaja en la URL: el
  resultado es enlazable, sobrevive a un refresco y funciona sin JavaScript.
- **Un 502 del backend no se trata como fallo total.** Significa que el negocio
  se creo pero Chatwoot no respondio; el mensaje lo explica y remite al boton
  de reintento de la lista.
- **El modo oscuro no tiene codigo propio.** Sale de usar solo tokens
  semanticos (`bg-background`, `text-muted-foreground`) y redefinirlos en `.dark`.

## Desarrollo

Necesita el backend corriendo en `:8080`.

```bash
npm run dev
```

`BACKEND_URL` se configura en `.env.local` (no versionado).
