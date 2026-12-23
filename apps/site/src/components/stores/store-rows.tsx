import type { StorePlace } from "@/components/stores/store-place";
import { TextLink } from "@/components/ui/text-link";

interface StoreRowsProps {
  boothSentence: string;
  places: StorePlace[];
}

const panelLinkClass = "decoration-[#777] hover:decoration-white";

export const StoreRows = ({ boothSentence, places }: StoreRowsProps) => (
  <div
    className="border-ink -mx-(--pad) border-t [--num-col:clamp(36px,7vw,110px)]"
    data-enter="children"
  >
    {places.map((place) => (
      <details
        className="group border-ink grow-open open:bg-ink border-b"
        key={place.code}
        name="store-rows"
      >
        <summary className="group/row group-open:bg-ink hover:bg-ink desk:py-5 grid cursor-pointer grid-cols-[var(--num-col)_minmax(0,1fr)_auto] items-baseline gap-3 px-(--pad) py-4 transition-colors duration-300 group-open:text-white hover:text-white">
          <span className="font-serif text-[18px] leading-none font-light italic">
            {place.number}
          </span>
          <h3 className="ease-settle text-[clamp(28px,3.6vw,48px)] leading-[1.05] font-light tracking-[-0.04em] transition-transform duration-450 group-hover/row:translate-x-2.5 motion-reduce:transition-none">
            {place.name}
          </h3>
          <span className="desk:text-[13px] text-right text-[12px]">
            {place.label}
          </span>
        </summary>
        <div className="bg-ink desk:grid-cols-[var(--num-col)_minmax(0,1fr)_minmax(0,1fr)_auto] desk:pb-10 grid grid-cols-[var(--num-col)_minmax(0,1fr)] gap-3 px-(--pad) pt-3 pb-7 text-white">
          <address className="col-start-2 max-w-[300px] not-italic">
            {place.address}
          </address>
          <p className="max-desk:col-start-2 max-w-[300px] text-[#a3a3a3]">
            {[
              place.hours &&
                `Open ${place.hours.opens} to ${place.hours.closes}.`,
              place.isBooth && boothSentence,
            ]
              .filter(Boolean)
              .join(" ")}
          </p>
          <p className="max-desk:col-start-2 flex gap-5 self-start">
            <TextLink className={panelLinkClass} href={place.directionsUrl}>
              Directions
            </TextLink>
            <TextLink className={panelLinkClass} href={place.whatsappUrl}>
              WhatsApp
            </TextLink>
          </p>
        </div>
      </details>
    ))}
  </div>
);
