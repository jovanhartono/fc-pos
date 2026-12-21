import { ButtonLink } from "@/components/ui/button-link";

interface ClosingHelpProps {
  buttonLabel: string;
  href: string;
  sentence: string;
}

export const ClosingHelp = ({
  buttonLabel,
  href,
  sentence,
}: ClosingHelpProps) => (
  <div className="pt-(--sec)">
    <div
      className="border-line desk:grid-cols-[minmax(0,1fr)_auto] grid items-center gap-x-(--gap) gap-y-6 border-t pt-7"
      data-enter="children"
    >
      <p className="max-w-[26em] text-[clamp(22px,2.2vw,30px)] leading-[1.25] font-light tracking-[-0.025em] text-pretty">
        {sentence}
      </p>
      <ButtonLink className="max-desk:w-full" href={href} isSolid>
        {buttonLabel}
      </ButtonLink>
    </div>
  </div>
);
