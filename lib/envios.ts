import type { ShippingRate, ShippingRateInput, ShippingWeightOperator } from "@/types";

/**
 * Las tarifas de envio de la tienda (Tienda > Envios), sin React.
 *
 * El agente calcula con ellas el envio de los pedidos que arma en un chat. Un
 * municipio que no esta en la tabla no se adivina: el envio queda "por
 * confirmar" y lo fija un asesor desde Pedidos.
 *
 * Desde la V214 un municipio puede cobrar por peso: varias reglas con <, <=, >
 * o >=. Desde la V233 cada regla puede ser de una zona del municipio (con la
 * descripcion que le dice al agente que direcciones cubre), llevar un
 * adicional, dejar la tarifa por definir, decir cuando se entrega y si se
 * paga con datafono o QR al recibir, y apagarse sin borrarla. La validacion y
 * los tramos de aqui son los mismos del backend (TarifaDeEnvio y
 * CondicionDePeso): la pantalla avisa antes de guardar y el servidor vuelve a
 * validar y es el que calcula.
 */

/** Una fila en edicion: el valor y el peso van como los escribe la persona ("8.800", "2,5"). */
export interface FilaDeTarifa {
  clave: string;
  municipio: string;
  departamento: string;
  operador: ShippingWeightOperator;
  /** En kilos; vacio con "cualquier peso". */
  peso: string;
  /** La tarifa en pesos; vacio = por definir (V233). */
  valor: string;
  /** "Gratis desde" en pesos, como se escribe; vacio = siempre se cobra (V226). */
  gratisDesde?: string;
  /** La zona dentro del municipio; vacio = todo el municipio (V233). */
  zona?: string;
  /** Que direcciones son de la zona: el agente la elige con esto. */
  criterio?: string;
  /** El adicional de la zona en pesos; vacio = sin adicional. */
  recargo?: string;
  /** "El mismo dia"; vacio = el agente no promete un tiempo. */
  entrega?: string;
  datafono?: boolean;
  qr?: boolean;
  /** Sin el dato, activa. */
  activa?: boolean;
}

export const DESCRIPCION_ENVIOS =
  "Lo que cuesta enviar un pedido a cada municipio o a cada zona de un municipio, igual para cualquier peso o por " +
  "tramos de peso, con su adicional, el tiempo de entrega y si se puede pagar con datafono o QR al recibir. Tu " +
  "agente usa esta tabla para calcular el envio cuando arma un pedido en el chat; si el municipio, la zona o el " +
  "peso no tienen tarifa, o la tarifa esta por definir, el envio queda por confirmar y lo fija tu equipo en Pedidos.";

/** Como TarifaDeEnvio: 60 para el nombre de la zona, 300 para su descripcion, 120 para el tiempo de entrega. */
export const MAXIMO_DE_LA_ZONA = 60;
export const MAXIMO_DEL_CRITERIO = 300;
export const MAXIMO_DEL_TIEMPO = 120;

export const OPERADORES: { valor: ShippingWeightOperator; etiqueta: string; simbolo: string }[] = [
  { valor: "ANY", etiqueta: "Cualquier peso", simbolo: "" },
  { valor: "LT", etiqueta: "< menos de", simbolo: "<" },
  { valor: "LE", etiqueta: "<= hasta", simbolo: "<=" },
  { valor: "GT", etiqueta: "> mas de", simbolo: ">" },
  { valor: "GE", etiqueta: ">= desde", simbolo: ">=" },
];

/** 10 toneladas, como CondicionDePeso.MAXIMO_EN_GRAMOS. */
export const MAXIMO_EN_GRAMOS = 10_000_000;

let siguiente = 0;
function clave(): string {
  siguiente += 1;
  return `fila-${siguiente}`;
}

export function filaVacia(base: Partial<Omit<FilaDeTarifa, "clave">> = {}): FilaDeTarifa {
  return { clave: clave(), municipio: "", departamento: "", operador: "ANY", peso: "", valor: "", ...base };
}

