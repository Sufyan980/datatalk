/**
 * DataCellLoader - DataTalk's signature loading motif.
 * Three small squares pulse in sequence, like data cells "thinking".
 * Used in buttons now, and later in the AI chat "thinking" state.
 */
export function DataCellLoader({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 ${className}`} aria-hidden="true">
      <span
        className="w-1.5 h-1.5 rounded-[2px] bg-current opacity-90 animate-[cellpulse_1s_ease-in-out_infinite]"
        style={{ animationDelay: "0ms" }}
      />
      <span
        className="w-1.5 h-1.5 rounded-[2px] bg-current opacity-90 animate-[cellpulse_1s_ease-in-out_infinite]"
        style={{ animationDelay: "150ms" }}
      />
      <span
        className="w-1.5 h-1.5 rounded-[2px] bg-current opacity-90 animate-[cellpulse_1s_ease-in-out_infinite]"
        style={{ animationDelay: "300ms" }}
      />
    </span>
  );
}

