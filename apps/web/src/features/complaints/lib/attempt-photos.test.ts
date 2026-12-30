import { describe, expect, it } from "bun:test";

import { groupPhotosByAttempt } from "./attempt-photos";

const photo = (id: number, created_at: string) => ({ id, created_at });
const ids = (groups: { id: number }[][]) =>
  groups.map((group) => group.map(({ id }) => id));

const dropOff = photo(1, "2026-11-03T02:00:00.000Z");
const firstRework = photo(2, "2026-11-08T02:00:00.000Z");
const secondRework = photo(3, "2026-12-29T02:00:00.000Z");

describe("groupPhotosByAttempt", () => {
  it("files each photo under the attempt running when it was taken", () => {
    expect(
      ids(
        groupPhotosByAttempt(
          [dropOff, firstRework, secondRework],
          ["2026-11-06T07:00:00.000Z", "2026-12-28T09:00:00.000Z"]
        )
      )
    ).toEqual([[1], [2], [3]]);
  });

  it("keeps every photo on the first clean when no Rework was started", () => {
    expect(ids(groupPhotosByAttempt([dropOff, firstRework], []))).toEqual([
      [1, 2],
    ]);
  });

  it("leaves a Rework nobody dated empty instead of guessing", () => {
    expect(
      ids(
        groupPhotosByAttempt(
          [dropOff, secondRework],
          ["2026-11-06T07:00:00.000Z", null]
        )
      )
    ).toEqual([[1], [3], []]);
  });
});
