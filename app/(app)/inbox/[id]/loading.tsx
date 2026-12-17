/**
 * Placeholder mientras llega el hilo: da feedback al instante al cambiar de chat.
 */
export default function ConversationLoading() {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex h-[68px] shrink-0 items-center gap-3 border-b border-border px-5">
        <div className="size-10 animate-pulse rounded-full bg-muted" />
        <div className="min-w-0 flex-1 space-y-2">
          <div className="h-4 w-40 animate-pulse rounded bg-muted" />
          <div className="h-3 w-56 animate-pulse rounded bg-muted" />
        </div>
      </div>
      <div className="flex flex-1 flex-col justify-end gap-4 px-5 py-4">
        <div className="ml-auto h-16 w-[55%] animate-pulse rounded-2xl bg-muted" />
        <div className="h-20 w-[50%] animate-pulse rounded-2xl bg-muted" />
        <div className="ml-auto h-14 w-[45%] animate-pulse rounded-2xl bg-muted" />
      </div>
      <div className="shrink-0 px-5 pb-5 pt-2">
        <div className="h-12 animate-pulse rounded-xl bg-muted" />
      </div>
    </div>
  );
}
