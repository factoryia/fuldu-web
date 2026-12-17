"use client";

import { useState, useTransition } from "react";
import { UserMinus, UserPlus } from "lucide-react";

import { toggleAgentAction } from "@/lib/actions/team";
import { Button } from "@/components/ui/button";

export function AgentToggle({
  businessId,
  userId,
  enabled,
}: {
  businessId: string;
  userId: string;
  enabled: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex flex-col items-end gap-1">
      <Button
        variant="outline"
        size="sm"
        loading={pending}
        onClick={() =>
          startTransition(async () => {
            setError(null);
            const result = await toggleAgentAction(businessId, userId, !enabled);
            if (!result.ok) setError(result.message);
          })
        }
      >
        {!pending && (enabled ? <UserMinus aria-hidden /> : <UserPlus aria-hidden />)}
        {enabled ? "Quitar acceso" : "Dar acceso"}
      </Button>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
