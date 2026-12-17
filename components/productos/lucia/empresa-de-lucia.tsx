"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { definirEmpresaLuciaAction, quitarEmpresaLuciaAction } from "@/lib/actions/catalogo-lucia";
import { porcentaje, type ResumenIdentificacion } from "@/lib/identificacion-lucia";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

const fecha = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("es-CO", { day: "numeric", month: "short", year: "numeric" }) : "-";

/**
 * La empresa de Lucia del negocio, contra la que se identifica su catalogo.
 * Sale de la que defina un administrador o, si no hay, de la unica de su
 * catalogo oficial. No es la conexion de facturacion ni la toca, y no cambia
 * productos ni vinculos.
 */
export function EmpresaDeLucia({
  businessId,
  resumen,
  onCambio,
}: {
  businessId: string;
  resumen: ResumenIdentificacion;
  /** Despues de definir o quitar: recargar la tabla. */
  onCambio?: () => void;
}) {
  const router = useRouter();
  const [empresa, setEmpresa] = useState(resumen.empresaDefinida ?? resumen.empresaDeReferencia ?? "");
  const [error, setError] = useState<string | null>(null);
  const [guardando, startGuardado] = useTransition();
  const catalogo = resumen.empresasDelCatalogo.join(", ");

  function guardar(accion: () => Promise<{ ok: true } | { ok: false; message: string }>) {
    setError(null);
    startGuardado(async () => {
      const r = await accion();
      if (!r.ok) {
        setError(r.message);
        return;
      }
      router.refresh();
      onCambio?.();
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Empresa de Lucia del negocio</CardTitle>
        <CardDescription>
          Contra ella se comprueba cada vinculo. No depende de la facturacion con Lucia y cambiarla no toca productos
          ni vinculos: solo como se leen.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {resumen.origen === "DEFINIDA" && (
          <p>
            <span className="font-medium">Empresa {resumen.empresaDeReferencia}</span>, definida por un administrador el{" "}
            {fecha(resumen.empresaDefinidaEn)}. Un vinculo de otra empresa cuenta como de otra empresa.
            {catalogo && ` El catalogo trae: ${catalogo}.`}
          </p>
        )}
        {resumen.origen === "CATALOGO" && (
          <p>
            <span className="font-medium">Empresa {resumen.empresaDeReferencia}</span>: es la de todas las exportaciones
            oficiales aplicadas y de todos los vinculos. Puedes definirla para fijarla aunque despues llegue otra.
          </p>
        )}
        {resumen.origen === "AMBIGUA" && (
          <Alert variant="warning" title="El catalogo trae varias empresas y ninguna esta definida">
            Hay vinculos o exportaciones de las empresas {catalogo}. No se elige una al azar: {resumen.empresaSinDefinir.toLocaleString("es-CO")}{" "}
            productos ({porcentaje(resumen.empresaSinDefinir, resumen.comerciales)}) con codigo unico quedan con la
            empresa sin definir. Define cual es la del negocio; no se cuentan como pendientes de revision.
          </Alert>
        )}
        {resumen.origen === "SIN_CATALOGO" && (
          <p className="text-muted-foreground">
            Todavia no hay exportaciones de Lucia aplicadas ni vinculos. Puedes definir la empresa desde ya.
          </p>
        )}
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            guardar(() => definirEmpresaLuciaAction(businessId, empresa));
          }}
        >
          <label className="space-y-1">
            <span className="text-xs font-medium">Empresa en Lucia</span>
            <Input
              aria-label="Empresa en Lucia"
              className="w-32"
              inputMode="numeric"
              placeholder="4"
              value={empresa}
              onChange={(e) => setEmpresa(e.target.value)}
              maxLength={18}
            />
          </label>
          <Button type="submit" size="sm" disabled={guardando || !empresa.trim()}>
            {guardando ? "Guardando..." : resumen.origen === "DEFINIDA" ? "Cambiar" : "Definir"}
          </Button>
          {resumen.origen === "DEFINIDA" && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={guardando}
              onClick={() => guardar(() => quitarEmpresaLuciaAction(businessId))}
            >
              Quitar (usar la del catalogo)
            </Button>
          )}
        </form>
        {error && <Alert variant="error">{error}</Alert>}
      </CardContent>
    </Card>
  );
}