function pesos(centavos: number): string {
  return new Intl.NumberFormat("es-CO", { maximumFractionDigits: 0 }).format(centavos / 100);
}

export function filasDe(tarifas: ShippingRate[]): FilaDeTarifa[] {
  return tarifas.map((t) => {
    const operador = t.weightOperator ?? "ANY";
    return {
      clave: t.id,
      municipio: t.municipality ?? "",
      departamento: t.department ?? "",
      operador,
      peso: operador === "ANY" ? "" : kilosParaEditar(t.weightGrams),
      valor: t.amountCents == null ? "" : pesos(t.amountCents),
      ...(t.freeFromCents == null ? {} : { gratisDesde: pesos(t.freeFromCents) }),
      ...(t.zone ? { zona: t.zone } : {}),
      ...(t.zoneCriteria ? { criterio: t.zoneCriteria } : {}),
      ...(t.surchargeCents ? { recargo: pesos(t.surchargeCents) } : {}),
      ...(t.deliveryTime ? { entrega: t.deliveryTime } : {}),
      ...(t.cardOnDelivery ? { datafono: true } : {}),
      ...(t.qrOnDelivery ? { qr: true } : {}),
      ...(t.active === false ? { activa: false } : {}),
    };
  });
}

/** Si la fila tiene algo de la V233 que mostrar: zona, adicional, entrega, pagos o apagada. */
export function conCondiciones(f: FilaDeTarifa): boolean {
  return Boolean(
    f.zona?.trim() ||
      f.criterio?.trim() ||
      f.recargo?.trim() ||
      f.entrega?.trim() ||
      f.datafono ||
      f.qr ||
      f.activa === false,
  );
}

/**
 * "8.800", "$8.800", "8800", "8,800" -> 880000 centavos. Null si no es un
 * valor en pesos enteros: en Colombia no se cobran centavos de envio.
 */
export function centavosDe(texto: string): number | null {
  const limpio = texto.replace(/[\s$]/g, "").replace(/COP/i, "");
  if (!/^\d{1,3}([.,]\d{3})*$|^\d+$/.test(limpio)) return null;
  const pesos = Number(limpio.replace(/[.,]/g, ""));
  if (!Number.isSafeInteger(pesos) || pesos > 1_000_000) return null;
  return pesos * 100;
}

/**
 * Un peso en kilos a gramos enteros: "2" -> 2000, "2,5" o "2.5" -> 2500,
 * "0,25" -> 250. Tambien "2 kg" y "500 g". La coma y el punto son decimales
 * (un peso no lleva separador de miles), con hasta 3 decimales: menos de un
 * gramo no cuenta. Null si no es un peso valido.
 */
export function gramosDe(texto: string): number | null {
  const t = texto.trim().toLowerCase().replace(/\s+/g, "");
  const m = /^(\d+)(?:[.,](\d{1,3}))?(kg|g)?$/.exec(t);
  if (!m) return null;
  let gramos: number;
  if (m[3] === "g") {
    if (m[2]) return null;
    gramos = Number(m[1]);
  } else {
    gramos = Number(m[1]) * 1000 + Number((m[2] ?? "").padEnd(3, "0"));
  }
  if (!Number.isSafeInteger(gramos) || gramos > MAXIMO_EN_GRAMOS) return null;
  return gramos;
}

/** 2000 -> "2 kg"; 2500 -> "2,5 kg"; 250 -> "0,25 kg"; 1500000 -> "1.500 kg". Como el backend. */
export function kilos(gramos: number): string {
  return `${kilosParaEditar(gramos)} kg`;
}

/** Lo mismo sin "kg", para ponerlo en el campo: 2500 -> "2,5". */
export function kilosParaEditar(gramos: number): string {
  const enteros = Math.floor(gramos / 1000);
  const resto = gramos % 1000;
  const miles = String(enteros).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  if (resto === 0) return miles;
  return `${miles},${String(resto).padStart(3, "0").replace(/0+$/, "")}`;
}

