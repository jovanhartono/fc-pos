import { useLocation } from "@tanstack/react-router";

import { SiteLogo } from "@/components/site/site-logo";
import { cn } from "@/lib/cn";

interface SiteHeaderProps {
  menu: { href: string; label: string }[];
}

// On a phone only Stores stays in the bar: finding one is the page's main job.
const PHONE_KEEPS = "/stores";

export const SiteHeader = ({ menu }: SiteHeaderProps) => {
  const { pathname } = useLocation();
  return (
    <header className="wrap desk:h-[76px] flex h-[60px] items-center justify-between">
      <SiteLogo />
      <nav aria-label="Main" className="group/nav">
        <ul className="flex gap-9 text-[13px]">
          {menu.map((item) => (
            <li
              className={cn(item.href !== PHONE_KEEPS && "max-desk:hidden")}
              key={item.href}
            >
              <a
                aria-current={item.href === pathname ? "page" : undefined}
                className="group-hover/nav:[&:not(:hover)]:text-faint no-underline transition-colors duration-200"
                href={item.href}
              >
                {item.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
};
