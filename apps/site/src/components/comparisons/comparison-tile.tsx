import { useRef } from "react";

import type { Comparison } from "@/components/comparisons/comparison";
import { ComparisonBar } from "@/components/comparisons/comparison-bar";
import { ComparisonPhotos } from "@/components/comparisons/comparison-photos";
import { useWipe, wipeFromPointer } from "@/hooks/use-wipe";

interface ComparisonTileProps {
  comparison: Comparison;
}

// Shows the after photo until steered: a mouse wipes across and lets go back
// to after; a finger drags and leaves it where it stopped.
export const ComparisonTile = ({ comparison }: ComparisonTileProps) => {
  const tileRef = useRef<HTMLLIElement>(null);
  const isHeld = useRef(false);
  const { go } = useWipe(tileRef, 1);
  const label = [comparison.serviceName, comparison.brand]
    .filter(Boolean)
    .join(", ");

  return (
    <li
      className="group/wipe [--p:1]"
      data-enter
      data-state="after"
      ref={tileRef}
    >
      <div
        className="aspect-square cursor-ew-resize touch-pan-y"
        onPointerCancel={() => {
          isHeld.current = false;
        }}
        onPointerDown={(event) => {
          if (event.pointerType === "mouse") {
            return;
          }
          isHeld.current = true;
          event.currentTarget.setPointerCapture(event.pointerId);
          go(wipeFromPointer(event.currentTarget, event.clientX), 0.15);
        }}
        onPointerLeave={(event) => {
          if (event.pointerType === "mouse" && !isHeld.current) {
            go(1, 0.7);
          }
        }}
        onPointerMove={(event) => {
          if (isHeld.current || event.pointerType === "mouse") {
            go(
              wipeFromPointer(event.currentTarget, event.clientX),
              isHeld.current ? 0.15 : 0.35
            );
          }
        }}
        onPointerUp={() => {
          isHeld.current = false;
        }}
      >
        <ComparisonPhotos
          className="size-full"
          comparison={comparison}
          sizes="(min-width: 861px) 30vw, 50vw"
        />
      </div>
      <ComparisonBar
        className="desk:gap-3.5 mt-1 gap-2.5"
        label={label}
        onPick={(p) => go(p, 0.9)}
        wordClassName="py-2.5 text-[16px] desk:text-[18px]"
      />
      <div className="border-line desk:mt-3.5 desk:grid-cols-[minmax(0,1fr)_auto] desk:pt-3.5 mt-2 grid items-baseline gap-x-4 border-t pt-2.5">
        <h2 className="desk:text-[16px] text-[14px] leading-[1.3] tracking-[-0.01em]">
          {comparison.serviceName}
        </h2>
        {comparison.brand && (
          <p className="text-soft desk:text-right desk:text-[13px] text-[12px]">
            {comparison.brand}
          </p>
        )}
        {comparison.sentence && (
          <p className="text-soft desk:text-[14px] desk:leading-[1.55] col-span-full mt-1.5 max-w-[340px] text-[13px] leading-[1.45]">
            {comparison.sentence}
          </p>
        )}
      </div>
    </li>
  );
};
