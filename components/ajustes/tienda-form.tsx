"use client";

import { useActionState, useState } from "react";
import { CheckCircle2, ExternalLink, RefreshCw, Store, TriangleAlert } from "lucide-react";

import {
  conectarTiendaAction,
  desconectarTiendaAction,
  guardarCatalogoMetaAction,
  sincronizarTiendaAction,
  type CatalogoMetaState,
  type SincronizarState,
  type TiendaConectadaState,
} from "@/lib/actions/tienda-conectada";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { TiendaConectada } from "@/types";

const inicial: TiendaConectadaState = {};
const inicialSincronizar: SincronizarState = {};
const inicialCatalogoMeta: CatalogoMetaState = {};

/**
 * Conectar la tienda online del negocio.
 *
 * <h3>Lo que hace falta, y donde sacarlo</h3>
 *
 * La direccion del sitio y un par clave/secreto que el dueno genera en su
 * propio WordPress. No hay dialogo de autorizacion que abrir -WooCommerce no
 * usa OAuth- asi que la pantalla tiene que explicar donde estan esas claves:
 * sin eso, el primer paso es buscar en Google como se hace.
 *
 * <h3>El secreto se escribe, no se lee</h3>
 *
 * Al volver a esta pantalla los campos salen vacios, aunque haya tienda
 * conectada: el backend no devuelve las credenciales nunca. Cambiarlas es
 * escribirlas otra vez, que es exactamente lo que se hace con una contrasena.
 */
