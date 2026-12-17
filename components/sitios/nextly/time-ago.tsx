"use client";

import { useEffect, useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";

interface Props {
  date: Date | string;
  className?: string;
}

// Relative times depend on "now", so the server and client render different
// text ("about 2 hours ago" vs "about 3 hours ago") and hydration fails.
// Render it only on the client and keep it fresh.
export function TimeAgo({ date, className }: Props) {
  const [text, setText] = useState<string | null>(null);

  useEffect(() => {
    const update = () => setText(formatDistanceToNow(new Date(date), { addSuffix: true, locale: es }));
    update();
    const id = setInterval(update, 60_000);
    return () => clearInterval(id);
  }, [date]);

  return <span className={className}>{text ?? " "}</span>;
}
