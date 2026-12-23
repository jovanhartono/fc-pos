interface NoStoresProps {
  isUnreachable: boolean;
}

export const NoStores = ({ isUnreachable }: NoStoresProps) => (
  <p className="border-ink text-soft border-t pt-6">
    {isUnreachable
      ? "The list of Stores can't be shown right now. Please try again in a few minutes."
      : "No Store is open yet."}
  </p>
);
