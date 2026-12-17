"use client";

import { useMemo, useState } from "react";
import { FlaskConical } from "lucide-react";

import {
  DemoDeAbastecimiento,
  SEDES_DE_EJEMPLO,
  pedidoSugeridoDeEjemplo,
} from "@/lib/demo-de-abastecimiento";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Tabs } from "@/components/ui/tabs";
import { AbastecimientoDeSede } from "./abastecimiento-de-sede";
import { AlistamientoDeBodega } from "./alistamiento-de-bodega";
import { ControlDePedidos } from "./control-de-pedidos";

type Paso = "sede" | "control" | "bodega";

/**
 * Recorrido completo con datos de ejemplo, para ensenarlo: la sede arma y envia
 * su pedido (Abastecimiento), compras aprueba los de todas las sedes (Control)
 * y la bodega alista y registra el despacho (Bodega). Nada se guarda: se pierde
 * al recargar.
 */
export function DemoDeAbastecimientoCompleto({ hoy }: { hoy: string }) {
  const [version, setVersion] = useState(0);
  // Solo para volver a pintar cuando la demostracion cambia por dentro.
  const [, setCambios] = useState(0);
  const [demo, setDemo] = useState(
    () => new DemoDeAbastecimiento(hoy, () => setCambios((c) => c + 1)),
  );
  const [paso, setPaso] = useState<Paso>("sede");
  const inicial = useMemo(() => pedidoSugeridoDeEjemplo("31", hoy), [hoy]);

  return (
    <div className="space-y-4">
      <Alert variant="info">
        <span className="flex flex-wrap items-center gap-2">
          <FlaskConical className="size-4" aria-hidden />
          Demostración con datos inventados de 4 sedes y una bodega. Nada se
          guarda: al recargar vuelve a empezar.
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setCambios(0);
              setDemo(
                new DemoDeAbastecimiento(hoy, () => setCambios((c) => c + 1)),
              );
              setVersion((v) => v + 1);
            }}
          >
            Empezar de nuevo
          </Button>
        </span>
      </Alert>

      <Tabs
        tabs={[
          { id: "sede", label: "1. Abastecimiento (la sede pide)" },
          { id: "control", label: "2. Control (compras aprueba)" },
          { id: "bodega", label: "3. Bodega (alista y despacha)" },
        ]}
        active={paso}
        onChange={(id) => setPaso(id as Paso)}
      />

      <div hidden={paso !== "sede"}>
        <p className="mb-3 text-sm text-muted-foreground">
          Elige una sede. En «Vas a pedir» ya viene lo que sugerimos: cámbialo
          si quieres (pásate del máximo en un insumo para ver la justificación)
          y pulsa «Confirmar pedido». Chipichape y Unicentro ya enviaron el
          suyo.
        </p>
        <AbastecimientoDeSede
          key={version}
          businessId="demo"
          sedes={SEDES_DE_EJEMPLO}
          sedeInicial="31"
          inicial={inicial}
          acciones={demo.deSede}
        />
      </div>

      {paso === "control" && (
        <>
          <p className="text-sm text-muted-foreground">
            Elige las sedes que salen juntas, decide las alertas y pulsa
            «Aprobar y pasar a bodega». Para devolver un pedido o verlo insumo
            por insumo, ábrelo en «Todos los pedidos».
          </p>
          <ControlDePedidos
            key={version}
            businessId="demo"
            pedidos={demo.resumenes()}
            puedeDecidir
            acciones={demo.deControl}
            alIrABodega={() => setPaso("bodega")}
          />
        </>
      )}

      {paso === "bodega" && (
        <>
          <p className="text-sm text-muted-foreground">
            Lo que Compras aprobó, por insumo y por sede. Marca «Listo» lo que
            alistes y pulsa «Registrar despacho». Después, por cada sede: el
            número del POS, la tirilla firmada, la planilla de calidad y
            «Enviar traslado».
          </p>
          <AlistamientoDeBodega
            key={version}
            businessId="demo"
            pedidos={demo.resumenes()}
            puedeDespachar
            acciones={demo.deControl}
            traslados={demo.deTraslado}
            tirillaEn={null}
          />
        </>
      )}
    </div>
  );
}
