"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";

import { confirmar } from "@/lib/confirmar";
import {
  ACCIONES_DE_SEDE,
  type AccionesDeSede,
} from "@/lib/acciones-de-abastecimiento";
import {
  borrarBorrador,
  claveDelBorrador,
  conBorrador,
  guardarBorrador,
  leerBorrador,
} from "@/lib/borrador-del-conteo";
import {
  armarPedido,
  avanceDelConteo,
  cambiosDeLaSede,
  cantidadPedida,
  conAtencion,
  conFueraDeFecha,
  conConteo,
  datosViejos,
  edicionesIniciales,
  faltaContar,
  revisar,
  seCuentaAMano,
  type Edicion,
  type Ediciones,
} from "@/lib/pedido-de-abastecimiento";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import type {
  FrecuenciaFueraDeFecha,
  InsumoDelMaestro,
  MetodoDelSugerido,
  PedidoDeAbastecimiento,
  PedidoSugerido,
  SedePos,
} from "@/types";
import { fechaLarga, modalidadDe } from "./comunes";
import { ConteoDeInsumos } from "./conteo-de-insumos";
import { PasosDelPedido, type PasoDelPedido } from "./pasos-del-pedido";
import { InsumosConAtencion } from "./insumos-con-atencion";
import { InsumosListos } from "./insumos-listos";
import { OpcionesDelPedido } from "./opciones-del-pedido";
import { ResumenDelPedido } from "./resumen-del-pedido";

/**
 * El pedido de una sede, para revisar y confirmar (rediseño del 12 de
 * noviembre de 2026, mockup 2): arriba solo lo que necesita atencion, con su
 * razon de un toque; lo demas, que ya viene con lo sugerido, plegado como
 * "listo"; y a la derecha el resumen con Confirmar, bloqueado hasta resolver
 * lo pendiente.
 *
 * Las reglas no cambian (Al Carbon, 23 y 24 de octubre de 2026): cada insumo
 * trae lo que SUGIERE el sistema y lo que la sede PIDE, que arranca en lo
 * sugerido. Lo que pasa de su maximo, se aleja de lo sugerido o queda bajo su
 * minimo se justifica; sin justificar no se envia, y el servidor lo vuelve a
 * exigir. El pedido llega a Control, donde compras lo aprueba o lo devuelve.
 */
