"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Boxes } from "lucide-react";

import {
  agregarVarianteLuciaAction,
  candidatasDelGrupoLuciaAction,
  gruposDeVariantesLuciaAction,
  repartirVariantesLuciaAction,
  revisarAgregadoLuciaAction,
  revisarRepartoLuciaAction,
} from "@/lib/actions/catalogo-lucia";
import { nuevaClave } from "@/lib/conciliacion-lucia";
import { formatCop } from "@/lib/format";
import {
  TIPOS_DE_ATRIBUTO,
  agregadoDesde,
  etiquetaDeVariante,
  existenciasEnLinea,
  repartosDesde,
  type AccionDeVariante,
  type Agregado,
  type CandidataDelGrupo,
  type GrupoConEstado,
  type MiembroConEstado,
  type Reparto,
  type RevisionDeAgregado,
  type RevisionDeReparto,
  type TipoDeAtributo,
} from "@/lib/variantes-lucia";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { SelectNative } from "@/components/ui/select-native";
import {
  InsigniaDeEstado,
  LoQueDiceLaRevision,
  Motivo,
} from "@/components/productos/lucia/revision-de-conciliacion";

/**
 * Repartir las unidades que quedaron en un generico separado: cuantas de cada
 * ubicacion pasan a cada variante. Solo a la misma ubicacion, con su
 * movimiento; lo que nadie asigna se queda en el generico.
 */
