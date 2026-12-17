"use client";

import { useTransition } from "react";

import { changePackAction } from "@/lib/actions/team";
import type { PermissionPack } from "@/types";

export function PackSelect({
  businessId,
  userId,
  value,
  packs,
}: {
  businessId: string;
  userId: string;
  value: string | null;
  packs: PermissionPack[];
}) {
  const [pending, startTransition] = useTransition();
  const actual = value ?? packs[0]?.id ?? "";

  return (
    <select
      value={actual}
      disabled={pending || packs.length === 0}
      aria-label="Paquete de permisos"
      onChange={(e) =>
        startTransition(() => {
          void changePackAction(businessId, userId, e.target.value);
        })
      }
      className="h-8 max-w-[10.5rem] rounded-lg border border-border bg-background px-2 text-xs text-muted-foreground outline-none transition-colors focus-visible:border-primary disabled:opacity-50"
    >
      {packs.map((pack) => (
        <option key={pack.id} value={pack.id}>
          {pack.name}
        </option>
      ))}
    </select>
  );
}
