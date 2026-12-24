"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FileText, MessageSquareText, PartyPopper, Pencil, Plus, Trash2, Upload } from "lucide-react";

import { confirmar } from "@/lib/confirmar";
import {
  borrarPaqueteAction,
  guardarConfirmacionAction,
  guardarFotosDePaqueteAction,
  guardarPaqueteAction,
  pdfDeDecoracionesAction,
  quitarPdfDeDecoracionesAction,
  subirPdfDeDecoracionesAction,
} from "@/lib/actions/reservas";
import { aCentavos, elementos, pesos } from "@/lib/reservas-decoracion";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { GaleriaDeFotos } from "@/components/ui/galeria-de-fotos";
import type { DecorationPackage, ReservationConfirmation } from "@/types";

const DURACIONES = [
  { valor: "", texto: "No mostrar hora de salida" },
  { valor: "60", texto: "1 hora" },
  { valor: "90", texto: "1 hora y media" },
  { valor: "120", texto: "2 horas" },
  { valor: "150", texto: "2 horas y media" },
  { valor: "180", texto: "3 horas" },
  { valor: "240", texto: "4 horas" },
];

const textareaClass = "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm";

/**
 * Paquetes de decoracion y lo que va en el resumen de cada reserva.
 *
 * Con esto el agente reconoce la decoracion por su nombre, sabe su precio y
 * calcula el abono sin pasar al cliente con un asesor (Pachamama, 16 oct 2026).
 */
export function DecoracionesEnModal({
  businessId,
  paquetes,
  confirmacion,
  puedeEditar,
  puedeConfirmacion = puedeEditar,
}: {
  businessId: string;
  paquetes: DecorationPackage[];
  confirmacion: ReservationConfirmation;
  /** Los paquetes y el PDF de decoraciones (DECORACIONES). */
  puedeEditar: boolean;
  /** El resumen que recibe el cliente (PUT_AJUSTES_RESERVAS, permisos v2). */
  puedeConfirmacion?: boolean;
}) {
  const [abierto, setAbierto] = useState(false);

  return (
    <>
      <Button type="button" variant="secondary" onClick={() => setAbierto(true)}>
        <PartyPopper className="size-4" aria-hidden />
        Decoraciones y resumen
      </Button>

      {abierto && (
        <Dialog
          title="Decoraciones y resumen de la reserva"
          description="Lo que el agente ofrece, cuanto cuesta, cuanto se abona y lo que recibe el cliente al reservar."
          onClose={() => setAbierto(false)}
          size="lg"
        >
          <div className="w-full space-y-5">
            <Paquetes businessId={businessId} paquetes={paquetes} puedeEditar={puedeEditar} />
            <PdfDeDecoraciones businessId={businessId} puedeEditar={puedeEditar} />
            <Confirmacion businessId={businessId} inicial={confirmacion} puedeEditar={puedeConfirmacion} />
          </div>
        </Dialog>
      )}
    </>
  );
}

