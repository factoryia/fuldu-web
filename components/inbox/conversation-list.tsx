import Link from "next/link";
import { CheckCircle2, UserCheck } from "lucide-react";

import { cn } from "@/lib/utils";
import { RelativeTime } from "@/components/relative-time";
import type { Conversation } from "@/types";

interface ConversationListProps {
  conversations: Conversation[];
  /** Conversacion abierta, para resaltarla. */
  activeId?: string;
}

export function ConversationList({ conversations, activeId }: ConversationListProps) {
  return (
    <ul className="divide-y divide-border">
      {conversations.map((c) => {
        const active = c.id === activeId;
        return (
          <li key={c.id}>
            <Link
              href={`/inbox/${c.id}`}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex flex-col gap-1 px-4 py-3 transition-colors duration-150",
                active ? "bg-secondary" : "hover:bg-accent/50",
              )}
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="truncate text-sm font-medium">{c.displayName}</span>
                <RelativeTime
                  iso={c.lastMessageAt}
                  className="shrink-0 text-xs text-muted-foreground"
                />
              </div>

              <div className="flex items-center gap-2">
                {c.status === "RESOLVED" && (
                  <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                    <CheckCircle2 className="size-3" aria-hidden />
                    Resuelta
                  </span>
                )}
                {c.assignedTo && (
                  <span
                    className="inline-flex items-center gap-1 text-xs text-muted-foreground"
                    title="Alguien la esta atendiendo"
                  >
                    <UserCheck className="size-3" aria-hidden />
                    Asignada
                  </span>
                )}
                {c.contactName && (
                  <span className="truncate font-mono text-xs text-muted-foreground">
                    {c.contactRef}
                  </span>
                )}
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
