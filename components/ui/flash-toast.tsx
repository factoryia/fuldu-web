"use client";

import { useEffect } from "react";

import { toast, type ToastVariant } from "@/lib/toast";

/**
 * Un toast disparado al montar: el resultado de un dialogo OAuth que vuelve
 * a la pagina con un query param. El servidor no puede abrir un toast.
 */
export function FlashToast({
  variant,
  message,
}: {
  variant: ToastVariant;
  message: string;
}) {
  useEffect(() => {
    toast(message, variant);
  }, [variant, message]);
  return null;
}
