import { BarePage, Message } from "@/components/site/message-page";
import { ButtonLink } from "@/components/ui/button-link";

// An old link or a mistyped address: send the Customer on to what they most
// likely came for.
export const NotFoundPage = () => (
  <BarePage title="Page not found · Fresclean">
    <Message
      sentence="The address may be mistyped, or the page may have moved."
      title="Page not found"
    >
      <ButtonLink
        className="max-desk:flex-1 max-desk:px-2"
        href="/stores"
        isSolid
      >
        Find a Store
      </ButtonLink>
      <ButtonLink className="max-desk:flex-1 max-desk:px-2" href="/">
        Home Page
      </ButtonLink>
    </Message>
  </BarePage>
);
