import { cn } from "@/lib/cn";

interface ComparisonBarProps {
  className?: string;
  label?: string;
  onPick: (p: number) => void;
  wordClassName: string;
}

// The word for the side on show turns black through the parent's data-state.
export const ComparisonBar = ({
  className,
  label,
  onPick,
  wordClassName,
}: ComparisonBarProps) => (
  <div
    aria-label={label}
    className={cn("grid grid-cols-[auto_1fr_auto] items-center", className)}
    role={label ? "group" : undefined}
  >
    <button
      className={cn(
        "text-faint group-data-[state=before]/wipe:text-ink font-serif leading-none font-light tracking-[-0.02em] italic transition-colors duration-350 motion-reduce:transition-none",
        wordClassName
      )}
      onClick={() => onPick(0)}
      type="button"
    >
      before
    </button>
    <span aria-hidden="true" className="bg-line relative h-px">
      <span className="after:bg-ink absolute inset-0 translate-x-[calc(var(--p)*100%)] will-change-transform after:absolute after:-top-[3px] after:-left-[3px] after:size-[7px] after:rounded-full" />
    </span>
    <button
      className={cn(
        "text-faint group-data-[state=after]/wipe:text-ink font-serif leading-none font-light tracking-[-0.02em] italic transition-colors duration-350 motion-reduce:transition-none",
        wordClassName
      )}
      onClick={() => onPick(1)}
      type="button"
    >
      after
    </button>
  </div>
);
