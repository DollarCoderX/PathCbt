export type QuestionFormat = "mcq" | "essay" | "practicals";
export type DifficultyLevel = 1 | 2 | 3;

export type Course = {
  slug: string;
  title: string;
  minutes: number;
  hue: number;
  questionCount: number;
};

export const questionFormats: {
  value: QuestionFormat;
  label: string;
}[] = [
  { value: "mcq", label: "MCQ" },
  { value: "essay", label: "Essay" },
  { value: "practicals", label: "Practicals" },
];

export const difficultyLevels: DifficultyLevel[] = [1, 2, 3];

export const courses: Course[] = [
  {
    slug: "cellular-general-pathology",
    title: "Cellular and General Pathology",
    minutes: 30,
    hue: 250,
    questionCount: 15,
  },
  {
    slug: "systemic-pathology",
    title: "Systemic Pathology",
    minutes: 48,
    hue: 265,
    questionCount: 20,
  },
];

const legacyCourseSlugs: Record<string, string> = {
  "path-302": "cellular-general-pathology",
  "path-304": "cellular-general-pathology",
  "path-306": "cellular-general-pathology",
  "path-401": "systemic-pathology",
  "path-402": "systemic-pathology",
  "path-403": "systemic-pathology",
  "path-404": "systemic-pathology",
};

export const getCourse = (slug: string) => {
  const courseSlug = legacyCourseSlugs[slug] ?? slug;
  return courses.find((course) => course.slug === courseSlug);
};
