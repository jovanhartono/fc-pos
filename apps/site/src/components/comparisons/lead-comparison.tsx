import { gsap } from "gsap";
import { useEffect, useRef } from "react";
import type { KeyboardEvent } from "react";

import type { Comparison } from "@/components/comparisons/comparison";
import { ComparisonBar } from "@/components/comparisons/comparison-bar";
import { ComparisonPhotos } from "@/components/comparisons/comparison-photos";
import { useWipe, wipeFromPointer } from "@/hooks/use-wipe";
import { cn } from "@/lib/cn";

interface LeadComparisonProps {
  className: string;
  comparisons: Comparison[];
  isFirstScreen?: boolean;
  // Given, it plays once to after and calls this to move on to the next one.
  onPlayed?: () => void;
  photoClassName?: string;
  shown: number;
  sizes: string;
  wordClassName: string;
}

const KEY_STEPS: Record<string, (p: number) => number> = {
  ArrowDown: (p) => p - 0.1,
  ArrowLeft: (p) => p - 0.1,
  ArrowRight: (p) => p + 0.1,
  ArrowUp: (p) => p + 0.1,
  End: () => 1,
  Home: () => 0,
};

// Plays from before to after while it is on screen and nobody is steering it;
// a mouse, a finger or the arrow keys take over until they let go.
export const LeadComparison = ({
  className,
  comparisons,
  isFirstScreen = false,
  onPlayed,
  photoClassName,
  shown,
  sizes,
  wordClassName,
}: LeadComparisonProps) => {
  const wipeRef = useRef<HTMLDivElement>(null);
  const stackRef = useRef<HTMLDivElement>(null);
  const { go, paint, state } = useWipe(wipeRef, 0.5, (p) => {
    const stack = stackRef.current;
    stack?.setAttribute("aria-valuenow", String(Math.round(p * 100)));
    stack?.setAttribute("aria-valuetext", p > 0.5 ? "After" : "Before");
  });
  // The on-screen watcher starts the loop long after this render; it must
  // move on from the Service shown then, not the one shown at first.
  const onPlayedRef = useRef(onPlayed);
  onPlayedRef.current = onPlayed;
  const loop = useRef<gsap.core.Timeline | null>(null);
  const isInView = useRef(false);
  const isSteering = useRef(false);
  const isDragging = useRef(false);
  const idleTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const stopLoop = () => {
    loop.current?.kill();
    loop.current = null;
  };

  const startLoop = () => {
    stopLoop();
    const isReduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (isReduced || !isInView.current || isSteering.current) {
      return false;
    }
    const sweep = { duration: 1.8, ease: "power2.inOut", onUpdate: paint };
    loop.current = gsap
      .timeline()
      .to(state.current, { ...sweep, duration: 0.6, overwrite: true, p: 0 });
    if (onPlayedRef.current) {
      loop.current
        .to(state.current, { ...sweep, delay: 0.5, p: 1 })
        .call(() => onPlayedRef.current?.(), undefined, "+=1.6");
      return true;
    }
    loop.current.add(
      gsap
        .timeline({ delay: 0.5, repeat: -1, repeatDelay: 1.2 })
        .to(state.current, { ...sweep, p: 1 })
        .to(state.current, { ...sweep, p: 0 }, "+=1.6")
    );
    return true;
  };

  const steer = () => {
    isSteering.current = true;
    clearTimeout(idleTimer.current);
    stopLoop();
  };

  const release = (afterMs: number) => {
    clearTimeout(idleTimer.current);
    idleTimer.current = setTimeout(() => {
      isSteering.current = false;
      startLoop();
    }, afterMs);
  };

  // A new Service starts its comparison over from before.
  useEffect(() => {
    gsap.killTweensOf(state.current);
    state.current.p = 0;
    paint();
    if (!startLoop()) {
      go(0.5, 1.1);
    }
  }, [comparisons[shown]?.id]);

  useEffect(() => {
    const stack = stackRef.current;
    if (!stack) {
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        isInView.current = Boolean(entry?.isIntersecting);
        if (!startLoop()) {
          stopLoop();
        }
      },
      { threshold: 0.4 }
    );
    observer.observe(stack);
    return () => {
      observer.disconnect();
      stopLoop();
      clearTimeout(idleTimer.current);
    };
  }, []);

  const handleKeyDown = (event: KeyboardEvent) => {
    const step = KEY_STEPS[event.key];
    if (!step) {
      return;
    }
    event.preventDefault();
    steer();
    go(step(state.current.p));
    release(4000);
  };

  return (
    <div className="group/wipe" data-state="before" ref={wipeRef}>
      <div
        aria-label="Compare before and after"
        aria-valuemax={100}
        aria-valuemin={0}
        aria-valuenow={50}
        className={cn("relative cursor-ew-resize touch-pan-y", className)}
        onKeyDown={handleKeyDown}
        onPointerCancel={(event) => {
          isDragging.current = false;
          if (event.pointerType !== "mouse") {
            release(4000);
          }
        }}
        onPointerDown={(event) => {
          steer();
          isDragging.current = true;
          event.currentTarget.setPointerCapture(event.pointerId);
          go(wipeFromPointer(event.currentTarget, event.clientX));
        }}
        onPointerEnter={(event) => {
          if (event.pointerType === "mouse") {
            steer();
          }
        }}
        onPointerLeave={(event) => {
          if (event.pointerType === "mouse" && !isDragging.current) {
            release(800);
          }
        }}
        onPointerMove={(event) => {
          if (isDragging.current || event.pointerType === "mouse") {
            go(
              wipeFromPointer(event.currentTarget, event.clientX),
              isDragging.current ? 0.2 : 0.5
            );
          }
        }}
        onPointerUp={(event) => {
          isDragging.current = false;
          if (event.pointerType !== "mouse") {
            release(4000);
          }
        }}
        ref={stackRef}
        role="slider"
        tabIndex={0}
      >
        {comparisons.map((comparison, index) => (
          <ComparisonPhotos
            aria-hidden={index === shown ? undefined : true}
            className={cn(
              "absolute inset-0 transition-[opacity,visibility] duration-500 motion-reduce:transition-none",
              index === shown ? "visible opacity-100" : "invisible opacity-0"
            )}
            comparison={comparison}
            isFirstScreen={isFirstScreen && index === shown}
            key={comparison.id}
            photoClassName={photoClassName}
            sizes={sizes}
          />
        ))}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <span className="absolute inset-0 translate-x-[calc(var(--p)*124%-12%)] bg-[linear-gradient(transparent_6%,#cfcfcf_30%,#cfcfcf_70%,transparent_94%)] bg-size-[1px_100%] bg-left bg-no-repeat will-change-transform" />
        </div>
      </div>
      <ComparisonBar
        className="desk:gap-6 mt-3 gap-4"
        onPick={(p) => {
          steer();
          go(p, 0.9);
          release(4000);
        }}
        wordClassName={wordClassName}
      />
    </div>
  );
};