export function RepartirUnidades({
  businessId,
  generico,
  variantes,
  onHecho,
  onCerrar,
}: {
  businessId: string;
  generico: MiembroConEstado;
  variantes: MiembroConEstado[];
  onHecho: (mensaje: string) => void;
  onCerrar: () => void;
}) {
  const [cantidades, setCantidades] = useState<Record<string, string>>({});
  const [revision, setRevision] = useState<{ datos: RevisionDeReparto; repartos: Reparto[]; clave: string } | null>(
    null,
  );
  const [motivo, setMotivo] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [revisando, startRevision] = useTransition();
  const [confirmando, startConfirmacion] = useTransition();
  const trabajando = revisando || confirmando;
  const ubicaciones = generico.existencias.filter((e) => e.unidades > 0);

  function revisar() {
    const repartos = repartosDesde(cantidades);
    startRevision(async () => {
      setError(null);
      setRevision(null);
      const r = await revisarRepartoLuciaAction(businessId, generico.producto.id, repartos);
      if (!r.ok) {
        setError(r.message);
        return;
      }
      setRevision({ datos: r.valor, repartos, clave: nuevaClave() });
    });
  }

  function confirmar() {
    if (!revision) return;
    const { datos, repartos, clave } = revision;
    startConfirmacion(async () => {
      setError(null);
      const r = await repartirVariantesLuciaAction(businessId, {
        generico: generico.producto.id,
        repartos,
        huella: datos.huella,
        motivo,
        clave,
      });
      if (!r.ok) {
        setError(r.message);
        setRevision(null);
        return;
      }
      onHecho(r.valor.escritura === "YA_HECHA" ? "Ese reparto ya estaba hecho." : r.valor.operacion.resumen.join(" "));
    });
  }

  return (
    <div className="space-y-3 rounded-md border border-border bg-background p-3 text-xs">
      <p className="text-muted-foreground">
        Escribe cuantas unidades de cada ubicacion son de cada variante (por un conteo o una revision fisica). Pasan a la
        misma ubicacion, con su movimiento. Lo que no asignes se queda en el generico.
      </p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[28rem] border-collapse">
          <thead>
            <tr className="border-b border-border text-left">
              <th className="py-1 pr-2 font-medium">Ubicacion (hay)</th>
              {variantes.map((v) => (
                <th key={v.producto.id} className="py-1 pr-2 font-medium">
                  {etiquetaDeVariante(v.atributos, v.producto.titulo)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ubicaciones.map((u) => (
              <tr key={u.ubicacion} className="border-b border-border/60">
                <td className="py-1 pr-2">
                  {u.nombre} ({u.unidades.toLocaleString("es-CO")})
                </td>
                {variantes.map((v) => {
                  const clave = `${u.ubicacion}|${v.producto.id}`;
                  return (
                    <td key={clave} className="py-1 pr-2">
                      <Input
                        type="number"
                        min={0}
                        max={u.unidades}
                        inputMode="numeric"
                        aria-label={`${u.nombre}: unidades para ${etiquetaDeVariante(v.atributos, v.producto.titulo)}`}
                        className="h-8 w-20"
                        value={cantidades[clave] ?? ""}
                        disabled={trabajando}
                        onChange={(e) => {
                          setRevision(null);
                          setCantidades((c) => ({ ...c, [clave]: e.target.value }));
                        }}
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={revisar} disabled={trabajando || repartosDesde(cantidades).length === 0}>
          {revisando ? "Revisando..." : "Revisar el reparto"}
        </Button>
        <Button size="sm" variant="ghost" onClick={onCerrar} disabled={trabajando}>
          Cerrar
        </Button>
      </div>
      {error && <Alert variant="error">{error}</Alert>}
      {revision && (
        <div className="space-y-2 rounded-md bg-muted p-2">
          <p>
            Pasan {revision.datos.pasan.toLocaleString("es-CO")} unidades
            {revision.datos.quedanEnElGenerico.length > 0
              ? `; se quedan en el generico: ${existenciasEnLinea(revision.datos.quedanEnElGenerico)}`
              : "; el generico queda sin unidades"}
            .
          </p>
          <LoQueDiceLaRevision bloqueos={revision.datos.bloqueos} avisos={revision.datos.avisos} />
          {revision.datos.bloqueos.length === 0 && (
            <>
              <Motivo valor={motivo} onChange={setMotivo} disabled={trabajando} />
              <Button size="sm" onClick={confirmar} disabled={trabajando}>
                {confirmando ? "Repartiendo..." : "Repartir unidades"}
              </Button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

/** El tipo con que el grupo ya nombra sus variantes ("Tono" es TONO); TONO si no se sabe. */
function tipoDelGrupo(grupo: GrupoConEstado): TipoDeAtributo {
  const sin = (s: string) =>
    s
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .trim();
  const nombre = grupo.variantes.flatMap((v) => v.atributos).map((a) => sin(a.nombre))[0];
  const tipo = (Object.keys(TIPOS_DE_ATRIBUTO) as TipoDeAtributo[]).find(
    (t) => t !== "OTRO" && sin(TIPOS_DE_ATRIBUTO[t]) === nombre,
  );
  return tipo ?? (nombre ? "OTRO" : "TONO");
}

function claveDe(c: CandidataDelGrupo) {
  return `${c.referencia.empresa}:${c.referencia.luciaId}`;
}

/**
 * Agregar una variante a un grupo que ya existe (Lucia trae un tono o una talla
 * nueva): la referencia de Lucia (sugerida o por su id), su atributo y si se
 * crea o se asocia el producto que ya es esa referencia. El backend revisa y
 * se confirma con su huella; las variantes que ya estan no cambian.
 */
export function AgregarVariante({
  businessId,
  grupo,
  candidatas,
  puedeCrear,
  onHecho,
  onCerrar,
}: {
  businessId: string;
  grupo: GrupoConEstado;
  candidatas: CandidataDelGrupo[];
  puedeCrear: boolean;
  onHecho: (mensaje: string) => void;
  onCerrar: () => void;
}) {
  const primera = candidatas[0] ?? null;
  const nombreDelGrupo = grupo.variantes.flatMap((v) => v.atributos)[0]?.nombre ?? "";
  const [elegida, setElegida] = useState<string>(primera ? claveDe(primera) : "otra");
  const [empresa, setEmpresa] = useState(
    primera?.referencia.empresa ?? grupo.variantes.find((v) => v.vinculo)?.vinculo?.empresa ?? "",
  );
  const [luciaId, setLuciaId] = useState(primera ? String(primera.referencia.luciaId) : "");
  const [accion, setAccion] = useState<AccionDeVariante>(
    primera?.asociable || !puedeCrear ? "ASOCIAR" : "CREAR",
  );
  const [producto, setProducto] = useState<string | null>(primera?.asociable?.candidato.productId ?? null);
  const [tipo, setTipo] = useState<TipoDeAtributo>(primera?.tipo ?? tipoDelGrupo(grupo));
  const [nombre, setNombre] = useState(nombreDelGrupo);
  const [valor, setValor] = useState(primera?.valor ?? "");
  const [publicar, setPublicar] = useState(true);
  const [revision, setRevision] = useState<{ datos: RevisionDeAgregado; agregado: Agregado; clave: string } | null>(
    null,
  );
  const [motivo, setMotivo] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [revisando, startRevision] = useTransition();
  const [confirmando, startConfirmacion] = useTransition();
  const trabajando = revisando || confirmando;

  function cambio() {
    setRevision(null);
    setError(null);
  }

  function elegir(c: CandidataDelGrupo | null) {
    cambio();
    if (!c) {
      setElegida("otra");
      setLuciaId("");
      setValor("");
      setProducto(null);
      setAccion(puedeCrear ? "CREAR" : "ASOCIAR");
      return;
    }
    setElegida(claveDe(c));
    setEmpresa(c.referencia.empresa);
    setLuciaId(String(c.referencia.luciaId));
    setTipo(c.tipo);
    setValor(c.valor);
    setProducto(c.asociable?.candidato.productId ?? null);
    setAccion(c.asociable || !puedeCrear ? "ASOCIAR" : "CREAR");
  }

  function revisar() {
    const id = Number.parseInt(luciaId, 10);
    if (!Number.isSafeInteger(id) || id <= 0) {
      setError("Escribe el id de Lucia de la referencia.");
      return;
    }
    const agregado = agregadoDesde(
      grupo.grupo,
      { empresa, luciaId: id, accion, producto: accion === "ASOCIAR" ? producto : null, tipo, nombre, valor },
      publicar,
    );
    startRevision(async () => {
      cambio();
      const r = await revisarAgregadoLuciaAction(businessId, agregado);
      if (!r.ok) {
        setError(r.message);
        return;
      }
      setRevision({ datos: r.valor, agregado, clave: nuevaClave() });
    });
  }

  function confirmar() {
    if (!revision) return;
    const { datos, agregado, clave } = revision;
    startConfirmacion(async () => {
      setError(null);
      const r = await agregarVarianteLuciaAction(businessId, { agregado, huella: datos.huella, motivo, clave });
      if (!r.ok) {
        setError(r.message);
        setRevision(null);
        return;
      }
      onHecho(r.valor.escritura === "YA_HECHA" ? "Esa variante ya estaba agregada." : r.valor.operacion.resumen.join(" "));
    });
  }

  const datos = revision?.datos ?? null;
  const v = datos?.variante ?? null;
  return (
    <div className="space-y-3 rounded-md border border-border bg-background p-3 text-xs">
      <p className="text-muted-foreground">
        Una referencia nueva de Lucia entra como otra variante de este grupo, con su codigo y su vinculo. Las variantes
        que ya estan no cambian y no se mueve ninguna unidad. Nada se agrega solo: revisa y confirma.
      </p>
      <fieldset className="space-y-1">
        <legend className="font-medium">Referencia de Lucia</legend>
        {candidatas.length === 0 && (
          <p className="text-muted-foreground">
            No hay referencias sin vincular que parezcan otra variante de este grupo. Escribe su id de Lucia.
          </p>
        )}
        {candidatas.map((c) => (
          <label key={claveDe(c)} className="flex items-start gap-2">
            <input
              type="radio"
              name={`agregar-${grupo.grupo}`}
              checked={elegida === claveDe(c)}
              disabled={trabajando}
              onChange={() => elegir(c)}
            />
            <span>
              {c.referencia.nombre}{" "}
              <span className="font-mono text-muted-foreground">
                {c.referencia.codigo ?? "(sin codigo)"} · {c.referencia.luciaId}
              </span>
              {c.asociable && (
                <span className="text-muted-foreground"> · ya existe en mezzi: {c.asociable.candidato.titulo}</span>
              )}
            </span>
          </label>
        ))}
        {candidatas.length > 0 && (
          <label className="flex items-center gap-2">
            <input
              type="radio"
              name={`agregar-${grupo.grupo}`}
              checked={elegida === "otra"}
              disabled={trabajando}
              onChange={() => elegir(null)}
            />
            Otra referencia, por su id de Lucia
          </label>
        )}
        {elegida === "otra" && (
          <div className="flex flex-wrap gap-2">
            <Input
              aria-label="Empresa de Lucia"
              placeholder="Empresa"
              className="h-8 w-24"
              value={empresa}
              disabled={trabajando}
              onChange={(e) => {
                cambio();
                setEmpresa(e.target.value);
              }}
            />
            <Input
              aria-label="Id de Lucia"
              placeholder="Id de Lucia"
              inputMode="numeric"
              className="h-8 w-32"
              value={luciaId}
              disabled={trabajando}
              onChange={(e) => {
                cambio();
                setLuciaId(e.target.value);
              }}
            />
          </div>
        )}
      </fieldset>
      <fieldset className="flex flex-wrap items-center gap-2">
        <SelectNative
          aria-label="Crear o asociar"
          className="h-8 w-auto"
          value={accion}
          disabled={trabajando}
          onChange={(e) => {
            cambio();
            setAccion(e.target.value as AccionDeVariante);
          }}
        >
          <option value="CREAR" disabled={!puedeCrear}>
            Crear la variante
          </option>
          <option value="ASOCIAR">Asociar el producto que ya es esa referencia</option>
        </SelectNative>
        <SelectNative
          aria-label="Tipo de atributo"
          className="h-8 w-auto"
          value={tipo}
          disabled={trabajando}
          onChange={(e) => {
            cambio();
            setTipo(e.target.value as TipoDeAtributo);
          }}
        >
          {(Object.keys(TIPOS_DE_ATRIBUTO) as TipoDeAtributo[]).map((t) => (
            <option key={t} value={t}>
              {TIPOS_DE_ATRIBUTO[t]}
            </option>
          ))}
        </SelectNative>
        {tipo === "OTRO" && (
          <Input
            aria-label="Nombre del atributo"
            placeholder="Nombre del atributo"
            className="h-8 w-36"
            value={nombre}
            disabled={trabajando}
            onChange={(e) => {
              cambio();
              setNombre(e.target.value);
            }}
          />
        )}
        <Input
          aria-label="Valor de la variante"
          placeholder="04, M, 50 ml..."
          className="h-8 w-32"
          value={valor}
          disabled={trabajando}
          onChange={(e) => {
            cambio();
            setValor(e.target.value);
          }}
        />
        {accion === "CREAR" && (
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={publicar}
              disabled={trabajando}
              onChange={(e) => {
                cambio();
                setPublicar(e.target.checked);
              }}
            />
            Publicarla (solo si su codigo de Lucia es valido; sale agotada hasta que se cargue su stock)
          </label>
        )}
      </fieldset>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={revisar} disabled={trabajando || !valor.trim() || !luciaId.trim()}>
          {revisando ? "Revisando..." : "Revisar la variante"}
        </Button>
        <Button size="sm" variant="ghost" onClick={onCerrar} disabled={trabajando}>
          Cerrar
        </Button>
      </div>
      {error && <Alert variant="error">{error}</Alert>}
      {datos && v && (
        <div className="space-y-2 rounded-md bg-muted p-2">
          <p>
            {v.accion === "CREAR" ? "Nueva" : "Asociada"}: {v.atributo.nombre} {v.atributo.valor} ·{" "}
            {v.productId ? (
              <Link href={`/admin/productos/${v.productId}`} target="_blank" className="underline">
                {v.titulo}
              </Link>
            ) : (
              v.titulo
            )}{" "}
            <span className="font-mono text-muted-foreground">
              {v.sku} · {v.codigo ?? "(sin codigo)"} · {v.luciaId}
            </span>{" "}
            {v.precioCentavos !== null && formatCop(v.precioCentavos)} <InsigniaDeEstado estado={v.estado} />{" "}
            <Badge variant={v.publicada ? "success" : "neutral"}>
              {v.publicada ? "Sale a la venta" : "Queda sin publicar"}
            </Badge>
          </p>
          {v.avisos.map((a) => (
            <p key={a} className="text-muted-foreground">
              {a}
            </p>
          ))}
          <LoQueDiceLaRevision bloqueos={datos.bloqueos} avisos={datos.avisos} intacto={datos.intacto} />
          {datos.bloqueos.length === 0 && (
            <>
              <Motivo valor={motivo} onChange={setMotivo} disabled={trabajando} />
              <Button size="sm" onClick={confirmar} disabled={trabajando}>
                {confirmando ? "Agregando..." : "Agregar al grupo"}
              </Button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function Miembro({ m }: { m: MiembroConEstado }) {
  return (
    <tr className="border-b border-border/60 align-top text-xs">
      <td className="py-1 pr-2 font-medium">{etiquetaDeVariante(m.atributos, m.producto.titulo)}</td>
      <td className="py-1 pr-2">
        <Link href={`/admin/productos/${m.producto.id}`} target="_blank" className="underline">
          {m.producto.titulo}
        </Link>{" "}
        <span className="font-mono text-muted-foreground">{m.producto.sku}</span>
      </td>
      <td className="py-1 pr-2">
        {m.vinculo ? (
          <span className="font-mono">
            {m.vinculo.codigo ?? "(sin codigo)"} · {m.vinculo.luciaId}
          </span>
        ) : (
          <span className="text-muted-foreground">Sin vinculo</span>
        )}
        <div className="mt-0.5">
          <InsigniaDeEstado estado={m.estado} />
        </div>
      </td>
      <td className="py-1 pr-2">
        {m.unidades.toLocaleString("es-CO")}
        {m.existencias.length > 0 && <p className="text-muted-foreground">{existenciasEnLinea(m.existencias)}</p>}
      </td>
      <td className="py-1 pr-2">
        <Badge variant={m.seOfrece ? "success" : "neutral"}>{m.seOfrece ? "Se vende" : "No se ofrece"}</Badge>
      </td>
    </tr>
  );
}

/**
 * Los grupos de variantes del negocio (de la V202 o de una separacion): cada
 * variante con su identificacion en Lucia, sus unidades por ubicacion y si se
 * vende; el generico separado con las unidades que le quedan por repartir; y
 * agregar otra variante cuando Lucia trae un tono o una talla nueva.
 */
export function GruposDeVariantes({
  businessId,
  inicial,
  puedeRepartir,
  puedeAgregar = false,
  puedeCrear = false,
}: {
  businessId: string;
  inicial: GrupoConEstado[];
  puedeRepartir: boolean;
  /** PUT_PRODUCTOS: agregar una variante al grupo (asociando un producto que ya existe). */
  puedeAgregar?: boolean;
  /** POST_PRODUCTOS: crearla. */
  puedeCrear?: boolean;
}) {
  const [grupos, setGrupos] = useState(inicial);
  const [repartiendo, setRepartiendo] = useState<string | null>(null);
  const [agregando, setAgregando] = useState<{ grupo: string; candidatas: CandidataDelGrupo[] } | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [buscando, startBusqueda] = useTransition();
  const [, startCarga] = useTransition();

  function abrirAgregar(grupo: string) {
    setError(null);
    startBusqueda(async () => {
      const r = await candidatasDelGrupoLuciaAction(businessId, grupo);
      if (!r.ok) setError(r.message);
      setAgregando({ grupo, candidatas: r.ok ? r.valor : [] });
    });
  }

  function recargar(mensaje: string) {
    setAviso(mensaje);
    setRepartiendo(null);
    setAgregando(null);
    startCarga(async () => {
      const r = await gruposDeVariantesLuciaAction(businessId);
      if (r.ok) setGrupos(r.valor);
      else setError(r.message);
    });
  }

  if (grupos.length === 0 && !aviso) return null;
  const pendientes = grupos.reduce((n, g) => n + g.unidadesPendientes, 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Boxes className="size-4" aria-hidden />
          Grupos de variantes
        </CardTitle>
        <CardDescription>
          {grupos.length.toLocaleString("es-CO")} productos con variantes. Cada variante se vende por separado, con su
          codigo de Lucia y su inventario por ubicacion.
          {pendientes > 0
            ? ` ${pendientes.toLocaleString("es-CO")} unidades siguen en genericos retirados: repartelas cuando sepas de que variante son.`
            : ""}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {aviso && <Alert variant="success">{aviso}</Alert>}
        {error && <Alert variant="error">{error}</Alert>}
        {grupos.map((g) => (
          <section key={g.grupo} className="space-y-2 rounded-lg border border-border p-3">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="font-mono text-xs">{g.grupo}</span>
              <Badge variant="neutral">{g.variantes.length} variantes</Badge>
              {g.sinIdentificacion > 0 && (
                <Badge variant="warning">{g.sinIdentificacion} sin identificacion valida en Lucia</Badge>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[34rem] border-collapse">
                <thead>
                  <tr className="border-b border-border text-left text-xs">
                    <th className="py-1 pr-2 font-medium">Variante</th>
                    <th className="py-1 pr-2 font-medium">Producto</th>
                    <th className="py-1 pr-2 font-medium">Lucia</th>
                    <th className="py-1 pr-2 font-medium">Unidades</th>
                    <th className="py-1 pr-2 font-medium">Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {g.variantes.map((m) => (
                    <Miembro key={m.producto.id} m={m} />
                  ))}
                </tbody>
              </table>
            </div>
            {puedeAgregar &&
              (agregando?.grupo === g.grupo ? (
                <AgregarVariante
                  businessId={businessId}
                  grupo={g}
                  candidatas={agregando.candidatas}
                  puedeCrear={puedeCrear}
                  onHecho={recargar}
                  onCerrar={() => setAgregando(null)}
                />
              ) : (
                <Button size="sm" variant="outline" disabled={buscando} onClick={() => abrirAgregar(g.grupo)}>
                  Agregar variante
                </Button>
              ))}
            {g.genericos
              .filter((x) => x.unidades > 0)
              .map((x) => (
                <div key={x.producto.id} className="space-y-2 text-xs">
                  <p>
                    Generico retirado{" "}
                    <Link href={`/admin/productos/${x.producto.id}`} target="_blank" className="underline">
                      {x.producto.titulo}
                    </Link>
                    : {x.unidades.toLocaleString("es-CO")} unidades pendientes ({existenciasEnLinea(x.existencias)}).
                  </p>
                  {puedeRepartir &&
                    (repartiendo === x.producto.id ? (
                      <RepartirUnidades
                        businessId={businessId}
                        generico={x}
                        variantes={g.variantes}
                        onHecho={recargar}
                        onCerrar={() => setRepartiendo(null)}
                      />
                    ) : (
                      <Button size="sm" variant="outline" onClick={() => setRepartiendo(x.producto.id)}>
                        Repartir unidades
                      </Button>
                    ))}
                </div>
              ))}
          </section>
        ))}
      </CardContent>
    </Card>
  );
}
