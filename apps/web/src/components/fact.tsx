import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface FactProps {
  children: ReactNode;
  className?: string;
  label: string;
}

// One labelled value in a <dl>; a second line under it is a FactDetail.
export const Fact = ({ label, className, children }: FactProps) => (
  <div className={cn("grid min-w-0 content-start gap-0.5", className)}>
    <dt className="text-footnote text-muted-foreground">{label}</dt>
    <dd className="grid min-w-0 justify-items-start gap-0.5 text-body compact:text-subhead">
      {children}
    </dd>
  </div>
);

interface FactDetailProps {
  children: ReactNode;
}

export const FactDetail = ({ children }: FactDetailProps) => (
  <span className="text-subhead text-muted-foreground tabular-nums">
    {children}
  </span>
);
