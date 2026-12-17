import { conLoQueSale, porAlistar, siguientePaso, yaSalio } from "@/lib/traslado-del-pedido";
import type {
  AccionesDeControl,
  AccionesDeTraslado,
  AccionesDeSede,
  Resultado,
} from "@/lib/acciones-de-abastecimiento";
import type { PedidoParaEnviar } from "@/lib/api";
import type {
  ConsolidadoDelPedido,
  EstadoDelInsumo,
  InsumoDelPedido,
  LineaDelPedido,
  PedidoDeAbastecimiento,
  PedidoSugerido,
  ResumenDelPedido,
  SedePos,
  TrasladoDelPedido,
} from "@/types";

/**
 * Datos de EJEMPLO para ensenar Abastecimiento y Control sin tocar el POS ni
 * la base de datos: cuatro sedes y una bodega inventadas, y las mismas reglas
 * del backend (sugerido, tope por maximo, justificacion). Todo vive en la
 * memoria del navegador y se pierde al recargar.
 */

interface Insumo {
  ref: string;
  nombre: string;
  unidad: string;
  /** Consumo de una semana en la sede de referencia (Florida). */
  semana: number;
  minimo: number;
  maximo: number;
  /** Lo que hay hoy en cada sede, en el orden de SEDES. */
  existencia: number[];
  bodega: number;
}

const SEDES = [
  { id: "31", nombre: "AL CARBON ASADOS FLORIDA", factor: 1 },
  { id: "32", nombre: "AL CARBON ASADOS CHIPICHAPE", factor: 1.2 },
  { id: "33", nombre: "AL CARBON ASADOS UNICENTRO", factor: 0.8 },
  { id: "34", nombre: "AL CARBON ASADOS CAÑAS GORDAS", factor: 0.6 },
] as const;

/** Como guarda la bodega cada insumo de ejemplo: seccion y, en algunos, la presentacion. */
const EN_BODEGA: Record<
  string,
  { seccion: string; unidadBodega?: string; factor?: number }
> = {
  "1": { seccion: "Carnes" },
  "2": { seccion: "Carnes", unidadBodega: "Bolsa", factor: 1000 },
  "3": { seccion: "Carnes", unidadBodega: "Paquete", factor: 12 },
  "4": { seccion: "Carnes", unidadBodega: "Paquete", factor: 12 },
  "5": { seccion: "Verduras", unidadBodega: "Bulto", factor: 5000 },
  "6": { seccion: "Abarrotes", unidadBodega: "Paquete", factor: 10 },
  "7": { seccion: "Abarrotes" },
  "8": { seccion: "Verduras" },
  "9": { seccion: "Verduras" },
  "10": { seccion: "Abarrotes", unidadBodega: "Canasta", factor: 24 },
};

const INSUMOS: Insumo[] = [
  {
    ref: "1",
    nombre: "Pollo entero",
    unidad: "UNIDADES",
    semana: 200,
    minimo: 40,
    maximo: 260,
    existencia: [18, 60, 150, 40],
    bodega: 300,
  },
  {
    ref: "2",
    nombre: "Lomo de res",
    unidad: "GRAMOS",
    semana: 42000,
    minimo: 15000,
    maximo: 60000,
    existencia: [9000, 50000, 30000, 12000],
    bodega: 90000,
  },
  {
    ref: "3",
    nombre: "Chorizo",
    unidad: "UNIDADES",
    semana: 100,
    minimo: 30,
    maximo: 130,
    existencia: [40, 55, 90, 10],
    bodega: 220,
  },
  {
    ref: "4",
    nombre: "Morcilla",
    unidad: "UNIDADES",
    semana: 70,
    minimo: 20,
    // Corto a proposito: la semana gasta 70 y el maximo es 60 (ABA-08 en la demostracion).
    maximo: 60,
    existencia: [60, 20, 80, 45],
    bodega: 150,
  },
  {
    ref: "5",
    nombre: "Papa criolla",
    unidad: "GRAMOS",
    semana: 35000,
    minimo: 10000,
    maximo: 45000,
    existencia: [30000, 12000, 28000, 5000],
    bodega: 50000,
  },
  {
    ref: "6",
    nombre: "Arepas",
    unidad: "UNIDADES",
    semana: 280,
    minimo: 100,
    maximo: 350,
    existencia: [150, 400, 100, 120],
    bodega: 600,
  },
  {
    ref: "7",
    nombre: "Carbón vegetal",
    unidad: "KILOS",
    semana: 56,
    minimo: 30,
    maximo: 220,
    existencia: [200, 40, 70, 15],
    bodega: 400,
  },
  {
    ref: "8",
    nombre: "Aguacate",
    unidad: "UNIDADES",
    semana: 60,
    minimo: 15,
    maximo: 80,
    existencia: [10, 40, 50, 30],
    bodega: 100,
  },
  {
    ref: "9",
    nombre: "Limón",
    unidad: "GRAMOS",
    semana: 8000,
    minimo: 2500,
    maximo: 12000,
    existencia: [2000, 9000, 6000, 1000],
    bodega: 15000,
  },
  {
    ref: "10",
    nombre: "Gaseosa 400 ml",
    unidad: "UNIDADES",
    semana: 240,
    minimo: 80,
    maximo: 320,
    existencia: [100, 300, 180, 40],
    bodega: 500,
  },
];