function Paquetes({
  businessId,
  paquetes,
  puedeEditar,
}: {
  businessId: string;
  paquetes: DecorationPackage[];
  puedeEditar: boolean;
}) {
  const router = useRouter();
  const [editando, setEditando] = useState<string | "nuevo" | null>(null);
  const [borrando, startBorrar] = useTransition();

  const borrar = async (p: DecorationPackage) => {
    if (!(await confirmar({
      titulo: `¿Borrar el paquete "${p.name}"?`,
      detalle: "Las reservas que ya lo tienen lo conservan.",
      accion: "Borrar paquete",
      peligro: true,
    }))) return;
    startBorrar(async () => {
      const r = await borrarPaqueteAction(businessId, p.id);
      if (!r.ok) toast.error(r.message);
      else {
        toast.success("Paquete borrado.");
        router.refresh();
      }
    });
  };

  return (
    <section className="overflow-hidden rounded-xl border border-border">
      <header className="flex items-start justify-between gap-3 border-b border-border px-4 py-3">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-medium">
            <PartyPopper className="size-4 text-muted-foreground" aria-hidden />
            Paquetes de decoracion
          </h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            El agente los reconoce por el nombre, da el precio y el abono exactos y manda cada uno en su
            propia ficha con su foto.
          </p>
        </div>
        {puedeEditar && editando !== "nuevo" && (
          <Button size="sm" variant="secondary" onClick={() => setEditando("nuevo")}>
            <Plus aria-hidden />
            Agregar
          </Button>
        )}
      </header>

      <ul className="grid gap-3 p-3 sm:grid-cols-2" aria-label="Decoraciones">
        {editando === "nuevo" && (
          <li className="rounded-xl border border-border p-3 sm:col-span-2">
            <FormularioDePaquete businessId={businessId} onListo={() => setEditando(null)} />
          </li>
        )}
        {paquetes.length === 0 && editando !== "nuevo" && (
          <li className="px-4 py-6 text-center text-xs text-muted-foreground sm:col-span-2">
            Todavia no hay paquetes. Sin ellos el agente no sabe precios y no puede calcular el abono.
          </li>
        )}
        {paquetes.map((p) =>
          editando === p.id ? (
            <li key={p.id} className="rounded-xl border border-border p-3 sm:col-span-2">
              <FormularioDePaquete businessId={businessId} paquete={p} onListo={() => setEditando(null)} />
            </li>
          ) : (
            <li key={p.id} className="flex flex-col overflow-hidden rounded-xl border border-border bg-card">
              <TarjetaDeFotos nombre={p.name} fotos={p.photos ?? []} />
              <div className="flex flex-1 flex-col gap-1 p-3">
                <p className="text-sm font-medium">
                  {p.name}
                  {!p.active && (
                    <span className="ml-2 rounded-full bg-muted px-2 py-0.5 text-[11px] font-normal text-muted-foreground">
                      Pausado
                    </span>
                  )}
                </p>
                <p className="text-sm font-semibold">{pesos(p.priceCents)}</p>
                <p className="text-xs text-muted-foreground">
                  Abono del {p.depositPercent} %: {pesos(p.depositCents)}
                </p>
                {p.items.length > 0 && (
                  <ul className="mt-1 space-y-0.5 text-xs text-muted-foreground">
                    {p.items.map((i) => (
                      <li key={i}>✔️ {i}</li>
                    ))}
                  </ul>
                )}
                {puedeEditar && (
                  <div className="mt-auto flex justify-end gap-1 pt-2">
                    <Button variant="ghost" size="sm" onClick={() => setEditando(p.id)} aria-label={`Editar ${p.name}`}>
                      <Pencil aria-hidden />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => borrar(p)}
                      loading={borrando}
                      aria-label={`Borrar ${p.name}`}
                    >
                      {!borrando && <Trash2 aria-hidden />}
                    </Button>
                  </div>
                )}
              </div>
            </li>
          ),
        )}
      </ul>
    </section>
  );
}

