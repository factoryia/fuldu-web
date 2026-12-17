/**
 * Avisos flotantes. Un banner verde entre dos tarjetas empuja el formulario
 * y se queda ahi hasta recargar. El toast dice lo mismo y se va solo.
 */

export type ToastVariant = "success" | "error" | "info";

export type ToastItem = {
  id: number;
  message: string;
  variant: ToastVariant;
};

type Listener = (items: ToastItem[]) => void;

let seq = 0;
let items: ToastItem[] = [];
const listeners = new Set<Listener>();

function emit() {
  for (const l of listeners) l(items);
}

function push(message: string, variant: ToastVariant) {
  const id = ++seq;
  items = [...items, { id, message, variant }];
  emit();
  window.setTimeout(() => dismiss(id), 4000);
  return id;
}

export function dismiss(id: number) {
  const next = items.filter((t) => t.id !== id);
  if (next.length === items.length) return;
  items = next;
  emit();
}

export const toast = Object.assign(
  (message: string, variant: ToastVariant = "success") => push(message, variant),
  {
    success: (message: string) => push(message, "success"),
    error: (message: string) => push(message, "error"),
    info: (message: string) => push(message, "info"),
  },
);

export function subscribeToasts(listener: Listener) {
  listeners.add(listener);
  listener(items);
  return () => {
    listeners.delete(listener);
  };
}
