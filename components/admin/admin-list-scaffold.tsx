"use client";

import { Megaphone, type LucideIcon } from "lucide-react";

import { AdminEmptyState } from "@/components/admin/admin-empty-state";
import { AdminPageHeader, AdminToolbar } from "@/components/admin/admin-page-header";
import { AdminScroll } from "@/components/admin/admin-scroll";
import { SearchInput } from "@/components/ui/search-input";
import { SelectNative } from "@/components/ui/select-native";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/components/ui/table";

export function AdminListScaffold({
  title,
  description,
  columns,
  rows,
  emptyIcon: Icon = Megaphone,
  emptyTitle,
  emptyDescription,
  action,
  toolbar,
}: {
  title: string;
  description?: string;
  columns: string[];
  rows: (string | React.ReactNode)[][];
  /** Solo desde Client Components. Las paginas servidor no deben pasar iconos. */
  emptyIcon?: LucideIcon;
  emptyTitle: string;
  emptyDescription: string;
  action?: React.ReactNode;
  toolbar?: React.ReactNode;
}) {
  const vacio = rows.length === 0;

  return (
    <AdminScroll>
      <AdminPageHeader
        title={title}
        description={description}
        actions={action}
        toolbar={
          toolbar ?? (
            <AdminToolbar>
              <SearchInput placeholder={`Buscar ${title.toLowerCase()}`} className="w-full sm:max-w-xs" />
              <div className="flex gap-2">
                <SelectNative className="w-auto min-w-[140px]">
                  <option>Todos</option>
                </SelectNative>
                <SelectNative className="w-auto min-w-[140px]">
                  <option>Ordenar A-Z</option>
                </SelectNative>
              </div>
            </AdminToolbar>
          )
        }
      />

      {vacio ? (
        <AdminEmptyState
          icon={Icon}
          title={emptyTitle}
          description={emptyDescription}
          action={action}
        />
      ) : (
        <div className="mt-6 overflow-hidden rounded-xl border border-border bg-background">
          <Table>
            <TableHead>
              <tr>
                {columns.map((c) => (
                  <TableHeaderCell key={c}>{c}</TableHeaderCell>
                ))}
              </tr>
            </TableHead>
            <TableBody>
              {rows.map((row, i) => (
                <TableRow key={i}>
                  {row.map((cell, j) => (
                    <TableCell key={j}>{cell}</TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </AdminScroll>
  );
}