function FormularioDePaquete({
  businessId,
  paquete,
  onListo,
}: {
  businessId: string;
  paquete?: DecorationPackage;
  onListo: () => void;
}) {
  const router = useRouter();
  const [nombre, setNombre] = useState(paquete?.name ?? "");
  const [items, setItems] = useState(paquete?.items.join("\n") ?? "");
  const [precio, setPrecio] = useState(paquete ? String(Math.round(paquete.priceCents / 100)) : "");
  const [abono, setAbono] = useState(String(paquete?.depositPercent ?? 50));
  const [activo, setActivo] = useState(paquete?.active ?? true);
  const [error, setError] = useState<string | null>(null);
  const [guardando, startGuardar] = useTransition();
  const fotos = useRef<HTMLFormElement>(null);

  const centavos = aCentavos(precio);
  const porcentaje = Number(abono);
  const vistaAbono =
    centavos != null && Number.isFinite(porcentaje)
      ? pesos(Math.round(((centavos / 100) * porcentaje) / 100) * 100)
      : null;

  const guardar = () =>
    startGuardar(async () => {
      setError(null);
      if (!nombre.trim()) return setError("Ponle un nombre.");
      if (centavos == null) return setError("Escribe el precio, por ejemplo 400.000.");
      if (!Number.isInteger(porcentaje) || porcentaje < 0 || porcentaje > 100) {
        return setError("El abono es un porcentaje de 0 a 100.");
      }
      const r = await guardarPaqueteAction(businessId, paquete?.id ?? null, {
        name: nombre.trim(),
        items: elementos(items),
        priceCents: centavos,
        depositPercent: porcentaje,
        active: activo,
      });
      if (!r.ok) return setError(r.message);
      if (fotos.current) {
        const f = await guardarFotosDePaqueteAction(businessId, r.paquete.id, new FormData(fotos.current));
        if (!f.ok) {
          toast.error(`El paquete se guardó, pero las fotos no: ${f.message}`);
          router.refresh();
          return;
        }
      }
      toast.success("Paquete guardado.");
      router.refresh();
      onListo();
    });

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_9rem_6rem]">
        <Field label="Nombre" htmlFor="paquete-nombre">
          <Input id="paquete-nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={120} />
        </Field>
        <Field label="Precio" htmlFor="paquete-precio">
          <Input
            id="paquete-precio"
            inputMode="numeric"
            placeholder="400.000"
            value={precio}
            onChange={(e) => setPrecio(e.target.value)}
          />
        </Field>
        <Field label="Abono %" htmlFor="paquete-abono">
          <Input
            id="paquete-abono"
            type="number"
            min={0}
            max={100}
            value={abono}
            onChange={(e) => setAbono(e.target.value)}
          />
        </Field>
      </div>
      {vistaAbono && <p className="text-xs text-muted-foreground">El cliente abona {vistaAbono} para separarla.</p>}
      <Field label="Que incluye" htmlFor="paquete-items" hint="Un elemento por linea. Salen con ✔️ en el resumen.">
        <textarea
          id="paquete-items"
          value={items}
          onChange={(e) => setItems(e.target.value)}
          rows={4}
          className={textareaClass}
        />
      </Field>
      <form ref={fotos} onSubmit={(e) => e.preventDefault()} className="space-y-2">
        <span className="text-sm font-medium leading-none">
          Fotos <span className="font-normal text-muted-foreground">(de 1 a 4; la primera es la principal)</span>
        </span>
        <GaleriaDeFotos
          existentes={paquete?.photos ?? []}
          max={4}
          que={{ singular: "Una decoración", de: "de la decoración" }}
        />
      </form>
      <label className="flex cursor-pointer items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={activo}
          onChange={(e) => setActivo(e.target.checked)}
          className="size-4 accent-[var(--primary)]"
        />
        El agente lo ofrece
      </label>
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button variant="secondary" size="sm" onClick={onListo}>
          Cancelar
        </Button>
        <Button size="sm" onClick={guardar} loading={guardando}>
          Guardar paquete
        </Button>
      </div>
    </div>
  );
}

