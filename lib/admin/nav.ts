import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  Globe,
  Home,
  Settings,
  ShoppingCart,
  Store,
  Users,
  Wallet,
} from "lucide-react";

export type AdminNavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  children?: { href: string; label: string }[];
};

export type AdminNavSection = {
  title?: string;
  items: AdminNavItem[];
};

export const ADMIN_NAV: AdminNavSection[] = [
  {
    items: [{ href: "/admin", label: "Inicio", icon: Home }],
  },
  {
    title: "MENU",
    items: [
      {
        href: "/admin/productos",
        label: "Tienda",
        icon: Store,
        children: [
          { href: "/admin/productos", label: "Productos" },
          { href: "/admin/categorias", label: "Categorias" },
          { href: "/admin/colecciones", label: "Colecciones" },
          { href: "/admin/prioridades", label: "Prioridades" },
          { href: "/admin/promociones", label: "Promociones" },
          { href: "/admin/condiciones-comerciales", label: "Condiciones comerciales" },
          { href: "/admin/inventario", label: "Inventario" },
          { href: "/admin/envios", label: "Envios" },
        ],
      },
      { href: "/admin/sitios", label: "Sitios", icon: Globe },
      { href: "/admin/pedidos", label: "Pedidos", icon: ShoppingCart },
      { href: "/admin/finanzas", label: "Finanzas", icon: Wallet },
      { href: "/admin/clientes", label: "Clientes", icon: Users },
      // Sin "Marketing": era una maqueta sin backend (tablas vacias fijas en el
      // codigo, sin permisos ni datos del negocio). Ver app/(app)/admin/marketing/layout.tsx.
      { href: "/admin/analitica", label: "Analitica", icon: BarChart3 },
    ],
  },
];

export const ADMIN_FOOTER = [
  { href: "/admin/ajustes", label: "Ajustes", icon: Settings },
] as const;

/** Etiquetas de estado para badges del admin. */
export const STATUS_LABELS = {
  published: "Publicado",
  draft: "Borrador",
  hidden: "Oculto",
  paid: "Pagado",
  pending: "Pendiente",
  cancelled: "Cancelado",
  delivered: "Entregado",
  active: "Activo",
  inactive: "Inactivo",
  fulfilled: "Enviado",
  low: "Stock bajo",
  out: "Agotado",
} as const;

export type StatusTone =
  | "published"
  | "draft"
  | "hidden"
  | "paid"
  | "pending"
  | "cancelled"
  | "delivered"
  | "active"
  | "inactive"
  | "fulfilled"
  | "low"
  | "out"
  | "neutral";
