import type { ReactNode } from "react";

interface SectionHeadProps {
  above?: ReactNode;
  as?: "h1" | "h2";
  id: string;
  intro?: ReactNode;
  title: string;
}

export const SectionHead = ({
  above,
  as: Heading = "h2",
  id,
  intro,
  title,
}: SectionHeadProps) => (
  <div className="desk:mb-[72px] desk:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] mb-10 grid items-end gap-x-(--gap) gap-y-5">
    <div>
      {above}
      <Heading
        className="text-[clamp(40px,6.2vw,84px)] leading-none font-light tracking-[-0.045em]"
        data-enter="heading"
        id={id}
      >
        {title}
      </Heading>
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
