interface PageMetaInput {
  description?: string;
  title: string;
}

// What a search result or a shared WhatsApp link shows for the page. The
// share photo is the same on every page and is set by the site layout.
export const pageMeta = ({ description, title }: PageMetaInput) => [
  { title },
  { content: title, property: "og:title" },
  ...(description
    ? [
        { content: description, name: "description" },
        { content: description, property: "og:description" },
      ]
    : []),
];