export const SEDES_DE_EJEMPLO: SedePos[] = SEDES.map((s) => ({
  idalmacen: Number(s.id),
  sede: s.nombre,
  direccion: null,
  telefono: null,
}));

const redondear = (n: number) => Math.round(n * 100) / 100;

/** Desde que % sobre lo sugerido se justifica (el de por defecto del servidor). */
const UMBRAL = 30;

/**
 * Lo que cada sede "suele pedir" en la demostracion (ABA-15): una historia
 * inventada para que Control muestre las alertas. Sede:insumo -> promedio.
 */
const HABITUAL: Record<string, number> = {
  "33:1": 60,
  "33:6": 120,
  "32:1": 170,
  "32:3": 70,
};

function habitual(
  sede: string,
  ref: string,
  pedido: number,
): Pick<LineaDelPedido, "usual" | "usualAlert"> {
  const usual = HABITUAL[`${sede}:${ref}`];
  if (usual === undefined) return { usual: null, usualAlert: null };
  const f = UMBRAL / 100;
  return {
    usual,
    usualAlert:
      pedido < usual * (1 - f)
        ? "MUY_POR_DEBAJO"
        : pedido > usual * (1 + f)
          ? "MUY_POR_ENCIMA"
          : null,
  };
}

/** La cantidad que manda hoy de una linea: lo despachado, lo aprobado o lo pedido. */
const vigente = (l: LineaDelPedido) =>
  l.dispatched ?? l.approved ?? l.requested;

/** El domingo que sigue a `hoy` (o el mismo dia si ya es domingo), como AAAA-MM-DD. */
export function proximoDomingo(hoy: string): string {
  const d = new Date(`${hoy}T12:00:00`);
  d.setDate(d.getDate() + ((7 - d.getDay()) % 7));
  return d.toISOString().slice(0, 10);
}

const diasEntre = (desde: string, hasta: string) =>
  Math.round(
    (new Date(`${hasta}T12:00:00`).getTime() -
      new Date(`${desde}T12:00:00`).getTime()) /
      86_400_000,
  );

/** La misma regla que `PedidoSugeridoService.insumo` del backend. */
function calcular(
  i: Insumo,
  sedeIdx: number,
  diasHastaElPedido: number,
): InsumoDelPedido {
  const f = SEDES[sedeIdx].factor;
  const necesita = redondear(i.semana * f);
  const minimo = redondear(i.minimo * f);
  const maximo = redondear(i.maximo * f);
  const existencia = i.existencia[sedeIdx];
  const hay = Math.max(0, existencia);
  const tope = Math.max(0, maximo - hay);

  let sugerido = Math.ceil(Math.max(0, necesita - hay));
  sugerido = Math.min(sugerido, Math.ceil(tope));
  if (hay <= minimo)
    sugerido = Math.max(sugerido, Math.ceil(Math.max(0, maximo - hay)));

  const consumoDiario = necesita / 7;
  const dias = existencia > 0 ? existencia / consumoDiario : 0;
  const estado: EstadoDelInsumo =
    existencia <= 0 || dias < diasHastaElPedido
      ? "PEDIR_YA"
      : sugerido > 0
        ? "PEDIR"
        : "ALCANZA";
  return {
    productRef: i.ref,
    nombre: i.nombre,
    unidad: i.unidad,
    estado,
    existencia,
    dias: redondear(dias),
    seAcabaEl: null,
    necesitaSemana: necesita,
    consumoDiario: redondear(consumoDiario),
    semanaAnterior: necesita,
    mismaSemanaAnioAnterior: null,
    sugeridoBase: Math.ceil(Math.max(0, necesita - hay)),
    sugerido,
    tope: redondear(tope),
    minimo,
    maximo,
    porLimite: false,
    consumoPasaMaximo: necesita > maximo,
    // El limon se cuenta a mano en la demostracion (ABA-07).
    contado: i.ref === "9",
    // Como el servidor: lo sugerido + 30 %, hacia arriba.
    normalHasta: Math.ceil(sugerido * (1 + UMBRAL / 100)),
    trasladadoSemanaAnterior: 0,
  };
}

