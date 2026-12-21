import type { ReactNode } from "react";

interface SectionHeadProps {
  above?: ReactNode;
  id: string;
  intro?: ReactNode;
  title: string;
}

export const SectionHead = ({ above, id, intro, title }: SectionHeadProps) => (
  <div className="desk:mb-[72px] desk:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] mb-10 grid items-end gap-x-(--gap) gap-y-5">
    <div>
      {above}
      <h2
        className="text-[clamp(40px,6.2vw,84px)] leading-none font-light tracking-[-0.045em]"
        data-enter="heading"
        id={id}
      >
        {title}
      </h2>
    </div>
    {intro && (
      <p
        className="text-soft desk:max-w-[380px] desk:justify-self-end desk:pb-2"
        data-enter
      >
        {intro}
      </p>
    )}
  </div>
);
