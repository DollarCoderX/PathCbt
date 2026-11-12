import { describe, expect, it } from "vitest";

import { parseQuestionFile } from "@/lib/question-import";

describe("question bank imports", () => {
  it("parses MCQs from CSV including quoted commas and answer letters", () => {
    const questions = parseQuestionFile(
      'courseSlug,format,difficulty,question,options,answerIndex,modelAnswer\r\n' +
      'cellular-general-pathology,MCQ,Level 2,"Which cell, first?","Neutrophil|Lymphocyte",A,\r\n',
      "questions.csv",
    );

    expect(questions).toEqual([{
      courseSlug: "cellular-general-pathology",
      format: "mcq",
      difficulty: 2,
      prompt: "Which cell, first?",
      options: ["Neutrophil", "Lymphocyte"],
      answerIndex: 0,
      modelAnswer: "",
    }]);
  });

  it("validates written-question marking answers in JSON", () => {
    const questions = parseQuestionFile(
      JSON.stringify([{
        course: "Systemic Pathology",
        format: "Essay",
        difficulty: 3,
        question: "Explain the pathogenesis of atherosclerosis.",
        answer: "Describe endothelial injury and plaque formation.",
      }]),
      "questions.json",
    );

    expect(questions[0]).toMatchObject({
      courseSlug: "systemic-pathology",
      format: "essay",
      difficulty: 3,
      answerIndex: null,
      modelAnswer: "Describe endothelial injury and plaque formation.",
    });
  });

  it("rejects MCQs without a correct answer", () => {
    expect(() => parseQuestionFile(
      JSON.stringify([{
        courseSlug: "systemic-pathology",
        format: "MCQ",
        difficulty: 1,
        question: "Choose an answer.",
        options: ["A", "B"],
      }]),
      "questions.json",
    )).toThrow("Row 1: provide a valid zero-based answerIndex or correct answer option.");
  });
});
