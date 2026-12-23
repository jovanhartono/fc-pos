import type { ComponentProps } from "react";

import { cn } from "@/lib/cn";

export const textLinkClass =
  "underline decoration-faint decoration-1 underline-offset-[5px] transition-[text-decoration-color] duration-250 hover:decoration-ink";

export const TextLink = ({ className, ...props }: ComponentProps<"a">) => (
  <a className={cn(textLinkClass, className)} {...props} />
);
