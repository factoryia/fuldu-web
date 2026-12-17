import { cn } from "@/lib/utils";
import type { ConsumoIa } from "@/types";

/**
 * Como va un negocio con su cupo de IA este mes.
 *
 * La misma pieza en Ajustes del negocio y en la ficha de la plataforma: los dos
 * miran la misma cifra, y verla pintada igual es lo que evita discutir despues
 * cual de las dos es la buena. Lo que cambia es el texto de abajo, que le habla
 * a uno o al otro.
 */
export function BarraDeCupo({
  consumo,
  paraLaPlataforma = false,
}: {
  consumo: ConsumoIa;
  paraLaPlataforma?: boolean;
}) {
  const { cupo } = consumo;

  if (!cupo.conTope) {
    return (
      <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
        <h2 className="text-sm font-medium">Consumo de IA este mes</h2>
        <p className="mt-1 text-2xl font-semibold tabular-nums tracking-tight">
          {usd(cupo.llavePropia ? consumo.usdLlavePropia : consumo.usd)}
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          {cupo.llavePropia
            ? paraLaPlataforma
              ? "Usa su propia llave: lo paga el directamente a su proveedor y no se descuenta de ningun cupo."
              : "Usas tu propia llave: lo pagas directamente a tu proveedor y no hay tope de mezzi."
            : paraLaPlataforma
              ? "Su plan no tiene cupo de IA: consume sin tope. Ponle uno en la ficha del plan."
              : "Tu plan no tiene tope de IA."}
        </p>
      </section>
    );
  }

  const tono = cupo.agotado ? "danger" : cupo.cerca ? "warning" : "ok";
  const recargas = cupo.saldoRecargasUsd + Math.max(0, cupo.gastadoUsd - (cupo.cupoMensualUsd ?? 0));

  return (
    <section
      className={cn(
        "rounded-xl border bg-card p-4 sm:p-5",
        tono === "danger" ? "border-destructive/40" : tono === "warning" ? "border-warning/40" : "border-border",
      )}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-sm font-medium">Cupo de IA este mes</h2>
        <p className="text-sm tabular-nums text-muted-foreground">
          <span className="font-medium text-foreground">{usd(cupo.gastadoUsd)}</span>
          {" de "}
          {usd(cupo.disponibleUsd)}
        </p>
      </div>

      <div
        className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-label="Cupo de IA usado"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={cupo.porcentaje}
      >
        <div
          className={cn(
            "h-full rounded-full transition-[width]",
            tono === "danger" ? "bg-destructive" : tono === "warning" ? "bg-warning" : "bg-primary",
          )}
          style={{ width: `${Math.max(cupo.porcentaje, cupo.gastadoUsd > 0 ? 2 : 0)}%` }}
        />
      </div>

      <dl className="mt-3 grid gap-x-6 gap-y-1 text-xs text-muted-foreground sm:grid-cols-3">
        <div>
          <dt className="inline">Cupo del plan: </dt>
          <dd className="inline tabular-nums text-foreground">{usd(cupo.cupoMensualUsd ?? 0)}/mes</dd>
        </div>
        <div>
          <dt className="inline">Recargas: </dt>
          <dd className="inline tabular-nums text-foreground">{usd(recargas)}</dd>
        </div>
        <div>
          <dt className="inline">Queda: </dt>
          <dd className="inline tabular-nums text-foreground">{usd(Math.max(0, cupo.restanteUsd ?? 0))}</dd>
        </div>
      </dl>

      <p className={cn("mt-3 text-sm", tono === "danger" ? "text-destructive" : "text-muted-foreground")}>
        {mensaje(tono, paraLaPlataforma)}
      </p>
    </section>
  );
}

function mensaje(tono: "ok" | "warning" | "danger", paraLaPlataforma: boolean): string {
  if (tono === "danger") {
    return paraLaPlataforma
      ? "Agotado: su agente no contesta. Los mensajes le siguen llegando a la bandeja. Recargale o que conecte su propia llave."
      : "Se acabo el cupo: tu agente dejo de contestar y los mensajes quedan para tu equipo. Pide una recarga o conecta tu propia llave en Ajustes > Modelo de IA.";
  }
  if (tono === "warning") {
    return paraLaPlataforma
      ? "Pasa del 80%. Ya se le aviso al dueno."
      : "Llevas mas del 80%. Cuando se acabe, tu agente dejara de contestar hasta que recargues o conectes tu propia llave.";
  }
  return paraLaPlataforma
    ? "El cupo del plan se renueva el 1 de cada mes. Las recargas no vencen: se usan cuando el cupo no alcanza."
    : "El cupo se renueva el 1 de cada mes. Las recargas no vencen: se usan cuando el cupo no alcanza.";
}

/**
 * En dolares, con los decimales que hagan falta para que no se vea "$0.00"
 * todo el mes: el consumo de un negocio chico se mide en centavos.
 */
function usd(valor: number): string {
  const decimales = Math.abs(valor) > 0 && Math.abs(valor) < 1 ? 4 : 2;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: decimales,
  }).format(valor);
}
