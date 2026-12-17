"use client";

import { createContext, useContext } from "react";

import {
  addSiteDomainAction,
  createSiteProjectAction,
  deleteSiteProjectAction,
  loadSitePublicationAction,
  loadSiteUsageAction,
  publishSiteAction,
  removeSiteDomainAction,
  sendSiteMessageAction,
  uploadSiteVersionAction,
  createSiteFromZipAction,
  verifySiteDomainAction,
} from "@/lib/actions/sitios";
import { cargarFragmento, cargarProyecto, revivirSandbox } from "@/lib/sitios-cliente";

/**
 * De donde salen los datos de Sitios: las acciones de servidor (crear, pedir un
 * cambio, borrar, creditos) y las rutas que consulta el navegador (sondeo del
 * chat, archivos de una version, revivir el sandbox).
 *
 * Las pantallas de Nextly lo piden con {@link useFuenteSitios} en vez de
 * importar las funciones, para que la demo de desarrollo (/dev/sitios-demo)
 * las pinte con datos de prueba y sin backend. En la app no hay proveedor y se
 * usa {@link FUENTE_REAL}.
 */
export interface FuenteSitios {
  crearProyecto: typeof createSiteProjectAction;
  enviarMensaje: typeof sendSiteMessageAction;
  cargarUso: typeof loadSiteUsageAction;
  borrarProyecto: typeof deleteSiteProjectAction;
  cargarProyecto: typeof cargarProyecto;
  cargarFragmento: typeof cargarFragmento;
  revivirSandbox: typeof revivirSandbox;
  cargarPublicacion: typeof loadSitePublicationAction;
  publicar: typeof publishSiteAction;
  agregarDominio: typeof addSiteDomainAction;
  verificarDominio: typeof verifySiteDomainAction;
  quitarDominio: typeof removeSiteDomainAction;
  /** Subir un .zip como version. Opcional: la demo no lo tiene. */
  subirVersion?: typeof uploadSiteVersionAction;
  /** Crear un sitio desde un .zip. Opcional: la demo no lo tiene. */
  crearDesdeZip?: typeof createSiteFromZipAction;
}

export const FUENTE_REAL: FuenteSitios = {
  crearProyecto: (...a) => createSiteProjectAction(...a),
  enviarMensaje: (...a) => sendSiteMessageAction(...a),
  cargarUso: (...a) => loadSiteUsageAction(...a),
  borrarProyecto: (...a) => deleteSiteProjectAction(...a),
  cargarProyecto: (...a) => cargarProyecto(...a),
  cargarFragmento: (...a) => cargarFragmento(...a),
  revivirSandbox: (...a) => revivirSandbox(...a),
  cargarPublicacion: (...a) => loadSitePublicationAction(...a),
  publicar: (...a) => publishSiteAction(...a),
  agregarDominio: (...a) => addSiteDomainAction(...a),
  verificarDominio: (...a) => verifySiteDomainAction(...a),
  quitarDominio: (...a) => removeSiteDomainAction(...a),
  subirVersion: (...a) => uploadSiteVersionAction(...a),
  crearDesdeZip: (...a) => createSiteFromZipAction(...a),
};

const FuenteContext = createContext<FuenteSitios>(FUENTE_REAL);

export const FuenteSitiosProvider = FuenteContext.Provider;

export function useFuenteSitios() {
  return useContext(FuenteContext);
}