export function TiendaForm({
  businessId,
  tienda,
}: {
  businessId: string;
  tienda: TiendaConectada;
}) {
  const [state, conectar, conectando] = useActionState(
    conectarTiendaAction.bind(null, businessId),
    inicial,
  );
  const [quitar, desconectar, quitando] = useActionState(
    desconectarTiendaAction.bind(null, businessId),
    inicial,
  );
  const [sincronizacion, sincronizar, sincronizando] = useActionState(
    sincronizarTiendaAction.bind(null, businessId),
    inicialSincronizar,
  );
  const [catalogoMeta, guardarCatalogoMeta, guardandoCatalogoMeta] = useActionState(
    guardarCatalogoMetaAction.bind(null, businessId),
    inicialCatalogoMeta,
  );
  const [cambiando, setCambiando] = useState(!tienda.conectada);

  return (
    <div className="space-y-4">
      {tienda.conectada && (
        <section className="rounded-xl border border-border bg-card p-4 sm:p-6">
          <h2 className="flex items-center gap-2 text-sm font-medium">
            {tienda.error ? (
              <TriangleAlert className="size-4 text-destructive" aria-hidden />
            ) : (
              <CheckCircle2 className="size-4 text-primary" aria-hidden />
            )}
            {tienda.dominio}
          </h2>

          {tienda.error ? (
            <Alert variant="error" className="mt-3">
              {tienda.error}
            </Alert>
          ) : (
            <p className="mt-1.5 text-sm text-muted-foreground">
              Tu agente consulta este catalogo cuando alguien pregunta por un producto, un
              precio o si hay existencias. Lee lo que este publicado; no crea pedidos ni
              descuenta inventario.
            </p>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-2">
            {!cambiando && (
              <Button type="button" variant="secondary" onClick={() => setCambiando(true)}>
                Cambiar las claves
              </Button>
            )}
            {!tienda.error && (
              <form action={sincronizar}>
                <Button type="submit" variant="secondary" disabled={sincronizando}>
                  <RefreshCw className="size-4" aria-hidden />
                  {sincronizando ? "Sincronizando..." : "Sincronizar catálogo"}
                </Button>
              </form>
            )}
            <form action={desconectar}>
              <Button type="submit" variant="outline" disabled={quitando}>
                {quitando ? "Desconectando..." : "Desconectar"}
              </Button>
            </form>
          </div>
          {quitar.error && (
            <div className="mt-2">
              <Alert variant="error">{quitar.error}</Alert>
            </div>
          )}
          {sincronizacion.error && (
            <div className="mt-2">
              <Alert variant="error">{sincronizacion.error}</Alert>
            </div>
          )}
          {sincronizacion.resultado && (
            <div className="mt-2">
              <Alert variant="success">
                {sincronizacion.resultado.creados} producto(s) nuevo(s),{" "}
                {sincronizacion.resultado.actualizados} actualizado(s),{" "}
                {sincronizacion.resultado.fotosNuevas} foto(s) nueva(s).
                {sincronizacion.resultado.errores.length > 0 && (
                  <>
                    {" "}
                    {sincronizacion.resultado.errores.length} fila(s) fallaron:{" "}
                    {sincronizacion.resultado.errores.join("; ")}
                  </>
                )}
              </Alert>
            </div>
          )}
        </section>
      )}

      {tienda.conectada && !tienda.error && (
        <section className="rounded-xl border border-border bg-card p-4 sm:p-6">
          <h2 className="text-sm font-medium">Catálogo de Meta (WhatsApp/Instagram Shopping)</h2>
          <p className="mt-1.5 max-w-prose text-sm text-muted-foreground">
            Crea el catálogo en Meta Commerce Manager y, como origen de datos, pega la URL del
            feed de tu tienda (te la puede dar tu equipo). Meta se sincroniza solo desde ahí.
            Cuando tengas el Catalog ID, pégalo aquí solo para tenerlo a la vista.
          </p>

          <form action={guardarCatalogoMeta} className="mt-4 flex flex-wrap items-end gap-2">
            <div className="min-w-[240px] flex-1">
              <Field label="Catalog ID de Meta" htmlFor="metaCatalogId">
                <Input
                  id="metaCatalogId"
                  name="metaCatalogId"
                  placeholder="123456789012345"
                  defaultValue={tienda.metaCatalogId ?? ""}
                />
              </Field>
            </div>
            <Button type="submit" variant="secondary" disabled={guardandoCatalogoMeta}>
              {guardandoCatalogoMeta ? "Guardando..." : "Guardar"}
            </Button>
          </form>
          {catalogoMeta.error && (
            <div className="mt-2">
              <Alert variant="error">{catalogoMeta.error}</Alert>
            </div>
          )}
        </section>
      )}

      {cambiando && (
        <form action={conectar} className="rounded-xl border border-border bg-card p-4 sm:p-6">
          <h2 className="flex items-center gap-2 text-sm font-medium">
            <Store className="size-4" aria-hidden />
            {tienda.conectada ? "Cambiar las claves" : "Conectar tu tienda WooCommerce"}
          </h2>
          <p className="mt-1.5 max-w-prose text-sm text-muted-foreground">
            Se comprueban antes de guardar: si la tienda las rechaza, te lo decimos aqui y no
            se guarda nada.
          </p>

          <div className="mt-4 space-y-4">
            <Field
              label="Direccion de la tienda"
              htmlFor="baseUrl"
              hint="La del sitio, sin /wp-admin ni nada detras. Ej: https://www.mitienda.com"
            >
              <Input
                id="baseUrl"
                name="baseUrl"
                inputMode="url"
                placeholder="https://www.mitienda.com"
                defaultValue={state.baseUrl ?? ""}
                required
              />
            </Field>

            <Field
              label="Clave de cliente"
              htmlFor="consumerKey"
              hint="Empieza por ck_"
            >
              <Input id="consumerKey" name="consumerKey" placeholder="ck_..." required />
            </Field>

            <Field
              label="Secreto"
              htmlFor="consumerSecret"
              hint="Empieza por cs_. No se vuelve a mostrar despues de guardarlo."
            >
              <Input
                id="consumerSecret"
                name="consumerSecret"
                type="password"
                placeholder="cs_..."
                required
              />
            </Field>
          </div>

          {state.error && (
            <div className="mt-4">
              <Alert variant="error">{state.error}</Alert>
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Button type="submit" disabled={conectando}>
              {conectando ? "Comprobando..." : "Conectar"}
            </Button>
            {tienda.conectada && (
              <Button type="button" variant="ghost" onClick={() => setCambiando(false)}>
                Cancelar
              </Button>
            )}
          </div>
        </form>
      )}

      <section className="rounded-xl border border-border bg-card p-4 sm:p-6">
        <h2 className="text-sm font-medium">Donde saco esas claves</h2>
        <ol className="mt-2 space-y-1.5 text-sm text-muted-foreground">
          <li>1. Entra a tu WordPress como administrador.</li>
          <li>2. WooCommerce → Ajustes → Avanzado → API REST.</li>
          <li>
            3. <span className="text-foreground">Anadir clave</span>, ponle un nombre como
            &ldquo;mezzi&rdquo; y elige permiso de <strong>Lectura</strong>.
          </li>
          <li>4. Copia la clave de cliente y el secreto: el secreto solo se ve una vez.</li>
        </ol>
        <p className="mt-3 flex items-start gap-1.5 text-xs text-subtle">
          <ExternalLink className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          Solo lectura: con eso basta para consultar productos y existencias, y es lo unico
          que le damos a mezzi. Una clave de escritura podria cambiar tu catalogo.
        </p>
      </section>
    </div>
  );
}
