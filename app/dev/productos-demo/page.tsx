import { notFound } from "next/navigation";

import { ProductoFormularioPagina } from "@/components/admin/producto-formulario-pagina";
import { CategoriaProductos } from "@/components/admin/categoria-productos";
import { CategoriasAdmin } from "@/components/admin/categorias-admin";
import { ProductosAdmin } from "@/components/admin/productos-admin";
import { ColeccionesAdmin } from "@/components/admin/colecciones-admin";
import { ProductoDetalleAdmin } from "@/components/admin/producto-detalle-admin";
import { ColeccionEditor } from "@/components/admin/coleccion-editor";
import {
  facetasDe,
  sugerenciasDeFicha,
} from "@/lib/productos-ficha";
import type { Product, ProductCategoryNode } from "@/types";

export const metadata = { title: "Productos (demo)" };

const p = (title: string, extra: Partial<Product> = {}): Product => ({
  id: title,
  sku: title.toLowerCase().replace(/\s+/g, "-"),
  title,
  description: null,
  priceCents: 4_500_000,
  salePriceCents: null,
  currency: "COP",
  available: true,
  published: true,
  category: null,
  imageUrl: null,
  stockQuantity: null,
  updatedAt: "2026-10-12",
  brand: null,
  unit: "UNIDAD",
  unitShort: "und",
  attributes: [],
  ...extra,
});

const categoria = (name: string, children: ProductCategoryNode[] = []): ProductCategoryNode => ({
  id: name,
  name,
  slug: name.toLowerCase(),
  parentId: null,
  position: 0,
  products: 1,
  createdAt: "2026-12-29",
  children,
});

const ARBOL = [categoria("Calzado", [categoria("Tenis"), categoria("Botas")]), categoria("Alimentos")];

const PRODUCTOS: Product[] = [
  p("Tenis Air Max", {
    category: "Calzado",
    brand: "Nike",
    stockQuantity: 12,
    priceCents: 54_000_000,
    attributes: [
      { name: "Talla", value: "42" },
      { name: "Color", value: "Blanco" },
    ],
  }),
  p("Tenis Samba", {
    category: "Calzado",
    brand: "Adidas",
    stockQuantity: 3,
    priceCents: 48_000_000,
    salePriceCents: 42_000_000,
    attributes: [
      { name: "Talla", value: "40" },
      { name: "Color", value: "Negro" },
    ],
  }),
  p("Café de origen", {
    category: "Bebidas",
    brand: "Juan Valdez",
    stockQuantity: 25,
    unit: "KG",
    unitShort: "kg",
    priceCents: 6_400_000,
    attributes: [
      { name: "Tostión", value: "Media" },
      { name: "Origen", value: "Huila" },
    ],
  }),
  p("Camiseta básica", {
    category: "Ropa",
    brand: "Urbrands",
    stockQuantity: 0,
    attributes: [
      { name: "Talla", value: "M" },
      { name: "Material", value: "Algodón" },
    ],
  }),
  p("Asesoría de imagen", { published: false, priceCents: 15_000_000 }),
  p("Kit de maquillaje", {
    category: "Maquillaje",
    brand: "Atenea",
    stockQuantity: 8,
    imageUrl:
      "https://catalinavivas.com/rails/active_storage/blobs/proxy/eyJfcmFpbHMiOnsiZGF0YSI6MzM0Nzg4OSwicHVyIjoiYmxvYl9pZCJ9fQ==--2b5d0ccf08fac6e373f7d4786008d186c7589b09/Atenea-Ecommerce-Enero10026-1080.webp",
    images: [
      "https://catalinavivas.com/rails/active_storage/blobs/proxy/eyJfcmFpbHMiOnsiZGF0YSI6MzM0Nzg4OSwicHVyIjoiYmxvYl9pZCJ9fQ==--2b5d0ccf08fac6e373f7d4786008d186c7589b09/Atenea-Ecommerce-Enero10026-1080.webp",
      "https://catalinavivas.com/rails/active_storage/blobs/proxy/eyJfcmFpbHMiOnsiZGF0YSI6MzM0Nzg2OCwicHVyIjoiYmxvYl9pZCJ9fQ==--c329b97f30edb841ecf1aa74a7a4b75b436361b6/LIPSTICKBALM-1ST.SCENE-INGREDIENTES.webp",
      "https://catalinavivas.com/rails/active_storage/blobs/proxy/eyJfcmFpbHMiOnsiZGF0YSI6MzM0Nzg2MiwicHVyIjoiYmxvYl9pZCJ9fQ==--01767e3a6f5fe1973894790ec9eb72e45a3e6791/OT_00011025_ECATENEA_07363.webp",
    ].map((url, i) => ({ key: "demo/" + i, url })),
    description: "Tres productos de Atenea para un look completo.",
    attributes: [{ name: "Contenido", value: "3 piezas" }],
  }),
];

