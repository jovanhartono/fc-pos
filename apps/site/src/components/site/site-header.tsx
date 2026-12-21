import { useLocation } from "@tanstack/react-router";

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
      <a href="/">
        <img
          alt="Fresclean, Shoes & Bags Expert"
          className="desk:h-6 h-5 w-auto"
          height={327}
          src="/logo.webp"
          width={1610}
        />
      </a>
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
