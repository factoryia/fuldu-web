"use client";

import { useRef, useState, type PointerEvent } from "react";
import { Eraser } from "lucide-react";

import { Button } from "@/components/ui/button";

const ANCHO = 900;
const ALTO = 300;

/** Donde se firma con el dedo o el mouse. El dibujo tiene tamano fijo: girar el celular no lo borra. */
export function Firma({ onFirma }: { onFirma: (firma: Blob | null) => void }) {
  const lienzo = useRef<HTMLCanvasElement>(null);
  const trazando = useRef(false);
  const [firmado, setFirmado] = useState(false);

  function punto(e: PointerEvent<HTMLCanvasElement>) {
    const caja = e.currentTarget.getBoundingClientRect();
    return [((e.clientX - caja.left) * ANCHO) / caja.width, ((e.clientY - caja.top) * ALTO) / caja.height] as const;
  }

  function empezar(e: PointerEvent<HTMLCanvasElement>) {
    const ctx = e.currentTarget.getContext("2d");
    if (!ctx) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    if (!firmado) {
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, ANCHO, ALTO);
    }
    ctx.strokeStyle = "#111";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(...punto(e));
    trazando.current = true;
  }

  function seguir(e: PointerEvent<HTMLCanvasElement>) {
    if (!trazando.current) return;
    const ctx = e.currentTarget.getContext("2d");
    ctx?.lineTo(...punto(e));
    ctx?.stroke();
    // Un toque suelto no es una firma.
    if (!firmado) setFirmado(true);
  }

  function soltar(e: PointerEvent<HTMLCanvasElement>) {
    if (!trazando.current) return;
    trazando.current = false;
    if (firmado) e.currentTarget.toBlob((b) => onFirma(b), "image/png");
  }

  function limpiar() {
    lienzo.current?.getContext("2d")?.clearRect(0, 0, ANCHO, ALTO);
    setFirmado(false);
    onFirma(null);
  }

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="text-sm font-medium">Firma *</span>
        <Button type="button" size="sm" variant="ghost" onClick={limpiar} disabled={!firmado}>
          <Eraser aria-hidden />
          Limpiar
        </Button>
      </div>
      <canvas
        ref={lienzo}
        width={ANCHO}
        height={ALTO}
        role="img"
        aria-label="Recuadro para firmar"
        className="aspect-[3/1] w-full touch-none rounded-lg border border-dashed border-border bg-white"
        onPointerDown={empezar}
        onPointerMove={seguir}
        onPointerUp={soltar}
        onPointerCancel={soltar}
      />
      <p className="mt-1 text-xs text-muted-foreground">Firma con el dedo o el mouse.</p>
    </div>
  );
}