/** Como se nombra la tarifa sin municipio (V294): la de todo su departamento. */
export const TODO_EL_DEPARTAMENTO = " (todo el departamento)";

/**
 * El municipio de una fila; vacio = todo el departamento. "Todo", "Todos" o "Todo el departamento" (como se
 * escribe en una lista pegada) tambien es todo el departamento.
 */
export function municipioDe(texto: string): string {
  const m = texto.trim().replace(/\s+/g, " ");
  return ["todo", "todos", "todo el departamento", "*"].includes(comparable(m) || m) ? "" : m;
}

/** Para comparar destinos como el backend: sin tildes, sin mayusculas ni signos. */
export function comparable(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

// ------------------------------------------------------------------ condiciones de peso

/** Los pesos que cumple una condicion, en gramos e incluidos los extremos. */
export function intervalo(operador: ShippingWeightOperator, gramos: number): { desde: number; hasta: number } {
  switch (operador) {
    case "LT":
      return { desde: 0, hasta: gramos - 1 };
    case "LE":
      return { desde: 0, hasta: gramos };
    case "GT":
      return { desde: gramos + 1, hasta: Infinity };
    case "GE":
      return { desde: gramos, hasta: Infinity };
    default:
      return { desde: 0, hasta: Infinity };
  }
}

type Sentido = "TODOS" | "HASTA" | "DESDE";

function sentido(operador: ShippingWeightOperator): Sentido {
  if (operador === "LT" || operador === "LE") return "HASTA";
  if (operador === "GT" || operador === "GE") return "DESDE";
  return "TODOS";
}

/** "peso < 2 kg" o "cualquier peso". */
export function textoDeCondicion(operador: ShippingWeightOperator, gramos: number): string {
  if (operador === "ANY") return "cualquier peso";
  const simbolo = OPERADORES.find((o) => o.valor === operador)?.simbolo ?? operador;
  return `peso ${simbolo} ${kilos(gramos)}`;
}

/** Una regla ya leida de su fila. */
interface Regla {
  clave: string;
  /** "Villavicencio, Meta" o "Villavicencio, Meta (zona: Perimetro urbano)". */
  destino: string;
  /** El municipio y departamento, sin la zona. */
  lugar: string;
  /** La zona comparable; vacia sin zona. */
  zona: string;
  nombreDeZona: string;
  /** La descripcion de la zona, comparable; vacia sin ella. */
  criterio: string;
  operador: ShippingWeightOperator;
  gramos: number;
  /** Null = tarifa por definir. */
  centavos: number | null;
  gratisDesde: number | null;
  activa: boolean;
  desde: number;
  hasta: number;
}

/** Por que dos reglas activas de la misma zona (o del mismo destino sin zonas) no se pueden guardar juntas; null si se pueden. */
function problemaEntre(a: Regla, b: Regla): string | null {
  if (a.operador === "ANY" && b.operador === "ANY") {
    return a.zona
      ? `${a.destino} esta dos veces. Deja una sola tarifa por zona.`
      : "Este municipio ya esta en la tabla con ese departamento.";
  }
  if (a.operador === "ANY" || b.operador === "ANY") {
    return (
      `${a.destino} tiene una tarifa para cualquier peso y tambien reglas por peso: no se sabria cual cobrar. ` +
      "Deja solo la tarifa unica o solo las reglas por peso."
    );
  }
  const ta = textoDeCondicion(a.operador, a.gramos);
  const tb = textoDeCondicion(b.operador, b.gramos);
  if (a.operador === b.operador && a.gramos === b.gramos) {
    return `${a.destino}: la regla "${ta}" esta dos veces. Deja una sola.`;
  }
  if (a.desde === b.desde && a.hasta === b.hasta) {
    return `${a.destino}: "${ta}" y "${tb}" cubren exactamente los mismos pesos. Deja una sola.`;
  }
  const desde = Math.max(a.desde, b.desde);
  const hasta = Math.min(a.hasta, b.hasta);
  if (sentido(a.operador) !== sentido(b.operador) && desde <= hasta) {
    const rango = `de ${kilos(desde)}${desde === hasta ? "" : ` a ${kilos(hasta)}`}`;
    return (
      `${a.destino}: "${ta}" y "${tb}" se cruzan: un pedido ${rango} cumple las dos y no se sabria cual cobrar. ` +
      "Ajusta los limites para que no se crucen."
    );
  }
  return null;
}

/** Un extremo de un tramo: el peso y si lo incluye. */
interface Limite {
  gramos: number;
  incluido: boolean;
}

/**
 * Un tramo de pesos de un destino y lo que se cobra; centavos null = sin
 * tarifa (por confirmar), o con porDefinir, una regla con la tarifa por definir.
 */
export interface Tramo {
  texto: string;
  centavos: number | null;
  porDefinir?: boolean;
}

/** Como se cobra un destino (o una zona) con reglas por peso. */
export interface ResumenDeDestino {
  destino: string;
  tramos: Tramo[];
}

function textoDeTramo(desde: Limite | null, hasta: Limite | null): string {
  if (!desde && !hasta) return "Cualquier peso";
  if (!desde) return `${hasta!.incluido ? "Hasta" : "Menos de"} ${kilos(hasta!.gramos)}`;
  if (!hasta) return `${desde.incluido ? "Desde" : "Mas de"} ${kilos(desde.gramos)}`;
  if (desde.incluido && hasta.incluido && desde.gramos === hasta.gramos) return `Exactamente ${kilos(desde.gramos)}`;
  return (
    `${desde.incluido ? "Desde" : "Mas de"} ${kilos(desde.gramos)} ` +
    `${hasta.incluido ? "y hasta" : "y menos de"} ${kilos(hasta.gramos)}`
  );
}

function tramoDe(texto: string, r: Regla): Tramo {
  return r.centavos === null ? { texto, centavos: null, porDefinir: true } : { texto, centavos: r.centavos };
}

/**
 * Los tramos de un destino cuyas reglas ya se validaron: de menor a mayor
 * peso, cada uno con la regla que se cobra. Entre reglas del mismo sentido
 * gana la del limite mas cercano; un tramo sin regla queda por confirmar.
 */
function tramosDe(reglas: Regla[]): Tramo[] {
  const hastas = reglas.filter((r) => sentido(r.operador) === "HASTA").sort((a, b) => a.hasta - b.hasta);
  const desdes = reglas.filter((r) => sentido(r.operador) === "DESDE").sort((a, b) => a.desde - b.desde);
  const tramos: Tramo[] = [];
  let inicio: Limite | null = null;
  let inicioEnGramos = 0;
  for (const h of hastas) {
    const tope = { gramos: h.gramos, incluido: h.operador === "LE" };
    tramos.push(tramoDe(textoDeTramo(inicio, tope), h));
    inicio = { gramos: h.gramos, incluido: !tope.incluido };
    inicioEnGramos = h.hasta + 1;
  }
  const primera = desdes[0];
  // El tope de un tramo que termina donde empieza una regla "desde".
  const antesDe = (d: Regla): Limite => ({ gramos: d.gramos, incluido: d.operador === "GT" });
  if (inicioEnGramos <= (primera ? primera.desde - 1 : Infinity)) {
    tramos.push({ texto: textoDeTramo(inicio, primera ? antesDe(primera) : null), centavos: null });
  }
  desdes.forEach((d, i) => {
    const suelo = { gramos: d.gramos, incluido: d.operador === "GE" };
    const siguienteRegla = desdes[i + 1];
    tramos.push(tramoDe(textoDeTramo(suelo, siguienteRegla ? antesDe(siguienteRegla) : null), d));
  });
  return tramos;
}

export interface Validacion {
  filas: ShippingRateInput[];
  /** Por clave de fila: lo que hay que corregir. Con alguno no se guarda. */
  errores: Record<string, string>;
  /** Lo que conviene saber antes de guardar, pero no lo impide. */
  avisos: string[];
  /** Los destinos (o zonas) que cobran por peso, ya sin errores, con sus tramos. */
  destinos: ResumenDeDestino[];
}

/** La regla de una fila y lo que se manda de ella, o lo que tiene mal. */
function leerFila(f: FilaDeTarifa): { error: string } | { regla: Regla; entrada: ShippingRateInput } {
  const municipio = municipioDe(f.municipio);
  const departamento = f.departamento.trim();
  const valor = f.valor.trim();
  const peso = f.peso.trim();
  if (!municipio && !departamento) {
    return { error: "Falta el municipio (o, para todo un departamento, deja el municipio vacio y escribe el departamento)." };
  }
  const centavos = valor ? centavosDe(valor) : null;
  if (valor && centavos === null) {
    return { error: "Escribe el valor en pesos, por ejemplo 8.800." };
  }
  const gratisTexto = (f.gratisDesde ?? "").trim();
  const gratisDesde = gratisTexto ? centavosDe(gratisTexto) : null;
  if (gratisTexto && gratisDesde === null) return { error: "Escribe el envio gratis desde en pesos, por ejemplo 200.000." };
  let gramos = 0;
  if (f.operador !== "ANY") {
    const leido = gramosDe(peso);
    if (leido === null) return { error: "Escribe el peso en kilos, por ejemplo 2 o 2,5." };
    if (f.operador === "LT" && leido === 0) return { error: '"Menos de 0 kg" no se cumple con ningun pedido.' };
    gramos = leido;
  }
  const zona = (f.zona ?? "").trim().replace(/\s+/g, " ");
  if (zona && !comparable(zona)) return { error: "El nombre de la zona tiene que tener letras o numeros." };
  if (zona.length > MAXIMO_DE_LA_ZONA) return { error: `El nombre de la zona pasa de ${MAXIMO_DE_LA_ZONA} letras.` };
  const criterio = (f.criterio ?? "").trim().replace(/\s+/g, " ");
  if (criterio && !zona) return { error: "La descripcion de la zona va con el nombre de la zona." };
  if (criterio.length > MAXIMO_DEL_CRITERIO) {
    return { error: `La descripcion de la zona pasa de ${MAXIMO_DEL_CRITERIO} letras.` };
  }
  const recargoTexto = (f.recargo ?? "").trim();
  const recargo = recargoTexto ? centavosDe(recargoTexto) : 0;
  if (recargo === null) return { error: "Escribe el adicional en pesos, por ejemplo 15.000." };
  const entrega = (f.entrega ?? "").trim().replace(/\s+/g, " ");
  if (entrega.length > MAXIMO_DEL_TIEMPO) return { error: `El tiempo de entrega pasa de ${MAXIMO_DEL_TIEMPO} letras.` };
  const activa = f.activa !== false;

  const lugar = !municipio
    ? `${departamento}${TODO_EL_DEPARTAMENTO}`
    : departamento
      ? `${municipio}, ${departamento}`
      : municipio;
  const regla: Regla = {
    clave: f.clave,
    destino: zona ? `${lugar} (zona: ${zona})` : lugar,
    lugar,
    zona: comparable(zona),
    nombreDeZona: zona,
    criterio: comparable(criterio),
    operador: f.operador,
    gramos,
    centavos,
    gratisDesde,
    activa,
    ...intervalo(f.operador, gramos),
  };
  // Solo lo que no es el valor por defecto: el backend completa lo demas.
  const entrada: ShippingRateInput = {
    municipality: municipio || null,
    department: departamento || null,
    amountCents: centavos,
    weightOperator: f.operador,
    weightGrams: gramos,
    ...(gratisDesde === null ? {} : { freeFromCents: gratisDesde }),
    ...(zona ? { zone: zona } : {}),
    ...(criterio ? { zoneCriteria: criterio } : {}),
    ...(recargo ? { surchargeCents: recargo } : {}),
    ...(entrega ? { deliveryTime: entrega } : {}),
    ...(f.datafono ? { cardOnDelivery: true } : {}),
    ...(f.qr ? { qrOnDelivery: true } : {}),
    ...(activa ? {} : { active: false }),
  };
  return { regla, entrada };
}

/** Por que una regla no puede ir con las que ya tiene su destino; null si puede. Como TarifaDeEnvio.problemaDelDestino. */
function problemaEnElDestino(regla: Regla, delDestino: Regla[]): string | null {
  const repetida = delDestino.find(
    (o) =>
      (!o.activa || !regla.activa) && o.zona === regla.zona && o.operador === regla.operador && o.gramos === regla.gramos,
  );
  if (repetida) return `${regla.destino}: esta regla esta dos veces (una inactiva tambien cuenta). Deja una sola.`;
  if (!regla.activa) return null;
  const activas = delDestino.filter((o) => o.activa);
  if (activas.some((o) => Boolean(o.zona) !== Boolean(regla.zona))) {
    return (
      `${regla.lugar} tiene tarifas sin zona y tarifas por zona: no se sabria cual cobrar. ` +
      "Ponle zona a todas sus tarifas o a ninguna."
    );
  }
  const deLaZona = activas.filter((o) => o.zona === regla.zona);
  if (deLaZona.some((o) => o.criterio && regla.criterio && o.criterio !== regla.criterio)) {
    return `${regla.destino} tiene dos descripciones distintas: deja la misma en todas sus reglas.`;
  }
  return deLaZona.map((otra) => problemaEntre(otra, regla)).find((p) => p !== null) ?? null;
}

/**
 * Lo que se manda al guardar. Las filas totalmente vacias se ignoran; una a
 * medias, un valor o un peso que no son un numero, o reglas de un destino que
 * se repiten, se mezclan o se cruzan son errores. Un hueco entre reglas, reglas
 * escalonadas, una tarifa por definir o zonas sin descripcion son avisos.
 */
export function validar(filas: FilaDeTarifa[]): Validacion {
  const errores: Record<string, string> = {};
  const salida: ShippingRateInput[] = [];
  const porDestino = new Map<string, Regla[]>();
  for (const f of filas) {
    const vacia = [f.municipio, f.departamento, f.valor, f.peso, f.gratisDesde, f.zona, f.criterio, f.recargo, f.entrega]
      .every((v) => !(v ?? "").trim());
    if (vacia) continue;
    const leida = leerFila(f);
    if ("error" in leida) {
      errores[f.clave] = leida.error;
      continue;
    }
    const { regla, entrada } = leida;
    const llave = `${comparable(municipioDe(f.municipio))}|${comparable(f.departamento.trim())}`;
    const delDestino = porDestino.get(llave) ?? [];
    const problema = problemaEnElDestino(regla, delDestino);
    if (problema) {
      errores[f.clave] = problema;
      continue;
    }
    delDestino.push(regla);
    porDestino.set(llave, delDestino);
    salida.push(entrada);
  }

  const avisos: string[] = [];
  const destinos: ResumenDeDestino[] = [];
  for (const delDestino of porDestino.values()) {
    const activas = delDestino.filter((r) => r.activa);
    const porZona = new Map<string, Regla[]>();
    for (const r of activas) porZona.set(r.zona, [...(porZona.get(r.zona) ?? []), r]);
    for (const reglas of porZona.values()) {
      if (reglas.every((r) => r.operador === "ANY")) continue;
      const destino = reglas[0].destino;
      const tramos = tramosDe(reglas);
      destinos.push({ destino, tramos });
      for (const t of tramos.filter((x) => x.centavos === null && !x.porDefinir)) {
        avisos.push(`${destino}: ${t.texto.toLowerCase()} no tiene tarifa; esos pedidos quedan con el envio por confirmar.`);
      }
      const hastas = reglas.filter((r) => sentido(r.operador) === "HASTA").length;
      const desdes = reglas.filter((r) => sentido(r.operador) === "DESDE").length;
      if (hastas > 1 || desdes > 1) {
        avisos.push(
          `${destino}: hay reglas que se cruzan. Cuando un pedido cumple varias, se cobra la del limite mas cercano a ` +
            "su peso (abajo ves cuanto queda en cada tramo).",
        );
      }
    }
    for (const r of activas.filter((x) => x.centavos === null)) {
      avisos.push(
        r.gratisDesde === null
          ? `${r.destino}: la tarifa esta por definir; esos pedidos quedan con el envio por confirmar.`
          : `${r.destino}: la tarifa esta por definir; las compras desde ${formatoPesos(r.gratisDesde)} salen ` +
              "gratis y las demas quedan con el envio por confirmar.",
      );
    }
    if (porZona.size > 1) {
      const sinCriterio = [...porZona.values()].filter((rs) => rs.every((r) => !r.criterio)).map((rs) => rs[0]);
      if (sinCriterio.length > 0) {
        avisos.push(
          `${sinCriterio[0].lugar}: ${sinCriterio.map((r) => `"${r.nombreDeZona}"`).join(", ")} no dicen que ` +
            "direcciones cubren. El agente no elige una zona sin descripcion: si el envio depende de la zona, queda " +
            "por confirmar.",
        );
      }
    }
  }
  return { filas: salida, errores, avisos, destinos };
}

/** 5000000 -> "$50.000". */
function formatoPesos(centavos: number): string {
  return `$${pesos(centavos)}`;
}

/** "< 2 kg", "<=2,5", ">= 500 g": la condicion de una linea pegada, o null si no es una. */
function condicionDe(texto: string): { operador: ShippingWeightOperator; peso: string } | null {
  const m = /^(<=|>=|=<|=>|<|>)\s*(.+)$/.exec(texto.trim());
  if (!m) return null;
  const gramos = gramosDe(m[2]);
  if (gramos === null) return null;
  const simbolo = m[1] === "=<" ? "<=" : m[1] === "=>" ? ">=" : m[1];
  const operador = OPERADORES.find((o) => o.simbolo === simbolo)!.valor;
  return { operador, peso: kilosParaEditar(gramos) };
}

/**
 * Una lista pegada desde una hoja de calculo o un mensaje: una tarifa por
 * linea, "Municipio, Departamento, Valor" o "Municipio, Valor", y con una
 * condicion de peso antes del valor: "Municipio, Departamento, < 2 kg, Valor"
 * (tambien con tabuladores o punto y coma). Lo que no se entiende se devuelve
 * aparte.
 */
export function leerLista(texto: string): { filas: FilaDeTarifa[]; noLeidas: string[] } {
  const filas: FilaDeTarifa[] = [];
  const noLeidas: string[] = [];
  for (const cruda of texto.split(/\r?\n/)) {
    const linea = cruda.trim();
    if (!linea) continue;
    const partes = linea
      .split(/\t|;|,(?!\d{3}\b)/)
      .map((p) => p.trim())
      .filter(Boolean);
    const valor = partes.at(-1) ?? "";
    if (partes.length < 2 || partes.length > 4 || centavosDe(valor) === null) {
      noLeidas.push(linea);
      continue;
    }
    const medio = partes.slice(1, -1);
    const condicion = medio.length > 0 ? condicionDe(medio.at(-1)!) : null;
    const departamentos = condicion ? medio.slice(0, -1) : medio;
    if (departamentos.length > 1 || departamentos.some((d) => /^[<>=]/.test(d))) {
      noLeidas.push(linea);
      continue;
    }
    filas.push(
      filaVacia({
        municipio: municipioDe(partes[0]),
        departamento: departamentos[0] ?? "",
        operador: condicion?.operador ?? "ANY",
        peso: condicion?.peso ?? "",
        valor,
      }),
    );
  }
  return { filas, noLeidas };
}