const COLECCIONES = [
  {
    id: "c1",
    name: "Navidad",
    slug: "navidad",
    description: "Lo de diciembre",
    published: true,
    productIds: [] as string[],
    createdAt: "",
  },
  {
    id: "c2",
    name: "Mas vendidos",
    slug: "mas-vendidos",
    description: "",
    published: false,
    productIds: [] as string[],
    createdAt: "",
  },
];

/** Demo de la tabla y el formulario de productos con datos de prueba. En produccion no existe. */
export default async function ProductosDemoPage({
  searchParams,
}: {
  searchParams: Promise<{ vista?: string }>;
}) {
  if (process.env.NODE_ENV === "production") notFound();
  const { vista } = await searchParams;
  COLECCIONES[0].productIds = [PRODUCTOS[0].id, PRODUCTOS[2].id];
  COLECCIONES[1].productIds = [PRODUCTOS[2].id];
  if (vista === "categorias") return <CategoriasAdmin businessId="demo" categorias={ARBOL} puedeEditar />;
  if (vista === "categoria") {
    return (
      <CategoriaProductos
        businessId="demo"
        categoriaId="Calzado"
        arbol={ARBOL}
        productos={PRODUCTOS.map((x, i) => {
          const hoja = ["Tenis", "Tenis", "Calzado", null][i % 4];
          return {
            id: x.id,
            sku: x.sku,
            title: x.title,
            brand: x.brand,
            published: x.published,
            priceCents: x.priceCents,
            categoryId: hoja,
            category: hoja ?? "Bodega 2023",
          };
        })}
        puedeEditar
      />
    );
  }
  if (vista === "form") {
    return (
      <ProductoFormularioPagina
        businessId="demo"
        producto={PRODUCTOS[2]}
        modo="editar"
        sugerencias={sugerenciasDeFicha(PRODUCTOS)}
        colecciones={COLECCIONES}
        arbolDeCategorias={ARBOL}
      />
    );
  }
  if (vista === "colecciones") {
    return (
      <ColeccionesAdmin
        businessId="demo"
        colecciones={COLECCIONES}
        productos={PRODUCTOS}
        puedeEditar
      />
    );
  }
  if (vista === "coleccion") {
    return (
      <ColeccionEditor
        businessId="demo"
        coleccion={COLECCIONES[0]}
        productos={PRODUCTOS}
        puedeEditar
      />
    );
  }
  if (vista === "nuevo") {
    return (
      <ProductoFormularioPagina
        businessId="demo"
        producto={null}
        modo="crear"
        sugerencias={sugerenciasDeFicha(PRODUCTOS)}
      />
    );
  }
  if (vista === "detalle") {
    return (
      <ProductoDetalleAdmin
        businessId="demo"
        producto={PRODUCTOS[5]}
        puedeEditar
      />
    );
  }
  if (vista === "form-fotos") {
    return (
      <ProductoFormularioPagina
        businessId="demo"
        producto={PRODUCTOS[5]}
        modo="editar"
        sugerencias={sugerenciasDeFicha(PRODUCTOS)}
        colecciones={COLECCIONES}
        arbolDeCategorias={ARBOL}
      />
    );
  }
  // La tabla pagina en el backend: aqui solo se ve la primera pagina (cambiar de
  // pagina o filtrar pide al backend con el negocio "demo" y ensena el error).
  if (vista === "vacio") {
    return (
      <ProductosAdmin
        businessId="demo"
        inicial={{ items: [], total: 0, page: 0, size: 6 }}
        facetas={facetasDe([])}
        puedeEditar
      />
    );
  }
  return (
    <ProductosAdmin
      businessId="demo"
      inicial={{
        items: PRODUCTOS.slice(0, 6),
        total: PRODUCTOS.length,
        page: 0,
        size: 6,
      }}
      facetas={facetasDe(PRODUCTOS)}
      puedeEditar
      colecciones={COLECCIONES}
    />
  );
}
