import type { ReactNode } from "react";

import { SiteLogo } from "@/components/site/site-logo";

import siteCss from "@/styles/site.css?url";

interface MessageProps {
  children: ReactNode;
  sentence: string;
  title: string;
}

export const Message = ({ children, sentence, title }: MessageProps) => (
  <main className="wrap">
    <section
      aria-labelledby="message-h"
      className="grid min-h-[60svh] content-center gap-6 py-(--sec)"
    >
      <h1
        className="text-[clamp(44px,7vw,96px)] leading-none font-light tracking-[-0.045em]"
        id="message-h"
      >
        {title}
      </h1>
      <p className="text-soft max-w-[380px]">{sentence}</p>
      <div className="flex gap-2.5">{children}</div>
    </section>
  </main>
);

interface BarePageProps {
  children: ReactNode;
  title: string;
}

// For when the menu and its words couldn't be loaded from Payload: only the
// logo on top, and the page brings its own title and stylesheet.
export const BarePage = ({ children, title }: BarePageProps) => (
  <>
    <title>{title}</title>
    <link href={siteCss} precedence="default" rel="stylesheet" />
    <header className="wrap desk:h-[76px] flex h-[60px] items-center">
      <SiteLogo />
    </header>
    {children}
  </>
);
