import { SectionHead } from "@/components/site/section-head";
import { buttonClass } from "@/components/ui/button-link";
import { cn } from "@/lib/cn";

interface TrackFormProps {
  action: string;
  buttonLabel: string;
  intro: string;
  orderCodeLabel: string;
  phoneLabel: string;
  title: string;
}

const inputClass =
  "border-ink h-14 w-full rounded-none border-0 border-b bg-transparent p-0 text-[26px] font-light tracking-[-0.02em] focus:border-b-2 focus:outline-none";

// A plain form: the Track page reads ?code= and ?phone= and opens the Order,
// so it works before any script has loaded.
export const TrackForm = ({
  action,
  buttonLabel,
  intro,
  orderCodeLabel,
  phoneLabel,
  title,
}: TrackFormProps) => (
  <section
    aria-labelledby="track-h"
    className="scroll-mt-[calc(var(--sec)/-2)] pt-(--sec)"
    id="track"
  >
    <SectionHead id="track-h" intro={intro} title={title} />
    <form
      action={action}
      className="grid items-end gap-x-(--gap) gap-y-7 min-[701px]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] min-[701px]:gap-y-6"
      data-enter="children"
      method="get"
    >
      <div>
        <label className="text-soft block text-[13px]" htmlFor="track-code">
          {orderCodeLabel}
        </label>
        <input
          autoCapitalize="characters"
          autoComplete="off"
          className={inputClass}
          id="track-code"
          name="code"
          required
        />
      </div>
      <div>
        <label className="text-soft block text-[13px]" htmlFor="track-phone">
          {phoneLabel}
        </label>
        <input
          autoComplete="tel"
          className={inputClass}
          id="track-phone"
          inputMode="tel"
          name="phone"
          required
          type="tel"
        />
      </div>
      <button className={cn(buttonClass(true), "h-14 px-9")} type="submit">
        {buttonLabel}
      </button>
    </form>
  </section>
);
