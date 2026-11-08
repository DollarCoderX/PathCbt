import { describe, expect, it } from "vitest";

import { shouldTerminateExamOnVisibility } from "@/routes/exam.$course";

describe("exam integrity guard", () => {
  it("marks the exam as failed when the tab is hidden during an active run", () => {
    expect(shouldTerminateExamOnVisibility("exam", true, false)).toBe(true);
    expect(shouldTerminateExamOnVisibility("exam", false, false)).toBe(false);
    expect(shouldTerminateExamOnVisibility("done", true, false)).toBe(false);
    expect(shouldTerminateExamOnVisibility("exam", true, true)).toBe(false);
  });
});
