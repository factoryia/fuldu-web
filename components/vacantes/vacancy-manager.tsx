"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { Minus, Pencil, Plus, Trash2, X } from "lucide-react";

import {
  createVacancyAction,
  deleteVacancyAction,
  updateVacancyAction,
  updateVacancyCountAction,
  type VacancyFormState,
} from "@/lib/actions/vacantes";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { Vacancy } from "@/types";

const INICIAL: VacancyFormState = {};

/** Que formulario esta abierto: el de crear, el de editar una vacante, o ninguno. */
type Formulario = { modo: "crear" } | { modo: "editar"; vacante: Vacancy } | null;

/**
 * Las vacantes del negocio.
 *
 * Editar no abre otra pantalla: el mismo formulario de crear se rellena con la
 * vacante elegida, porque la diferencia entre las dos operaciones es un id, no
 * un flujo. El contador tiene ademas su +/- en la fila: cubrir un puesto es lo
 * que pasa todos los dias, y obligar a abrir el formulario entero para bajar
 * un numero es como se acaba con contadores desactualizados.
 */
export function VacancyManager({
  businessId,
  vacancies,
  filtrado,
  puedeEditar = true,
  puedeCrear = puedeEditar,
  puedeBorrar = puedeEditar,
}: {
  businessId: string;
  vacancies: Vacancy[];
  filtrado: boolean;
  /**
   * PUT_VACANTES: editar y cambiar los cupos. Quien solo consulta ve la lista
   * sin botones que el backend le iba a rechazar.
   */
  puedeEditar?: boolean;
  /** POST_VACANTES (permisos v2). Sin pasarlo, lo mismo que puedeEditar. */
  puedeCrear?: boolean;
  /** DELETE_VACANTES. */
  puedeBorrar?: boolean;
}) {
  const [formulario, setFormulario] = useState<Formulario>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // La fila cuyo formulario esta abierto se congela: el formulario guarda una
  // foto de la vacante, y mover el conteo o borrarla por debajo haria que
  // Guardar pisara ese cambio sin que se vea. PQRS resuelve lo mismo
  // escondiendo la fila; aqui, que el formulario vive aparte, se apagan sus
  // botones.
  const enEdicion = formulario?.modo === "editar" ? formulario.vacante.id : null;

  function borrar(v: Vacancy) {
    setError(null);
    startTransition(async () => {
      const r = await deleteVacancyAction(businessId, v.id);
      if (!r.ok) setError(r.message);
    });
  }

  function cambiarCupos(v: Vacancy, delta: number) {
    setError(null);
    startTransition(async () => {
      const r = await updateVacancyCountAction(businessId, v.id, v.vacancyCount + delta);
      if (!r.ok) setError(r.message);
    });
  }

  const acciones = (v: Vacancy) => !puedeEditar && !puedeBorrar ? null : (
    <div className="flex shrink-0 gap-1">
      {puedeEditar && (
      <Button
        variant="ghost"
        size="sm"
        disabled={v.id === enEdicion}
        aria-label={`Editar ${v.vacancyName}`}
        onClick={() => {
          setError(null);
          setFormulario({ modo: "editar", vacante: v });
        }}
      >
        <Pencil aria-hidden />
      </Button>
      )}
      {puedeBorrar && (
      <Button
        variant="ghost"
        size="sm"
        loading={pending}
        disabled={v.id === enEdicion}
        aria-label={`Eliminar ${v.vacancyName}`}
        title="La vacante desaparece de la lista; las personas que ya aplicaron no se avisan"
        onClick={() => borrar(v)}
      >
        {!pending && <Trash2 aria-hidden />}
      </Button>
      )}
    </div>
  );

  const cupos = (v: Vacancy) => !puedeEditar ? (
    <span className="text-sm font-medium tabular-nums">{v.vacancyCount}</span>
  ) : (
    <div className="flex items-center gap-1">
      <Button
        variant="ghost"
        size="sm"
        disabled={pending || v.vacancyCount === 0 || v.id === enEdicion}
        aria-label={`Quitar un cupo a ${v.vacancyName}`}
        onClick={() => cambiarCupos(v, -1)}
      >
        <Minus aria-hidden />
      </Button>
      <span
        className={
          v.vacancyCount === 0
            ? "min-w-6 text-center text-sm tabular-nums text-muted-foreground"
            : "min-w-6 text-center text-sm font-medium tabular-nums"
        }
      >
        {v.vacancyCount}
      </span>
      <Button
        variant="ghost"
        size="sm"
        disabled={pending || v.id === enEdicion}
        aria-label={`Sumar un cupo a ${v.vacancyName}`}
        onClick={() => cambiarCupos(v, 1)}
      >
        <Plus aria-hidden />
      </Button>
    </div>
  );

  return (
    <section>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-medium">Vacantes publicadas</h2>
        {puedeCrear && formulario === null && (
          <Button
            size="sm"
            onClick={() => {
              setError(null);
              setFormulario({ modo: "crear" });
            }}
          >
            <Plus aria-hidden />
            Nueva vacante
          </Button>
        )}
      </div>

      {error && (
        <div className="mb-4">
          <Alert variant="error">{error}</Alert>
        </div>
      )}

      {formulario && (
        <div className="mb-6">
          <VacancyForm
            key={formulario.modo === "editar" ? formulario.vacante.id : "crear"}
            businessId={businessId}
            vacante={formulario.modo === "editar" ? formulario.vacante : null}
            onCerrar={() => setFormulario(null)}
          />
        </div>
      )}

      {vacancies.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border px-4 py-8 text-center">
          {filtrado ? (
            <>
              <p className="text-sm">Ninguna vacante coincide con el filtro.</p>
              <p className="mx-auto mt-1 max-w-sm text-xs text-muted-foreground">
                Prueba con otra ciudad u otra sede, o quita los filtros para verlas todas.
              </p>
            </>
          ) : (
            <>
              <p className="text-sm">Todavia no tienes vacantes.</p>
              <p className="mx-auto mt-1 max-w-sm text-xs text-muted-foreground">
                Publica la primera y tus agentes podran contarles a los interesados que
                puestos hay abiertos y en que sede.
              </p>
              {puedeCrear && formulario === null && (
                <div className="mt-3">
                  <Button size="sm" onClick={() => setFormulario({ modo: "crear" })}>
                    <Plus aria-hidden />
                    Publicar la primera
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      ) : (
        <>
          {/* Movil */}
          <ul className="space-y-3 md:hidden">
            {vacancies.map((v) => (
              <li key={v.id} className="rounded-xl border border-border bg-card p-4 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <p className="truncate font-medium">{v.vacancyName}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {v.city} · {v.branch}
                    </p>
                  </div>
                  {acciones(v)}
                </div>
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-border pt-3">
                  <span className="text-xs text-muted-foreground">Numero de vacantes</span>
                  {cupos(v)}
                </div>
              </li>
            ))}
          </ul>

          {/* Escritorio */}
          <div className="hidden overflow-hidden rounded-xl border border-border md:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/50 text-left">
                  <th scope="col" className="px-4 py-2.5 font-medium text-muted-foreground">Ciudad</th>
                  <th scope="col" className="px-4 py-2.5 font-medium text-muted-foreground">Sede</th>
                  <th scope="col" className="px-4 py-2.5 font-medium text-muted-foreground">Vacante</th>
                  <th scope="col" className="px-4 py-2.5 font-medium text-muted-foreground">
                    Numero de vacantes
                  </th>
                  <th scope="col" className="px-4 py-2.5">
                    <span className="sr-only">Acciones</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {vacancies.map((v) => (
                  <tr key={v.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                    <td className="px-4 py-3">{v.city}</td>
                    <td className="px-4 py-3">{v.branch}</td>
                    <td className="px-4 py-3 font-medium">{v.vacancyName}</td>
                    <td className="px-4 py-3">{cupos(v)}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end">{acciones(v)}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}

/**
 * Alta y edicion comparten formulario: mismos campos, misma validacion. La
 * unica diferencia es a que accion se ata el submit.
 */
function VacancyForm({
  businessId,
  vacante,
  onCerrar,
}: {
  businessId: string;
  vacante: Vacancy | null;
  onCerrar: () => void;
}) {
  const action = vacante
    ? updateVacancyAction.bind(null, businessId, vacante.id)
    : createVacancyAction.bind(null, businessId);
  const [state, formAction, pending] = useActionState(action, INICIAL);

  useEffect(() => {
    if (state.savedAt) onCerrar();
  }, [state.savedAt, onCerrar]);

  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <h3 className="text-sm font-medium">
            {vacante ? `Editar ${vacante.vacancyName}` : "Nueva vacante"}
          </h3>
          <p className="text-xs text-muted-foreground">
            {vacante
              ? "Cambia la ficha o el numero de puestos abiertos."
              : "Di que puesto es, donde, y cuantos cupos hay."}
          </p>
        </div>
        <Button variant="ghost" size="sm" onClick={onCerrar} aria-label="Cerrar">
          <X aria-hidden />
        </Button>
      </div>

      <form action={formAction} className="space-y-4">
        {state.error && <Alert variant="error">{state.error}</Alert>}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Ciudad" htmlFor="city" error={state.fieldErrors?.city}>
            <Input
              id="city"
              name="city"
              placeholder="Medellin"
              defaultValue={state.values?.city ?? vacante?.city}
            />
          </Field>

          <Field label="Sede" htmlFor="branch" error={state.fieldErrors?.branch}>
            <Input
              id="branch"
              name="branch"
              placeholder="Sede centro"
              defaultValue={state.values?.branch ?? vacante?.branch}
            />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Nombre de la vacante"
            htmlFor="vacancyName"
            error={state.fieldErrors?.vacancyName}
          >
            <Input
              id="vacancyName"
              name="vacancyName"
              placeholder="Auxiliar de cocina"
              defaultValue={state.values?.vacancyName ?? vacante?.vacancyName}
            />
          </Field>

          <Field
            label="Numero de vacantes"
            htmlFor="vacancyCount"
            error={state.fieldErrors?.vacancyCount}
            hint="Con 0 la vacante queda publicada pero sin cupos."
          >
            <Input
              id="vacancyCount"
              name="vacancyCount"
              type="number"
              min={0}
              step={1}
              inputMode="numeric"
              defaultValue={state.values?.vacancyCount ?? String(vacante?.vacancyCount ?? 1)}
            />
          </Field>
        </div>

        <div className="flex gap-2">
          <Button type="submit" loading={pending}>
            {vacante ? "Guardar" : "Publicar"}
          </Button>
          <Button type="button" variant="ghost" onClick={onCerrar}>
            Cancelar
          </Button>
        </div>
      </form>
    </div>
  );
}