export function AbastecimientoDeSede({
  businessId,
  sedes,
  sedeInicial,
  inicial,
  errorInicial = null,
  acciones = ACCIONES_DE_SEDE,
  frecuencias = [],
  secciones = {},
}: {
  businessId: string;
  sedes: SedePos[];
  sedeInicial: string;
  inicial: PedidoSugerido | null;
  errorInicial?: string | null;
  acciones?: AccionesDeSede;
  /** Los insumos por frecuencia del maestro, para el calendario (11 nov 2026). */
  frecuencias?: InsumoDelMaestro[];
  /** La seccion del maestro de cada insumo, por su referencia: agrupa el conteo. */
  secciones?: Record<string, string>;
}) {
  const [sede, setSede] = useState(sedeInicial);
  const [fecha, setFecha] = useState("");
  const [metodo, setMetodo] = useState<MetodoDelSugerido>(
    inicial?.metodo ?? "semana-anterior",
  );
  const [delServidor, setPedido] = useState<PedidoSugerido | null>(inicial);
  // ABA-18: los de frecuencia que la sede decidio pedir antes de su fecha.
  const [agregados, setAgregados] = useState<string[]>([]);
  const pedido = useMemo(
    () => (delServidor ? conFueraDeFecha(delServidor, agregados) : null),
    [delServidor, agregados],
  );
  const [ediciones, setEdiciones] = useState<Ediciones>(() =>
    inicial ? edicionesIniciales(inicial) : {},
  );
  /**
   * Los insumos que estan arriba, en "necesitan tu atencion". No se recalcula
   * con cada tecla: un insumo cambiaria de sitio mientras se escribe su
   * cantidad y el campo perderia el foco. Se reubican al salir del campo o al
   * decidir con un boton.
   */
  const [arriba, setArriba] = useState<string[]>(() =>
    inicial ? conAtencion(inicial, edicionesIniciales(inicial)) : [],
  );
  // Con insumos que se cuentan a mano, el pedido arranca contando (mockup 1).
  const [paso, setPaso] = useState<PasoDelPedido>(() =>
    inicial?.insumos.some(seCuentaAMano) ? "contar" : "revisar",
  );
  // Cuantos conteos se recuperaron de este equipo al abrir el pedido.
  const [recuperados, setRecuperados] = useState(0);
  const [nota, setNota] = useState("");
  // N-05: un refuerzo fuera del ciclo; no choca con el pedido ordinario del dia.
  const [extraordinario, setExtraordinario] = useState(false);
  const [error, setError] = useState<string | null>(errorInicial);
  const [enviado, setEnviado] = useState<PedidoDeAbastecimiento | null>(null);
  const [errorAlEnviar, setErrorAlEnviar] = useState<string | null>(null);
  const [cargando, startCargar] = useTransition();
  const [enviando, startEnviar] = useTransition();

  /**
   * Lo contado se guarda en este equipo: al abrir el pedido (o cambiar de sede
   * o de dia) vuelve lo que ya se habia contado. Va en un efecto porque el
   * servidor no ve el almacenamiento del navegador.
   */
  useEffect(() => {
    if (!delServidor) return;
    let vivo = true;
    void Promise.resolve().then(() => {
      if (!vivo) return;
      const contados = leerBorrador(claveDelBorrador(businessId, delServidor));
      const r = conBorrador(delServidor, edicionesIniciales(delServidor), contados);
      setRecuperados(r.recuperados);
      if (r.recuperados === 0) return;
      setEdiciones(r.ediciones);
      setArriba(conAtencion(delServidor, r.ediciones));
    });
    return () => {
      vivo = false;
    };
  }, [businessId, delServidor]);

  const revision = useMemo(
    () => (pedido ? revisar(pedido, ediciones) : null),
    [pedido, ediciones],
  );
  const cambios = useMemo(
    () => (pedido ? cambiosDeLaSede(pedido, ediciones) : 0),
    [pedido, ediciones],
  );

  // C-02: los manuales piden escribir lo que hay antes de confirmar.
  const sinContar = useMemo(
    () =>
      (pedido?.insumos ?? []).filter(
        (i) =>
          modalidadDe(i) === "MANUAL" &&
          !(ediciones[i.productRef]?.contado ?? "").trim(),
      ).length,
    [pedido, ediciones],
  );

  const viejo = pedido ? datosViejos(pedido) : null;

  function cargar(
    nuevaSede: string,
    nuevaFecha: string,
    nuevoMetodo: MetodoDelSugerido = metodo,
  ) {
    setEnviado(null);
    setErrorAlEnviar(null);
    startCargar(async () => {
      setError(null);
      const r = await acciones.pedidoSugerido(
        businessId,
        nuevaSede,
        nuevaFecha,
        nuevoMetodo,
      );
      if (r.ok) {
        const iniciales = edicionesIniciales(r.datos);
        setPedido(r.datos);
        setAgregados([]);
        setEdiciones(iniciales);
        setArriba(conAtencion(r.datos, iniciales));
        setPaso(r.datos.insumos.some(seCuentaAMano) ? "contar" : "revisar");
      } else {
        setPedido(null);
        setAgregados([]);
        setEdiciones({});
        setArriba([]);
        setError(r.message);
      }
    });
  }

  function editar(ref: string, parcial: Partial<Edicion>, mover = false) {
    const antes = ediciones[ref] ?? { cantidad: "", justificacion: "" };
    const despues = { ...antes, ...parcial };
    // C-02: al contar un insumo manual, lo que se pide sigue a lo sugerido,
    // salvo que la sede ya haya escrito otra cantidad.
    const original = pedido?.insumos.find((i) => i.productRef === ref);
    if (
      original &&
      parcial.contado !== undefined &&
      modalidadDe(original) === "MANUAL"
    ) {
      // Sin contar no hay sugerido: lo que escribio antes de contar no cuenta como "tocado".
      const sinContarAntes = faltaContar(original, antes);
      const sugeridoAntes = conConteo(original, antes).sugerido;
      const tocada =
        !sinContarAntes &&
        antes.cantidad.trim() !== "" &&
        Number(antes.cantidad.replace(",", ".")) !== sugeridoAntes;
      if (!tocada) {
        const nuevo = conConteo(original, despues).sugerido;
        despues.cantidad = nuevo > 0 ? String(nuevo).replace(".", ",") : "";
      }
    }
    const siguientes = { ...ediciones, [ref]: despues };
    setEdiciones(siguientes);
    if (parcial.contado !== undefined && delServidor)
      guardarBorrador(claveDelBorrador(businessId, delServidor), siguientes);
    if (mover) reubicar(siguientes);
  }

  /**
   * Al salir de un campo o decidir con un boton: lo que ahora pide atencion
   * sube y lo que ya no, baja. Lo pedido antes de su fecha que quedo en cero
   * sale del pedido: no hay nada que pedir de el esta semana.
   */
  function reubicar(con: Ediciones = ediciones) {
    if (!delServidor) return;
    const quedan = agregados.filter((r) => cantidadPedida(con[r]) !== 0);
    if (quedan.length !== agregados.length) setAgregados(quedan);
    setArriba(conAtencion(conFueraDeFecha(delServidor, quedan), con));
  }

  /** ABA-18: la sede pide antes de su fecha un insumo por frecuencia. */
  function pedirAntes(f: FrecuenciaFueraDeFecha) {
    if (!delServidor || agregados.includes(f.productRef)) return;
    const con = [...agregados, f.productRef];
    const siguientes = {
      ...ediciones,
      [f.productRef]: {
        cantidad: String(Math.max(1, f.cantidadPorEntrega)).replace(".", ","),
        justificacion: "",
      },
    };
    setAgregados(con);
    setEdiciones(siguientes);
    setArriba(conAtencion(conFueraDeFecha(delServidor, con), siguientes));
  }

  async function enviar() {
    if (!pedido || !revision) return;
    if (
      viejo &&
      !(await confirmar({
        titulo: "¿Enviar el pedido igual?",
        detalle: `Los datos del POS son del ${fechaLarga(viejo)}, no de hoy.`,
        accion: "Enviar igual",
      }))
    ) {
      return;
    }
    startEnviar(async () => {
      setError(null);
      setErrorAlEnviar(null);
      const r = await acciones.enviarPedido(
        businessId,
        armarPedido(pedido, ediciones, nota, extraordinario),
      );
      if (r.ok) {
        setEnviado(r.datos);
        // Enviado el pedido, el borrador del conteo ya no hace falta.
        if (delServidor) borrarBorrador(claveDelBorrador(businessId, delServidor));
      } else setErrorAlEnviar(r.message);
    });
  }

  const puedeEnviar =
    !!revision &&
    !enviando &&
    !enviado &&
    revision.pedidos > 0 &&
    revision.faltanJustificar.length === 0 &&
    revision.sinContar.length === 0 &&
    revision.invalidos.length === 0;

  const aContar = (pedido?.insumos ?? []).filter(seCuentaAMano);
  const conteo = avanceDelConteo(pedido?.insumos ?? [], ediciones);
  const contando = paso === "contar" && aContar.length > 0 && !enviado;

  function irA(nuevo: PasoDelPedido) {
    // Lo contado cambia lo sugerido: al pasar a revisar, cada insumo va a su sitio.
    if (nuevo === "revisar") reubicar();
    setPaso(nuevo);
    if (typeof window !== "undefined") window.scrollTo({ top: 0 });
  }

  const enAtencion = new Set(arriba);
  const insumosArriba = (pedido?.insumos ?? []).filter((i) =>
    enAtencion.has(i.productRef),
  );
  const insumosListos = (pedido?.insumos ?? []).filter(
    (i) => !enAtencion.has(i.productRef),
  );

  return (
    <div className="space-y-4">
      <OpcionesDelPedido
        sedes={sedes}
        sede={sede}
        metodo={metodo}
        fecha={fecha}
        diaDelPedido={pedido ? fechaLarga(pedido.fechaPedido) : null}
        alCambiarSede={(v) => {
          setSede(v);
          cargar(v, fecha);
        }}
        alCambiarMetodo={(m) => {
          setMetodo(m);
          cargar(sede, fecha, m);
        }}
        alCambiarFecha={(d) => {
          setFecha(d);
          cargar(sede, d);
        }}
      />

      {pedido && !cargando && aContar.length > 0 && (
        <PasosDelPedido
          actual={paso}
          faltanPorContar={conteo.faltan}
          enviado={!!enviado}
          alCambiar={irA}
        />
      )}

      {error && <Alert variant="error">{error}</Alert>}

      {cargando && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Spinner className="size-4" /> Consultando el POS…
        </div>
      )}

      {enviado && (
        <Alert variant="success" title="Pedido enviado a la bodega">
          {enviado.sedeName} · {fechaLarga(enviado.orderDate)} ·{" "}
          {enviado.lines.length} insumos
          {enviado.exceedingLines > 0 &&
            `, ${enviado.exceedingLines} con justificación`}
          .{" "}
          <span className="mt-2 block">
            Siguiente paso: la bodega lo aprueba en{" "}
            <Link href="/control" className="font-medium underline">
              Control
            </Link>
            .
          </span>
        </Alert>
      )}

      {pedido && !cargando && contando && (
        <ConteoDeInsumos
          insumos={aContar}
          ediciones={ediciones}
          secciones={secciones}
          editar={editar}
          recuperados={recuperados}
          alSeguir={() => irA("revisar")}
          bloqueado={!!enviado}
        />
      )}

      {pedido && revision && !cargando && !contando && (
        <div className="grid items-start gap-6 pb-36 lg:grid-cols-[minmax(0,1fr)_20rem] lg:pb-0">
          <div className="min-w-0 space-y-6">
            {viejo && (
              <Alert variant="warning">
                Los datos del POS son del {fechaLarga(viejo)}, no de hoy: lo
                sugerido puede no coincidir con lo que tienes.
              </Alert>
            )}
            {pedido.advertencias.map((a) => (
              <Alert key={a} variant="warning">
                {a}
              </Alert>
            ))}

            {sinContar > 0 && (
              <Alert variant="info">
                {sinContar === 1
                  ? "Falta contar 1 insumo manual"
                  : `Falta contar ${sinContar} insumos manuales`}
                : con lo que tienes y el mínimo y máximo de la categoría de la
                sede se calcula lo que hay que pedir.{" "}
                {!enviado && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-2 block"
                    onClick={() => irA("contar")}
                  >
                    Contar ahora
                  </Button>
                )}
              </Alert>
            )}

            <InsumosConAtencion
              insumos={insumosArriba}
              ediciones={ediciones}
              pendientes={revision.pendientes.size}
              editar={editar}
              alSalir={() => reubicar()}
              bloqueado={!!enviado}
            />

            <InsumosListos
              key={`${pedido.idalmacen}-${pedido.fechaPedido}-${pedido.metodo}`}
              pedido={pedido}
              insumos={insumosListos}
              ediciones={ediciones}
              hayAtencion={insumosArriba.length > 0}
              frecuencias={frecuencias}
              editar={editar}
              alSalir={() => reubicar()}
              alElegirFecha={(d) => {
                setFecha(d);
                cargar(sede, d);
              }}
              antesDeSuFecha={(delServidor?.fueraDeFecha ?? []).filter(
                (f) => !agregados.includes(f.productRef),
              )}
              alPedirAntes={pedirAntes}
              bloqueado={!!enviado}
            />

            <details className="text-xs text-muted-foreground">
              <summary className="cursor-pointer select-none underline underline-offset-4 hover:text-foreground">
                ¿Cómo se calcula lo que sugerimos?
              </summary>
              <p className="mt-2 max-w-2xl">
                Depende de la forma de pedido de cada insumo.{" "}
                <span className="font-medium text-foreground">Contado</span>: escribes lo que tienes y, si llegó al
                mínimo de la categoría de la sede (AAA, AA o A), se sugiere hasta el máximo; si no, nada.{" "}
                <span className="font-medium text-foreground">Por fecha</span>: entra solo la semana en que le toca
                la entrega (químicos, aseo).{" "}
                <span className="font-medium text-foreground">Del POS</span>: sale de lo que la sede vendió según el
                kardex del POS (ventas,
                pedidos y recetas; no cuenta traslados ni ajustes):{" "}
                {pedido.metodo === "anio-anterior"
                  ? "la misma semana del año pasado"
                  : pedido.metodo === "promedio" || pedido.metodo === "mixto"
                    ? `el promedio de las últimas ${pedido.semanasPromediadas} semanas`
                    : "la semana anterior, de domingo a domingo"}
                , menos lo que tiene. Nunca pasa de lo que deja el máximo y, si lo
                que hay ya llegó al mínimo, sube hasta el máximo. Puedes cambiar
                lo que pides; si te pasas del máximo o pides más de lo sugerido
                más el {pedido.umbralJustificacionPct} %, tienes que explicar por
                qué.
              </p>
            </details>
          </div>

          <ResumenDelPedido
            revision={revision}
            cambios={cambios}
            datosAl={pedido.existenciaAl}
            datosViejos={!!viejo}
            nota={nota}
            alCambiarNota={setNota}
            extraordinario={extraordinario}
            alCambiarExtraordinario={setExtraordinario}
            puedeEnviar={puedeEnviar}
            enviando={enviando}
            enviado={!!enviado}
            errorAlEnviar={errorAlEnviar}
            alConfirmar={enviar}
            alVolverAContar={
              aContar.length > 0 ? () => irA("contar") : undefined
            }
          />
        </div>
      )}

      {!pedido && !cargando && !error && (
        <p className="text-sm text-muted-foreground">
          Esta sede no tiene historia de pedidos en el POS.
        </p>
      )}
    </div>
  );
}
