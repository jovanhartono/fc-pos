import { useRouter } from "@tanstack/react-router";

import { BarePage, Message } from "@/components/site/message-page";
import { buttonClass } from "@/components/ui/button-link";

// One page failed under a header that did load.
export const ErrorMessage = () => {
  const router = useRouter();
  return (
    <Message
      sentence="Something went wrong on our side. Please try again in a few minutes."
      title="This page can't load"
    >
      <button
        className={buttonClass(true)}
        onClick={() => router.invalidate()}
        type="button"
      >
        Try Again
      </button>
    </Message>
  );
};

export const ErrorPage = () => (
  <BarePage title="This page can't load · Fresclean">
    <ErrorMessage />
  </BarePage>
);
