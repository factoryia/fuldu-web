"use client";

import type { Borrador, Cambios } from "@/lib/promocion-editable";
import { AdminButton } from "@/components/admin/admin-button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SelectNative } from "@/components/ui/select-native";
import type { TipoDePromocion } from "@/types";

/** Los mismos topes que el backend (Promocion.MAX_NOMBRE y MAX_DESCRIPCION). */
const MAX_NOMBRE = 60;
const MAX_DESCRIPCION = 500;

/**
 * El editor de una promocion. Al cambiar un precio (F5) y en la revision del
 * CSV (F6) solo las reglas; en el formulario del producto (F8, `completo`)
 * tambien el nombre, la descripcion y si esta activa. Lo que se escribe se
 * lee con lib/promocion-editable; lo valida el backend.
 */
export function EditorDePromocion({
  id,
  cambios,
  onCambiar,
  onPrevisualizar,
  calculando,
  completo,
}: {
  /** Prefijo unico para los ids de los campos. */
  id: string;
  cambios: Cambios | Borrador;
  onCambiar: (parcial: Partial<Borrador>) => void;
  onPrevisualizar: () => void;
  calculando: boolean;
  /** Con nombre, descripcion y activa: la promocion entera. */
  completo?: boolean;
}) {
  const borrador = completo && "nombre" in cambios ? cambios : null;
  return (
    <section
      aria-label={borrador ? "La promocion" : "La promocion modificada"}
      className="space-y-4 rounded-lg border border-border px-4 py-4"
    >
      {borrador && (
        <div className="grid gap-4">
          <Field label="Nombre" htmlFor={`${id}-nombre`} hint={`Lo ve el cliente. Hasta ${MAX_NOMBRE} caracteres.`}>
            <Input
              value={borrador.nombre}
              maxLength={MAX_NOMBRE}
              onChange={(e) => onCambiar({ nombre: e.target.value })}
              className="admin-control h-10"
            />
          </Field>
          <Field
            label="Descripcion"
            htmlFor={`${id}-descripcion`}
            hint="Que incluye, en palabras del negocio. El texto no agrega condiciones: solo valen las de abajo."
          >
            <textarea
              value={borrador.descripcion}
              maxLength={MAX_DESCRIPCION}
              rows={3}
              onChange={(e) => onCambiar({ descripcion: e.target.value })}
              className="admin-control w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
            />
          </Field>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Tipo de descuento" htmlFor={`${id}-tipo`}>
          <SelectNative
            value={cambios.tipo}
            onChange={(e) => onCambiar({ tipo: e.target.value as TipoDePromocion, valor: "" })}
          >
            <option value="PORCENTAJE">Porcentaje</option>
            <option value="IMPORTE_POR_UNIDAD">Pesos por unidad</option>
          </SelectNative>
        </Field>
        <Field
          label={cambios.tipo === "PORCENTAJE" ? "Porcentaje" : "Descuento por unidad"}
          htmlFor={`${id}-valor`}
          hint={cambios.tipo === "PORCENTAJE" ? "Entero de 1 a 99" : "En pesos, por ejemplo 2.000"}
        >
          <Input
            inputMode="numeric"
            value={cambios.valor}
            onChange={(e) => onCambiar({ valor: e.target.value })}
            className="admin-control h-10"
          />
        </Field>
        <Field label="Cantidad minima" htmlFor={`${id}-minima`} hint="Vacia: desde una unidad">
          <Input
            inputMode="numeric"
            value={cambios.minima}
            onChange={(e) => onCambiar({ minima: e.target.value })}
            className="admin-control h-10"
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Desde" htmlFor={`${id}-desde`}>
            <Input
              type="date"
              value={cambios.desde}
              onChange={(e) => onCambiar({ desde: e.target.value })}
              className="admin-control h-10"
            />
          </Field>
          <Field label="Hasta" htmlFor={`${id}-hasta`}>
            <Input
              type="date"
              value={cambios.hasta}
              onChange={(e) => onCambiar({ hasta: e.target.value })}
              className="admin-control h-10"
            />
          </Field>
        </div>
      </div>
      {borrador && (
        <label className="flex gap-2 text-sm">
          <input
            type="checkbox"
            checked={borrador.activa}
            onChange={(e) => onCambiar({ activa: e.target.checked })}
            className="mt-0.5"
          />
          <span>
            Activa: se aplica en sus fechas. Inactiva se guarda como borrador y no se le cobra a nadie.
          </span>
        </label>
      )}
      <label className="flex gap-2 text-sm">
        <input
          type="checkbox"
          checked={cambios.acepto}
          onChange={(e) => onCambiar({ acepto: e.target.checked })}
          className="mt-0.5"
        />
        <span>
          Acepto las condiciones: la promocion se aplica a toda compra que las cumpla y el texto no agrega otras.
        </span>
      </label>
      <AdminButton type="button" variant="secondary" size="sm" loading={calculando} onClick={onPrevisualizar}>
        Previsualizar
      </AdminButton>
    </section>
  );
}