function Confirmacion({
  businessId,
  inicial,
  puedeEditar,
}: {
  businessId: string;
  inicial: ReservationConfirmation;
  puedeEditar: boolean;
}) {
  const router = useRouter();
  const [duracion, setDuracion] = useState(inicial.durationMinutes?.toString() ?? "");
  const [pagos, setPagos] = useState(inicial.paymentInstructions ?? "");
  const [politicas, setPoliticas] = useState(inicial.policies ?? "");
  const [guardando, startGuardar] = useTransition();

  const guardar = () =>
    startGuardar(async () => {
      const r = await guardarConfirmacionAction(businessId, {
        durationMinutes: duracion ? Number(duracion) : null,
        paymentInstructions: pagos.trim() || null,
        policies: politicas.trim() || null,
      });
      if (!r.ok) toast.error(r.message);
      else {
        toast.success("Resumen guardado.");
        router.refresh();
      }
    });

  return (
    <section className="overflow-hidden rounded-xl border border-border">
      <header className="border-b border-border px-4 py-3">
        <h3 className="flex items-center gap-2 text-sm font-medium">
          <MessageSquareText className="size-4 text-muted-foreground" aria-hidden />
          Resumen que recibe el cliente
        </h3>
        <p className="mt-0.5 text-xs text-muted-foreground">
          fuldu arma el resumen con la fecha, la hora, las personas, el motivo y la decoracion. Esto es lo que le
          agrega tu negocio.
        </p>
      </header>
      <div className="space-y-3 px-4 py-3">
        <Field label="Cuanto dura una reserva" htmlFor="conf-duracion" hint="Para mostrar 5:00 pm – 7:00 pm.">
          <select
            id="conf-duracion"
            value={duracion}
            onChange={(e) => setDuracion(e.target.value)}
            disabled={!puedeEditar}
            className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm"
          >
            {DURACIONES.map((d) => (
              <option key={d.valor} value={d.valor}>
                {d.texto}
              </option>
            ))}
          </select>
        </Field>
        <Field
          label="Medios de pago del abono"
          htmlFor="conf-pagos"
          hint="Salen debajo del abono cuando la reserva tiene decoracion."
        >
          <textarea
            id="conf-pagos"
            value={pagos}
            onChange={(e) => setPagos(e.target.value)}
            disabled={!puedeEditar}
            rows={3}
            className={textareaClass}
          />
        </Field>
        <Field label="Al final del resumen" htmlFor="conf-politicas" hint="Tiempo de espera, politicas y condiciones.">
          <textarea
            id="conf-politicas"
            value={politicas}
            onChange={(e) => setPoliticas(e.target.value)}
            disabled={!puedeEditar}
            rows={7}
            className={textareaClass}
          />
        </Field>
        {puedeEditar && (
          <div className="flex justify-end">
            <Button size="sm" onClick={guardar} loading={guardando}>
              Guardar resumen
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}

/** La foto de la tarjeta, como las de productos: la principal grande y el resto en miniatura. */
function TarjetaDeFotos({ nombre, fotos }: { nombre: string; fotos: { key: string; url: string | null }[] }) {
  const [actual, setActual] = useState(0);
  const visibles = fotos.filter((f) => f.url);
  if (visibles.length === 0) {
    return (
      <div className="flex aspect-[4/3] items-center justify-center bg-muted/50">
        <PartyPopper className="size-6 text-muted-foreground" aria-hidden />
      </div>
    );
  }
  const foto = visibles[Math.min(actual, visibles.length - 1)]!;
  return (
    <div className="relative">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={foto.url!} alt={nombre} className="aspect-[4/3] w-full object-cover" />
      {visibles.length > 1 && (
        <div className="absolute inset-x-0 bottom-2 flex justify-center gap-1.5">
          {visibles.map((f, i) => (
            <button
              key={f.key}
              type="button"
              aria-label={`Ver la foto ${i + 1} de ${nombre}`}
              aria-pressed={i === actual}
              onClick={() => setActual(i)}
              className={`size-2 rounded-full shadow ${i === actual ? "bg-white" : "bg-white/50"}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * El PDF de decoraciones: el agente lo manda cuando el cliente pide el
 * catálogo (Pachamama, 22 oct 2026).
 */
function PdfDeDecoraciones({ businessId, puedeEditar }: { businessId: string; puedeEditar: boolean }) {
  const [pdf, setPdf] = useState<{ name: string; url: string } | null | undefined>(undefined);
  const [ocupado, startOcupado] = useTransition();
  const archivo = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let vivo = true;
    void pdfDeDecoracionesAction(businessId).then((p) => vivo && setPdf(p));
    return () => {
      vivo = false;
    };
  }, [businessId]);

  const subir = (f: File) =>
    startOcupado(async () => {
      const fd = new FormData();
      fd.append("pdf", f);
      const r = await subirPdfDeDecoracionesAction(businessId, fd);
      if (!r.ok) return void toast.error(r.message);
      setPdf(r.pdf);
      toast.success("PDF cargado. El agente lo envía cuando se lo pidan.");
    });

  // La pregunta va fuera de la transicion: mientras se decide no hay nada guardandose.
  const quitar = async () => {
    if (!(await confirmar({
      titulo: "¿Quitar el PDF de decoraciones?",
      detalle: "El agente ya no lo podrá enviar.",
      accion: "Quitar PDF",
      peligro: true,
    }))) return;
    startOcupado(async () => {
      const r = await quitarPdfDeDecoracionesAction(businessId);
      if (!r.ok) return void toast.error(r.message);
      setPdf(null);
    });
  };

  return (
    <section className="rounded-xl border border-border p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-medium">
            <FileText className="size-4 text-muted-foreground" aria-hidden />
            PDF de decoraciones
          </h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            El catálogo completo. El agente lo envía cuando el cliente pide el PDF o el catálogo.
          </p>
          {pdf === undefined ? null : pdf ? (
            <a href={pdf.url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-sm underline">
              {pdf.name}
            </a>
          ) : (
            <p className="mt-2 text-xs text-muted-foreground">Todavía no hay PDF cargado.</p>
          )}
        </div>
        {puedeEditar && (
          <div className="flex gap-1">
            <Button size="sm" variant="secondary" onClick={() => archivo.current?.click()} loading={ocupado}>
              {!ocupado && <Upload aria-hidden />}
              {pdf ? "Reemplazar" : "Subir PDF"}
            </Button>
            {pdf && (
              <Button size="sm" variant="ghost" onClick={quitar} aria-label="Quitar el PDF de decoraciones">
                <Trash2 aria-hidden />
              </Button>
            )}
          </div>
        )}
      </div>
      <input
        ref={archivo}
        type="file"
        accept="application/pdf"
        aria-label="Archivo PDF de decoraciones"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) subir(f);
        }}
      />
    </section>
  );
}
