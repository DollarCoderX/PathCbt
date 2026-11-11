import { describe, expect, it } from "vitest";

import { courses, difficultyLevels, getCourse, questionFormats } from "@/lib/courses";

describe("course catalog", () => {
  it("contains the two requested pathology courses", () => {
    expect(courses.map((course) => course.title)).toEqual([
      "Cellular and General Pathology",
      "Systemic Pathology",
    ]);
  });

  it("offers three formats and three difficulty levels", () => {
    expect(questionFormats.map((format) => format.label)).toEqual(["MCQ", "Essay", "Practicals"]);
    expect(questionFormats.map((format) => format.available)).toEqual([true, false, false]);
    expect(difficultyLevels).toEqual([1, 2, 3]);
  });

  it("keeps legacy course links working under the consolidated catalog", () => {
    expect(getCourse("path-302")?.slug).toBe("cellular-general-pathology");
    expect(getCourse("path-404")?.slug).toBe("systemic-pathology");
    expect(getCourse("unknown-course")).toBeUndefined();
  });
});
