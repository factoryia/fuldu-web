"use client"

import { Toaster as Sonner, ToasterProps } from "sonner"

// Nextly fuerza el tema claro (ThemeProvider forcedTheme="light"), asi que el
// toaster no lee next-themes: va siempre en claro.
const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="light"
      className="toaster group"
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
        } as React.CSSProperties
      }
      {...props}
    />
  )
}

export { Toaster }
