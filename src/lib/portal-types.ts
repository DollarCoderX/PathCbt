import type { DifficultyLevel, QuestionFormat } from "@/lib/courses";

export type PortalQuestion = {
  id: string;
  courseSlug: string;
  format: QuestionFormat;
  difficulty: DifficultyLevel;
  prompt: string;
  options: string[];
  answerIndex: number | null;
  modelAnswer: string;
  createdAt: string;
};

export type PublicQuestion = Omit<PortalQuestion, "answerIndex" | "modelAnswer">;

export type AccessOption = {
  courseSlug: string;
  format: QuestionFormat;
  difficulty: DifficultyLevel;
  isFree: boolean;
  priceNaira: number;
  questionCount: number;
  hasAccess: boolean;
};

export type PortalUser = {
  email: string;
  role: "student" | "admin";
};
