import { useState } from "react";

import { textLinkClass } from "@/components/ui/text-link";
import { cn } from "@/lib/cn";
import type { Coordinates } from "@/lib/distance";

type Status = "idle" | "finding" | "found" | "blocked" | "failed";

const LABELS: Record<Status, string> = {
  blocked: "Your location is blocked. Allow it in your browser",
  failed: "We couldn't get your location. Try again",
  finding: "Finding you…",
  found: "Nearest to you first",
  idle: "Use my location",
};

interface NearestButtonProps {
  onFound: (visitor: Coordinates) => void;
}

// Asks only on a tap: a Customer who refuses a surprise pop-up on arrival may
// never be asked again. The location stays in their browser.
export const NearestButton = ({ onFound }: NearestButtonProps) => {
  const [status, setStatus] = useState<Status>("idle");

  const handleClick = () => {
    if (!navigator.geolocation) {
      setStatus("failed");
      return;
    }
    // Firefox says nothing when a Customer clicks away from its prompt, so a
    // tap during "Finding you…" asks again.
    setStatus("finding");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setStatus("found");
        onFound({ latitude: coords.latitude, longitude: coords.longitude });
      },
      async () => {
        // Closing the prompt and blocking the site give the same error, but
        // only a blocked site needs a trip to the browser's settings.
        const permission = await navigator.permissions
          ?.query({ name: "geolocation" })
          .catch(() => null);
        setStatus(permission?.state === "denied" ? "blocked" : "failed");
      },
      { maximumAge: 5 * 60 * 1000, timeout: 10_000 }
    );
  };

  return (
    <>
      <button
        className={cn(
          textLinkClass,
          "desk:text-right inline-flex min-h-11 items-center text-left"
        )}
        onClick={handleClick}
        type="button"
      >
        <span className="-mt-px text-balance">{LABELS[status]}</span>
      </button>
      <span className="sr-only" role="status">
        {status === "idle" ? "" : LABELS[status]}
      </span>
    </>
  );
};
