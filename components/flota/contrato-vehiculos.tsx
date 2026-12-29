"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { Plus, X } from "lucide-react";

import { cambiarVehiculoDeContratoAction, getFaltasAction } from "@/lib/actions/flota";
import { EXIGE } from "@/lib/flota";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { SelectNative } from "@/components/ui/select-native";
import type { Contrato, FaltaDeContrato, Vehiculo } from "@/types";

const nombreDe = (v: Vehiculo) => [v.marca, v.linea, v.modelo].filter(Boolean).join(" ");

/** Con que vehiculos se presta un contrato, y que le falta a cada uno para cumplir lo que se exige. */
export function ContratoVehiculos({
  businessId,
  contrato,
  vehiculos,
  puedeEditar,
  onCerrar,
}: {
  businessId: string;
  contrato: Contrato;
  vehiculos: readonly Vehiculo[];
  puedeEditar: boolean;
  onCerrar: () => void;
}) {
  const [elegido, setElegido] = useState("");
  const [faltas, setFaltas] = useState<FaltaDeContrato[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [ocupado, startTransition] = useTransition();

  const puestos = contrato.vehiculos.join();
  useEffect(() => {
    let vigente = true;
    getFaltasAction(businessId, contrato.id).then((r) => {
      if (!vigente) return;
      if (r.ok) setFaltas(r.datos);
      else setError(r.message);
    });
    return () => {
      vigente = false;
    };
  }, [businessId, contrato.id, puestos]);

  const suyos = vehiculos.filter((v) => contrato.vehiculos.includes(v.id));
  const libres = vehiculos.filter((v) => v.estado !== "RETIRADO" && !contrato.vehiculos.includes(v.id));

  function cambiar(vehiculoId: string, poner: boolean) {
    setError(null);
    startTransition(async () => {
      const r = await cambiarVehiculoDeContratoAction(businessId, contrato.id, vehiculoId, poner);
      if (!r.ok) setError(r.message);
      else if (poner) setElegido("");
    });
  }

  return (
    <Dialog title={`Vehículos del contrato ${contrato.numero}`} onClose={onCerrar} size="lg">
      <div className="space-y-4">
        {error && <Alert variant="error">{error}</Alert>}
        {puedeEditar && (
          <div className="flex gap-2">
            <SelectNative
              className="min-w-0 flex-1"
              aria-label="Vehículo para agregar"
              value={elegido}
              onChange={(e) => setElegido(e.target.value)}
            >
              <option value="">Selecciona un vehículo</option>
              {libres.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.placa} · {nombreDe(v)}
                </option>
              ))}
            </SelectNative>
            <Button className="h-10" disabled={!elegido} loading={ocupado} onClick={() => cambiar(elegido, true)}>
              <Plus aria-hidden />
              Agregar
            </Button>
          </div>
        )}
        {suyos.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">Este contrato todavía no tiene vehículos.</p>
        ) : (
          <ul className="divide-y divide-border rounded-xl border border-border">
            {suyos.map((v) => (
              <li key={v.id} className="flex items-center gap-3 px-4 py-3">
                <span className="min-w-0 flex-1">
                  <Link href={`/flota/vehiculos/${v.id}`} className="text-sm font-medium hover:underline">
                    {v.placa}
                  </Link>
                  <span className="block text-xs text-muted-foreground">{nombreDe(v)}</span>
                  {faltas
                    .filter((f) => f.vehiculoId === v.id)
                    .map(({ requisito: r }) => (
                      <span key={r.id} className="mt-1 block">
                        <Badge variant={r.bloquea ? "danger" : "warning"}>No cumple: {r.mensaje ?? EXIGE[r.exige]}</Badge>
                      </span>
                    ))}
                </span>
                {puedeEditar && (
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-8 text-muted-foreground"
                    aria-label={`Quitar ${v.placa}`}
                    disabled={ocupado}
                    onClick={() => cambiar(v.id, false)}
                  >
                    <X aria-hidden />
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Dialog>
  );
}
