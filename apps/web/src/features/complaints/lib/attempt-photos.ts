interface AttemptPhoto {
  created_at: string;
}

// Photos sit on the Item (ADR-0019), so the time each was taken says which
// attempt it shows: the first clean, or the Rework opened last before it.
export const groupPhotosByAttempt = <T extends AttemptPhoto>(
  photos: readonly T[],
  reworkOpenedAts: readonly (string | null)[]
): T[][] => {
  const groups: T[][] = [[], ...reworkOpenedAts.map(() => [])];

  for (const photo of photos) {
    const takenAt = new Date(photo.created_at);
    const rework = reworkOpenedAts.findLastIndex(
      (openedAt) => openedAt !== null && new Date(openedAt) < takenAt
    );
    groups[rework + 1]?.push(photo);
  }
  return groups;
};
