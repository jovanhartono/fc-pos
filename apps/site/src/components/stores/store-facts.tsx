import { OpenNow } from "@/components/stores/open-now";
import type { StorePlace } from "@/components/stores/store-place";
import { cn } from "@/lib/cn";

interface StoreFactsProps {
  boothSentence: string;
  isPhone?: boolean;
  place: StorePlace;
}

export const StoreFacts = ({
  boothSentence,
  isPhone = false,
  place,
}: StoreFactsProps) => (
  <>
    <dl
      className={cn(
        "border-line grid gap-x-(--gap) gap-y-3 border-t pt-4",
        isPhone
          ? "grid-cols-1"
          : "mt-6 min-h-[calc(14px*1.55*3+37px)] grid-cols-2"
      )}
    >
      <div>
        <dt className="text-soft text-[13px]">Address</dt>
        <dd className="mt-1">
          <address className="not-italic">{place.address}</address>
        </dd>
      </div>
      {place.hours && (
        <div>
          <dt className="text-soft text-[13px]">Hours</dt>
          <dd className="mt-1">
            <span>
              {place.hours.opens} to {place.hours.closes}
            </span>
            <OpenNow closes={place.hours.closes} opens={place.hours.opens} />
          </dd>
        </div>
      )}
    </dl>
    {/* Every place keeps the booth line's room on desktop, so the map stays put when the choice changes. */}
    {(place.isBooth || !isPhone) && (
      <p className="text-soft mt-4 min-h-lh">
        {place.isBooth ? boothSentence : ""}
      </p>
    )}
  </>
);
