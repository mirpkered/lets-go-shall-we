import { describe, expect, it } from "vitest";

describe("temporary release-gate rehearsal", () => {
  it("intentionally fails so the PR check must block merge", () => {
    expect(true).toBe(false);
  });
});
