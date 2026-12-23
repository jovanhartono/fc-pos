import type { ComponentProps } from "react";

import { cn } from "@/lib/cn";

interface ButtonLinkProps extends ComponentProps<"a"> {
  isSolid?: boolean;
}

export const buttonClass = (isSolid = false) =>
  cn(
    "border-ink inline-flex h-[46px] items-center justify-center border px-[26px] text-[13px] leading-none font-medium tracking-[0.02em] whitespace-nowrap no-underline transition-colors duration-250",
    isSolid
      ? "bg-ink hover:text-ink text-white hover:bg-white"
      : "hover:bg-ink hover:text-white"
  );

export const ButtonLink = ({
  isSolid = false,
  className,
  ...props
}: ButtonLinkProps) => (
  <a className={cn(buttonClass(isSolid), className)} {...props} />
);
