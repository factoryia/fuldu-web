"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";

import {
  guardarFuenteAction,
  procesarPendientesAction,
  sincronizarAction,
  subirProfesiogramaAction,
} from "@/lib/actions/profesiogramas";
import { ESTADO_DE_VERSION, fechaCorta } from "@/lib/profesiogramas";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SelectNative } from "@/components/ui/select-native";
import { coincideOpcion } from "@/components/ui/select-con-busqueda";
import type { DocumentoDeProfesiograma, EstadoDeVersion, FuenteDeProfesiogramas } from "@/types";

/**
 * Direccion Medica: la conexion con la intranet, la sincronizacion, la
 * lectura de pendientes y la lista de profesiogramas con su estado. Lo que
 * esta "Por revisar" se abre y se valida contra el archivo antes de que la
 * auxiliar lo pueda consultar.
 */
export function DocumentosDeProfesiogramas({
  businessId,
  documentos,
  fuente,
}: {
  businessId: string;
  documentos: DocumentoDeProfesiograma[];
  fuente: FuenteDeProfesiogramas | null;
}) {
  const [aviso, setAviso] = useState<{ tipo: "success" | "error"; texto: string } | null>(null);
  const [busqueda, setBusqueda] = useState("");
  const [estado, setEstado] = useState<EstadoDeVersion | "" | "SIN">("");
  const [pendiente, start] = useTransition();

  const cuantos = useMemo(() => {
    const c: Record<string, number> = {};
    for (const d of documentos) c[d.estadoUltima ?? "SIN"] = (c[d.estadoUltima ?? "SIN"] ?? 0) + 1;
    return c;
  }, [documentos]);

  const filas = documentos.filter(
    (d) =>
      (!busqueda.trim() || coincideOpcion(d.empresa, busqueda)) &&
      (!estado || (d.estadoUltima ?? "SIN") === estado),
  );

  function correr(accion: () => Promise<{ ok: true; valor: string } | { ok: false; message: string }>) {
    setAviso(null);
    start(async () => {
      const r = await accion();
      setAviso(r.ok ? { tipo: "success", texto: r.valor } : { tipo: "error", texto: r.message });
    });
  }

  return (
    <div className="space-y-6">
      <Fuente businessId={businessId} fuente={fuente} />

      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          disabled={!fuente?.configurada || pendiente}
          onClick={() => correr(() => sincronizarAction(businessId))}
        >
          Sincronizar con la intranet
        </Button>
        <Button
          variant="outline"
          disabled={pendiente || !cuantos.PROCESSING}
          onClick={() =>
            correr(async () => {
              const r = await procesarPendientesAction(businessId, 5);
              return r.ok ? { ok: true, valor: `${r.valor} leídos con IA. Quedan para revisar.` } : r;
            })
          }
        >
          Leer 5 pendientes con IA
        </Button>
        {pendiente && <span className="text-sm text-muted-foreground">Trabajando…</span>}
      </div>
      {aviso && <Alert variant={aviso.tipo}>{aviso.texto}</Alert>}

      <SubirAMano businessId={businessId} />

      <section className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="mr-auto text-sm font-medium">Profesiogramas ({documentos.length})</h2>
          <Input
            type="search"
            aria-label="Buscar empresa"
            placeholder="Buscar empresa"
            className="w-56"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
          <SelectNative
            aria-label="Estado"
            className="w-48"
            value={estado}
            onChange={(e) => setEstado(e.target.value as EstadoDeVersion | "" | "SIN")}
          >
            <option value="">Todos los estados</option>
            {(Object.keys(ESTADO_DE_VERSION) as EstadoDeVersion[]).map((k) => (
              <option key={k} value={k}>
                {ESTADO_DE_VERSION[k].label} ({cuantos[k] ?? 0})
              </option>
            ))}
            <option value="SIN">Sin archivo ({cuantos.SIN ?? 0})</option>
          </SelectNative>
        </div>
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
              <tr>
                <th className="px-3 py-2 font-medium">Empresa</th>
                <th className="px-3 py-2 font-medium">Archivo</th>
                <th className="px-3 py-2 font-medium">Origen</th>
                <th className="px-3 py-2 font-medium">Estado</th>
                <th className="px-3 py-2 font-medium">Bajado</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              {filas.map((d) => {
                const e = d.estadoUltima ? ESTADO_DE_VERSION[d.estadoUltima] : null;
                return (
                  <tr key={d.id} className="border-t border-border">
                    <td className="px-3 py-2">
                      <span className="font-medium">{d.empresa}</span>
                      {!d.activoEnFuente && <span className="ml-2 text-xs text-destructive">inactivo en la intranet</span>}
                    </td>
                    <td className="px-3 py-2 text-xs text-muted-foreground">{d.archivo}</td>
                    <td className="px-3 py-2 text-xs">{d.origen === "MANUAL" ? "A mano" : "Intranet"}</td>
                    <td className="px-3 py-2">{e ? <Badge variant={e.variant}>{e.label}</Badge> : "—"}</td>
                    <td className="px-3 py-2 text-xs text-muted-foreground">{fechaCorta(d.ultimaCreada)}</td>
                    <td className="px-3 py-2 text-right">
                      {d.ultimaVersion && (
                        <Link
                          href={`/profesiogramas/versiones/${d.ultimaVersion}`}
                          className="text-sm font-medium underline underline-offset-4"
                        >
                          {d.estadoUltima === "REVIEW_REQUIRED" ? "Revisar" : "Ver"}
                        </Link>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filas.length === 0 && (
            <p className="px-4 py-8 text-center text-sm text-muted-foreground">
              {documentos.length === 0
                ? "Todavía no hay profesiogramas. Conecta la intranet y sincroniza, o sube uno a mano."
                : "Ninguno con ese filtro."}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}

function Fuente({ businessId, fuente }: { businessId: string; fuente: FuenteDeProfesiogramas | null }) {
  const [abierta, setAbierta] = useState(!fuente?.configurada);
  const [baseUrl, setBaseUrl] = useState(fuente?.baseUrl ?? "https://");
  const [usuario, setUsuario] = useState(fuente?.usuario ?? "");
  const [clave, setClave] = useState("");
  const [macro, setMacro] = useState(fuente?.macroProceso ?? "3");
  const [sub, setSub] = useState(fuente?.subdocumento ?? "14");
  const [habilitada, setHabilitada] = useState(fuente?.habilitada ?? true);
  const [estado, setEstado] = useState(fuente);
  const [error, setError] = useState<string | null>(null);
  const [guardando, start] = useTransition();

  function guardar(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    start(async () => {
      const r = await guardarFuenteAction(businessId, {
        baseUrl,
        usuario,
        clave,
        macroProceso: macro,
        subdocumento: sub,
        habilitada,
      });
      if (r.ok) {
        setEstado(r.valor);
        setClave("");
        setAbierta(false);
      } else setError(r.message);
    });
  }

  const ultima = estado?.ultima;
  return (
    <section className="space-y-3 rounded-xl border border-border bg-card p-4">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="mr-auto text-sm font-medium">Intranet de la empresa</h2>
        {estado?.configurada && (
          <Badge variant={estado.verificada ? "success" : "warning"}>
            {estado.verificada ? "Comprobada" : "Sin comprobar hace poco"}
          </Badge>
        )}
        <Button size="sm" variant="ghost" onClick={() => setAbierta(!abierta)}>
          {abierta ? "Cerrar" : "Cambiar conexión"}
        </Button>
      </div>
      {estado?.configurada ? (
        <p className="text-sm text-muted-foreground">
          {estado.baseUrl} · usuario {estado.usuario}
          {ultima && (
            <>
              {" "}
              · última sincronización {fechaCorta(ultima.terminada ?? ultima.iniciada)} ({ultima.resultado}
              {ultima.resumen ? `: ${ultima.resumen}` : ""})
            </>
          )}
        </p>
      ) : (
        <p className="text-sm text-muted-foreground">
          Sin conectar. Se lee la lista de Medicina Laboral → Registros → Profesiogramas y se bajan los archivos. Solo
          lectura: nunca cambia nada en la intranet.
        </p>
      )}
      {abierta && (
        <form onSubmit={guardar} className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 sm:col-span-2">
            <span className="block text-xs text-muted-foreground">Dirección de la intranet</span>
            <Input aria-label="Dirección de la intranet" value={baseUrl} onChange={(e) => setBaseUrl(e.target.value)} />
          </label>
          <label className="space-y-1">
            <span className="block text-xs text-muted-foreground">Usuario</span>
            <Input aria-label="Usuario de la intranet" value={usuario} autoComplete="off" onChange={(e) => setUsuario(e.target.value)} />
          </label>
          <label className="space-y-1">
            <span className="block text-xs text-muted-foreground">Clave</span>
            <Input
              aria-label="Clave de la intranet"
              type="password"
              autoComplete="new-password"
              placeholder={estado?.configurada ? "Déjala vacía para conservar la guardada" : ""}
              value={clave}
              onChange={(e) => setClave(e.target.value)}
            />
          </label>
          <label className="space-y-1">
            <span className="block text-xs text-muted-foreground">Proceso (Medicina Laboral)</span>
            <Input aria-label="Proceso" inputMode="numeric" value={macro} onChange={(e) => setMacro(e.target.value)} />
          </label>
          <label className="space-y-1">
            <span className="block text-xs text-muted-foreground">Tipo de documento (Profesiogramas)</span>
            <Input aria-label="Tipo de documento" inputMode="numeric" value={sub} onChange={(e) => setSub(e.target.value)} />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={habilitada} onChange={(e) => setHabilitada(e.target.checked)} />
            Sincronizar cada madrugada
          </label>
          <div className="flex items-center gap-2 sm:col-span-2">
            <Button type="submit" loading={guardando}>
              Guardar conexión
            </Button>
            <span className="text-xs text-muted-foreground">La clave se guarda cifrada y no se vuelve a mostrar.</span>
          </div>
          {error && (
            <div className="sm:col-span-2">
              <Alert variant="error">{error}</Alert>
            </div>
          )}
        </form>
      )}
    </section>
  );
}

function SubirAMano({ businessId }: { businessId: string }) {
  const [error, setError] = useState<string | null>(null);
  const [listo, setListo] = useState<string | null>(null);
  const [subiendo, start] = useTransition();

  function subir(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const datos = new FormData(form);
    setError(null);
    setListo(null);
    start(async () => {
      const r = await subirProfesiogramaAction(businessId, datos);
      if (r.ok) {
        setListo("Subido. Queda «Por leer»: usa «Leer pendientes» o ábrelo para leerlo.");
        form.reset();
      } else setError(r.message);
    });
  }

  return (
    <details className="rounded-xl border border-border p-4">
      <summary className="cursor-pointer text-sm font-medium">Subir un profesiograma a mano (piloto)</summary>
      <form onSubmit={subir} className="mt-3 flex flex-wrap items-end gap-2">
        <Input name="empresa" aria-label="Empresa del profesiograma" placeholder="Empresa" className="w-64" />
        <input
          name="file"
          type="file"
          aria-label="Archivo del profesiograma"
          accept=".xlsx,.xls,.docx,.pdf"
          className="text-sm"
        />
        <Button type="submit" size="sm" loading={subiendo}>
          Subir
        </Button>
      </form>
      <p className="mt-2 text-xs text-muted-foreground">
        Queda marcado como cargado a mano: no se comprueba contra la intranet.
      </p>
      {error && <Alert variant="error">{error}</Alert>}
      {listo && <Alert variant="success">{listo}</Alert>}
    </details>
  );
}
