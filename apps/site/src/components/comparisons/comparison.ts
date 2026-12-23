import type { Media } from "@/payload-types";

export interface Photo {
  alt: string;
  height: number;
  srcSet: string;
  url: string;
  width: number;
}

export interface Comparison {
  after: Photo;
  before: Photo;
  id: string;
  sentence: string | null;
  serviceName: string;
}

export const toPhoto = (
  media: number | Media | null | undefined
): Photo | null => {
  if (!(media && typeof media === "object" && media.url)) {
    return null;
  }
  const { large, small } = media.variants ?? {};
  // Photos uploaded before the variants existed still show, at full size.
  const srcSet = [
    small?.url && `${small.url} ${small.width}w`,
    large?.url && `${large.url} ${large.width}w`,
    `${media.url} ${media.width}w`,
  ]
    .filter(Boolean)
    .join(", ");
  return {
    alt: media.alt,
    height: media.height ?? 1,
    srcSet,
    url: media.url,
    width: media.width ?? 1,
  };
};

interface ComparisonEntry {
  after?: number | Media | null;
  before?: number | Media | null;
  sentence?: string | null;
}

// A pair missing either photo is left out.
export const toComparison = (
  { after, before, sentence }: ComparisonEntry,
  details: Pick<Comparison, "id" | "serviceName">
): Comparison[] => {
  const beforePhoto = toPhoto(before);
  const afterPhoto = toPhoto(after);
  if (!(beforePhoto && afterPhoto)) {
    return [];
  }
  return [
    {
      ...details,
      after: afterPhoto,
      before: beforePhoto,
      sentence: sentence ?? null,
    },
  ];
};