const ORDEN: Record<EstadoDelInsumo, number> = {
  PEDIR_YA: 0,
  PEDIR: 1,
  ALCANZA: 2,
};

function sumarDias(iso: string, dias: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

export function pedidoSugeridoDeEjemplo(
  sedeId: string,
  hoy: string,
  fecha?: string,
): PedidoSugerido | null {
  const idx = SEDES.findIndex((s) => s.id === sedeId);
  if (idx < 0) return null;
  const fechaPedido = fecha || proximoDomingo(hoy);
  const diasHastaElPedido = Math.max(0, diasEntre(hoy, fechaPedido));
  const insumos = INSUMOS.map((i) => calcular(i, idx, diasHastaElPedido)).sort(
    (a, b) =>
      ORDEN[a.estado] - ORDEN[b.estado] || (a.dias ?? 0) - (b.dias ?? 0),
  );
  return {
    sede: SEDES[idx].nombre,
    idalmacen: sedeId,
    fechaPedido,
    existenciaAl: hoy,
    ultimoTraslado: null,
    semanasPromediadas: 1,
    diasHastaElPedido,
    metodo: "semana-anterior",
    umbralJustificacionPct: UMBRAL,
    advertencias: ["Datos de ejemplo: no son del POS de Al Carbón."],
    // ABA-18: al hipoclorito (mensual) no le toca esta semana; se puede pedir antes.
    fueraDeFecha: [
      {
        productRef: "m:hipoclorito",
        nombre: "Hipoclorito x 1900 ml",
        unidad: "Garrafa",
        proximaEntrega: sumarDias(fechaPedido, 15),
        cadaCuanto: "cada mes",
        cantidadPorEntrega: 1,
      },
    ],
    cuantos: {
      pedirYa: insumos.filter((i) => i.estado === "PEDIR_YA").length,
      pedir: insumos.filter((i) => i.estado === "PEDIR").length,
      alcanza: insumos.filter((i) => i.estado === "ALCANZA").length,
    },
    insumos,
  };
}

/** Lo que hay en la bodega por insumo. */
export const BODEGA_DE_EJEMPLO: Record<string, number> = Object.fromEntries(
  INSUMOS.map((i) => [i.ref, i.bodega]),
);

/**
 * El "servidor" de ejemplo: guarda los pedidos en memoria y responde igual que
 * el backend. Arranca con los pedidos de Chipichape y Unicentro ya enviados,
 * uno de ellos pasado del maximo con su justificacion.
 */
export class DemoDeAbastecimiento {
  private pedidos: PedidoDeAbastecimiento[] = [];
  private consecutivo = 0;
  readonly fecha: string;

  constructor(
    private readonly hoy: string,
    private readonly alCambiar: () => void = () => {},
  ) {
    this.fecha = proximoDomingo(hoy);
    this.sembrar();
  }

  private sembrar() {
    for (const [sedeId, extra] of [
      ["32", null],
      [
        "33",
        {
          ref: "2",
          de_mas: 20000,
          motivo: "Evento corporativo el sábado: 60 personas con parrilla.",
        },
      ],
    ] as const) {
      const s = pedidoSugeridoDeEjemplo(sedeId, this.hoy)!;
      const lineas = s.insumos
        .filter((i) => i.sugerido > 0)
        .map((i) => {
          const de_mas = extra && extra.ref === i.productRef ? extra.de_mas : 0;
          return {
            i,
            requested: i.sugerido + de_mas,
            justification: de_mas ? extra!.motivo : null,
          };
        });
      this.guardar(
        {
          sede: sedeId,
          sedeName: s.sede,
          orderDate: s.fechaPedido,
          dataUntil: s.existenciaAl,
          note: null,
          lines: lineas.map(({ i, requested, justification }) => ({
            productRef: i.productRef,
            productName: i.nombre,
            unit: i.unidad,
            onHand: i.existencia,
            suggested: i.sugerido,
            requested,
            justification,
          })),
        },
        sedeId === "32" ? "Camila (Chipichape)" : "Jorge (Unicentro)",
        false,
      );
    }
  }

  private guardar(
    p: PedidoParaEnviar,
    quien: string,
    avisar = true,
  ): PedidoDeAbastecimiento {
    const sugerido = pedidoSugeridoDeEjemplo(p.sede, this.hoy, p.orderDate)!;
    const lines: LineaDelPedido[] = p.lines.map((l) => {
      const delCalculo = sugerido.insumos.find(
        (i) => i.productRef === l.productRef,
      );
      // ABA-18: como el servidor, la fecha y el nombre salen del maestro.
      const antes = sugerido.fueraDeFecha?.find(
        (f) => f.productRef === l.productRef,
      );
      if (antes) {
        return {
          ...l,
          productName: antes.nombre,
          unit: antes.unidad,
          onHand: 0,
          suggested: 0,
          maxAllowed: null,
          exceedsMax: false,
          normalUntil: null,
          exceedsSuggested: false,
          minimum: null,
          belowMinimum: false,
          usual: null,
          usualAlert: null,
          approved: null,
          approvalNote: null,
          dispatched: null,
          offSchedule: l.requested > 0,
          nextDelivery: antes.proximaEntrega,
        };
      }
      const maxAllowed = delCalculo?.tope ?? null;
      const normalUntil = delCalculo?.normalHasta ?? 0;
      return {
        ...l,
        maxAllowed,
        exceedsMax: maxAllowed !== null && l.requested > maxAllowed,
        normalUntil,
        exceedsSuggested: l.requested > normalUntil,
        minimum: delCalculo?.minimo ?? null,
        belowMinimum:
          delCalculo?.minimo != null &&
          Math.max(0, delCalculo.existencia) + l.requested < delCalculo.minimo,
        ...habitual(p.sede, l.productRef, l.requested),
        approved: null,
        approvalNote: null,
        dispatched: null,
      };
    });
    const pedido: PedidoDeAbastecimiento = {
      id: `demo-${++this.consecutivo}`,
      sede: p.sede,
      sedeName: p.sedeName,
      orderDate: p.orderDate,
      status: "ENVIADO",
      dataUntil: p.dataUntil,
      note: p.note,
      createdByName: quien,
      createdAt: new Date().toISOString(),
      decidedByName: null,
      decidedAt: null,
      decisionNote: null,
      dispatchedByName: null,
      dispatchedAt: null,
      dispatchNote: null,
      exceedingLines: lines.filter(
        (l) =>
          l.exceedsMax || l.exceedsSuggested || l.belowMinimum || l.offSchedule,
      ).length,
      lines,
    };
    // Un pedido nuevo de la misma sede y dia reemplaza al que estaba por decidir o devuelto.
    this.pedidos = [
      pedido,
      ...this.pedidos.filter(
        (x) =>
          !(
            x.sede === p.sede &&
            x.orderDate === p.orderDate &&
            (x.status === "ENVIADO" || x.status === "DEVUELTO")
          ),
      ),
    ];
    if (avisar) this.alCambiar();
    return pedido;
  }

  resumenes(): ResumenDelPedido[] {
    return this.pedidos.map((p) => ({
      id: p.id,
      sede: p.sede,
      sedeName: p.sedeName,
      orderDate: p.orderDate,
      status: p.status,
      dataUntil: p.dataUntil,
      createdByName: p.createdByName,
      createdAt: p.createdAt,
      decidedByName: p.decidedByName,
      decidedAt: p.decidedAt,
      decisionNote: p.decisionNote,
      lines: p.lines.length,
      exceedingLines: p.exceedingLines,
      dispatchedAt: p.dispatchedAt,
    }));
  }

  /** Lo que queda en la bodega despues de despachar lo aprobado (o lo que de verdad se despacho). */
  bodegaDespuesDeDespachar(): {
    ref: string;
    nombre: string;
    unidad: string;
    antes: number;
    despachado: number;
  }[] {
    return INSUMOS.map((i) => ({
      ref: i.ref,
      nombre: i.nombre,
      unidad: i.unidad,
      antes: i.bodega,
      despachado: this.pedidos
        .filter((p) => p.status !== "ENVIADO" && p.status !== "DEVUELTO")
        .flatMap((p) => p.lines)
        .filter((l) => l.productRef === i.ref)
        .reduce((t, l) => t + vigente(l), 0),
    }));
  }

  readonly deSede: AccionesDeSede = {
    pedidoSugerido: async (
      _n,
      sede,
      fecha,
    ): Promise<Resultado<PedidoSugerido>> => {
      const datos = pedidoSugeridoDeEjemplo(sede, this.hoy, fecha);
      return datos
        ? { ok: true, datos }
        : { ok: false, message: "Esa sede no existe en la demostración." };
    },
    enviarPedido: async (_n, pedido) => ({
      ok: true,
      datos: this.guardar(pedido, "Tú (demostración)"),
    }),
  };

  /** El traslado al POS de cada pedido de la demostracion: vive en memoria. */
  private traslados = new Map<string, TrasladoDelPedido>();

  private traslado(id: string): Resultado<TrasladoDelPedido> {
    const p = this.pedidos.find((x) => x.id === id);
    if (!p) return { ok: false, message: "No se encontró el pedido." };
    const t: TrasladoDelPedido = this.traslados.get(id) ?? {
      orderId: id,
      name: `BOD-${p.sedeName.toUpperCase().replace(/[^A-Z0-9]+/g, "-")}`.slice(0, 20),
      status: "POR_CREAR",
      posNumber: null,
      numberedByName: null,
      numberedAt: null,
      slipUrl: null,
      slipByName: null,
      slipAt: null,
      qualityUrl: null,
      qualityByName: null,
      qualityAt: null,
      sentByName: null,
      sentAt: null,
      missing: [],
    };
    const despachado = conLoQueSale(p);
    const missing = t.sentAt
      ? []
      : [
          ...(despachado ? [] : ["registrar el despacho"]),
          ...(t.posNumber ? [] : ["el número del traslado en el POS"]),
          ...(t.slipUrl ? [] : ["la tirilla firmada por el conductor"]),
          ...(t.qualityUrl ? [] : ["la planilla de calidad"]),
        ];
    const datos: TrasladoDelPedido = {
      ...t,
      missing,
      status: t.sentAt || yaSalio(p.status)
        ? "ENVIADO"
        : despachado
          ? "ALISTADO"
          : t.posNumber
            ? "GUARDADO"
            : "POR_CREAR",
    };
    this.traslados.set(id, datos);
    return { ok: true, datos };
  }

  private cambiarTraslado(
    id: string,
    cambio: (t: TrasladoDelPedido) => Partial<TrasladoDelPedido> | string,
  ): Resultado<TrasladoDelPedido> {
    const r = this.traslado(id);
    if (!r.ok) return r;
    if (r.datos.sentAt)
      return { ok: false, message: "Este traslado ya se envió: no se cambia." };
    const c = cambio(r.datos);
    if (typeof c === "string") return { ok: false, message: c };
    this.traslados.set(id, { ...r.datos, ...c });
    return this.traslado(id);
  }

  readonly deTraslado: AccionesDeTraslado = {
    verTraslado: async (_n, id) => this.traslado(id),
    registrarNumero: async (_n, id, numero) =>
      this.cambiarTraslado(id, () => ({
        posNumber: numero.trim(),
        numberedByName: "Tú (demostración)",
        numberedAt: new Date().toISOString(),
      })),
    subirDocumento: async (_n, id, tipo, archivo) =>
      this.cambiarTraslado(id, () => {
        const url = URL.createObjectURL(archivo);
        const ahora = new Date().toISOString();
        return tipo === "tirilla"
          ? { slipUrl: url, slipByName: "Tú (demostración)", slipAt: ahora }
          : { qualityUrl: url, qualityByName: "Tú (demostración)", qualityAt: ahora };
      }),
    enviarTraslado: async (_n, id) => {
      const r = this.cambiarTraslado(id, (t) =>
        t.missing.length > 0
          ? `Para enviar el traslado falta: ${t.missing.join(", ")}.`
          : { sentByName: "Tú (demostración)", sentAt: new Date().toISOString() },
      );
      // Con los documentos el pedido pasa a enviado a la sede.
      if (r.ok) {
        this.pedidos = this.pedidos.map((x) =>
          x.id === id && x.status === "ALISTADO" ? { ...x, status: "DESPACHADO" } : x,
        );
        this.alCambiar();
      }
      return r;
    },
  };

  readonly deControl: AccionesDeControl = {
    verPedido: async (_n, id) => {
      const p = this.pedidos.find((x) => x.id === id);
      return p
        ? { ok: true, datos: p }
        : { ok: false, message: "No se encontró el pedido." };
    },
    decidirPedido: async (_n, id, aprobar, nota, ajustes) => {
      const p = this.pedidos.find((x) => x.id === id);
      if (!p) return { ok: false, message: "No se encontró el pedido." };
      if (p.status !== "ENVIADO")
        return { ok: false, message: "Solo se decide un pedido enviado." };
      if (!aprobar && !nota?.trim())
        return {
          ok: false,
          message: "Para devolver un pedido hay que decir qué corregir.",
        };
      const cambios = new Map((ajustes ?? []).map((a) => [a.productRef, a]));
      const decidido: PedidoDeAbastecimiento = {
        ...p,
        status: aprobar ? "APROBADO" : "DEVUELTO",
        decidedByName: "Tú (demostración)",
        decidedAt: new Date().toISOString(),
        decisionNote: aprobar ? null : nota!.trim(),
        lines: aprobar
          ? p.lines.map((l) => {
              const a = cambios.get(l.productRef);
              return {
                ...l,
                approved: a ? a.approved : l.requested,
                approvalNote: a?.note ?? null,
              };
            })
          : p.lines,
      };
      this.pedidos = this.pedidos.map((x) => (x.id === id ? decidido : x));
      this.alCambiar();
      return { ok: true, datos: decidido };
    },
    despacharPedido: async (_n, id, despachado, nota) => {
      const p = this.pedidos.find((x) => x.id === id);
      if (!p) return { ok: false, message: "No se encontró el pedido." };
      if (!porAlistar(p))
        return {
          ok: false,
          message: p.dispatchedAt
            ? "Ya se registró lo que sale de este pedido."
            : "Solo se despacha un pedido aprobado.",
        };
      const cantidades = new Map(
        despachado.map((d) => [d.productRef, d.dispatched]),
      );
      const listo: PedidoDeAbastecimiento = {
        ...p,
        status: "ALISTADO",
        dispatchedByName: "Tú (demostración)",
        dispatchedAt: new Date().toISOString(),
        dispatchNote: nota?.trim() || null,
        lines: p.lines.map((l) => ({
          ...l,
          dispatched: cantidades.get(l.productRef) ?? l.approved ?? l.requested,
        })),
      };
      this.pedidos = this.pedidos.map((x) => (x.id === id ? listo : x));
      this.alCambiar();
      return { ok: true, datos: listo };
    },
    pasoDelTraslado: async (_n, id, paso, numero, nota) => {
      const p = this.pedidos.find((x) => x.id === id);
      if (!p) return { ok: false, message: "No se encontró el pedido." };
      const r = siguientePaso(p, paso, numero);
      if (!r.ok) return r;
      const quien = "Tú (demostración)";
      const ahora = new Date().toISOString();
      const listo: PedidoDeAbastecimiento = {
        ...p,
        status: r.estado,
        transferNumber: r.numero ?? p.transferNumber ?? null,
        log: [
          ...(p.log ?? []),
          { status: r.estado, transferNumber: r.numero, note: nota?.trim() || null, byName: quien, at: ahora },
        ],
      };
      this.pedidos = this.pedidos.map((x) => (x.id === id ? listo : x));
      this.alCambiar();
      return { ok: true, datos: listo };
    },
    consolidado: async (
      _n,
      fecha,
    ): Promise<Resultado<ConsolidadoDelPedido>> => {
      const vivos = this.pedidos.filter(
        (p) => p.orderDate === fecha && p.status !== "DEVUELTO",
      );
      const insumos = INSUMOS.map((i) => {
        const porSede = vivos.flatMap((p) =>
          p.lines
            .filter((l) => l.productRef === i.ref)
            .map((l) => ({
              sede: p.sede,
              sedeName: p.sedeName,
              requested: vigente(l),
              pasaElMaximo: l.exceedsMax || l.exceedsSuggested,
            })),
        );
        return {
          productRef: i.ref,
          productName: i.nombre,
          unit: i.unidad,
          total: porSede.reduce((t, s) => t + s.requested, 0),
          porSede,
          sedesConExceso: porSede.filter((s) => s.pasaElMaximo).length,
          ...EN_BODEGA[i.ref],
        };
      }).filter((i) => i.total > 0);
      return {
        ok: true,
        datos: {
          orderDate: fecha,
          sedes: vivos.map((p) => ({
            sede: p.sede,
            sedeName: p.sedeName,
            pedidoId: p.id,
            status: p.status,
          })),
          insumos,
        },
      };
    },
    stockDeBodega: async () => BODEGA_DE_EJEMPLO,
  };
}
