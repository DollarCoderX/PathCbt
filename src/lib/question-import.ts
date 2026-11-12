import { courses, difficultyLevels, questionFormats, type DifficultyLevel, type QuestionFormat } from "@/lib/courses";

export type ImportedQuestion = {
  courseSlug: string;
  format: QuestionFormat;
  difficulty: DifficultyLevel;
  prompt: string;
  options: string[];
  answerIndex: number | null;
  modelAnswer: string;
};

function parseRows(csv: string) {
  const rows: string[][] = [];
  let row: string[] = [];
  let value = "";
  let quoted = false;

  for (let index = 0; index < csv.length; index += 1) {
    const character = csv[index];
    if (character === '"' && quoted && csv[index + 1] === '"') {
      value += '"';
      index += 1;
    } else if (character === '"') {
      quoted = !quoted;
    } else if (character === "," && !quoted) {
      row.push(value.trim());
      value = "";
    } else if ((character === "\n" || character === "\r") && !quoted) {
      if (character === "\r" && csv[index + 1] === "\n") index += 1;
      row.push(value.trim());
      if (row.some(Boolean)) rows.push(row);
      row = [];
      value = "";
    } else {
      value += character;
    }
  }
  if (quoted) throw new Error("CSV contains an unclosed quoted field.");
  row.push(value.trim());
  if (row.some(Boolean)) rows.push(row);
  return rows;
}

function normalizeQuestion(raw: Record<string, unknown>, rowNumber: number): ImportedQuestion {
  const fields = Object.fromEntries(Object.entries(raw).map(([key, value]) => [key.trim().toLowerCase(), value]));
  const title = typeof fields["course"] === "string" ? fields["course"] : "";
  const courseSlug = typeof fields["courseslug"] === "string"
    ? fields["courseslug"]
    : courses.find((course) => course.title.toLowerCase() === title.toLowerCase())?.slug;
  if (!courseSlug || !courses.some((course) => course.slug === courseSlug)) {
    throw new Error(`Row ${rowNumber}: choose a valid course or courseSlug.`);
  }

  const rawFormat = String(fields["format"] ?? "").trim().toLowerCase();
  const format = questionFormats.find((item) =>
    item.value === rawFormat || item.label.toLowerCase() === rawFormat,
  )?.value;
  if (!format) throw new Error(`Row ${rowNumber}: format must be MCQ, Essay, or Practicals.`);

  const difficultyValue = Number(String(fields["difficulty"] ?? "").replace(/^level\s*/i, ""));
  const difficulty = difficultyLevels.find((level) => level === difficultyValue);
  if (!difficulty) {
    throw new Error(`Row ${rowNumber}: difficulty must be Level 1, Level 2, or Level 3.`);
  }

  const prompt = String(fields["question"] ?? fields["prompt"] ?? "").trim();
  if (prompt.length < 5 || prompt.length > 5000) {
    throw new Error(`Row ${rowNumber}: question text must be between 5 and 5000 characters.`);
  }

  const rawOptions = fields["options"];
  const options = Array.isArray(rawOptions)
    ? rawOptions.map((option) => String(option).trim()).filter(Boolean)
    : typeof rawOptions === "string"
      ? rawOptions.split("|").map((option) => option.trim()).filter(Boolean)
      : [];
  const rawAnswer = fields["answerindex"] ?? fields["correctanswer"] ?? fields["answer"];
  let answerIndex: number | null = null;
  let modelAnswer = String(fields["modelanswer"] ?? fields["answer"] ?? fields["correctanswer"] ?? "").trim();

  if (format === "mcq") {
    if (options.length < 2) throw new Error(`Row ${rowNumber}: MCQs need options separated by |.`);
    const answerText = String(rawAnswer ?? "").trim();
    const parsedAnswer = answerText ? Number(answerText) : Number.NaN;
    const optionText = answerText.replace(/^[A-H][.)]\s*/i, "");
    const answerLetter = /^[A-H]$/i.test(answerText) ? answerText.toUpperCase().charCodeAt(0) - 65 : -1;
    answerIndex = Number.isInteger(parsedAnswer)
      ? parsedAnswer
      : answerLetter >= 0
        ? answerLetter
        : options.findIndex((option) => option.toLowerCase() === optionText.toLowerCase());
    if (answerIndex < 0 || answerIndex >= options.length) {
      throw new Error(`Row ${rowNumber}: provide a valid zero-based answerIndex or correct answer option.`);
    }
    modelAnswer = "";
  } else if (!modelAnswer) {
    throw new Error(`Row ${rowNumber}: add a model answer.`);
  }

  return {
    courseSlug,
    format,
    difficulty,
    prompt,
    options: format === "mcq" ? options : [],
    answerIndex,
    modelAnswer,
  };
}

export function parseQuestionFile(content: string, fileName: string): ImportedQuestion[] {
  if (content.length > 2_000_000) throw new Error("Question files must be smaller than 2 MB.");

  let rows: Record<string, unknown>[];
  if (fileName.toLowerCase().endsWith(".json")) {
    const parsed: unknown = JSON.parse(content);
    if (!Array.isArray(parsed)) throw new Error("JSON file must contain an array of questions.");
    rows = parsed.filter((item): item is Record<string, unknown> =>
      typeof item === "object" && item !== null && !Array.isArray(item),
    );
    if (rows.length !== parsed.length) throw new Error("Every question in the JSON file must be an object.");
  } else if (fileName.toLowerCase().endsWith(".csv")) {
    const [headerRow, ...dataRows] = parseRows(content.replace(/^\uFEFF/, ""));
    if (!headerRow) throw new Error("CSV file is empty.");
    const headers = headerRow.map((header) => header.trim().toLowerCase());
    rows = dataRows.map((values) => Object.fromEntries(headers.map((header, index) => [header, values[index] ?? ""])));
  } else {
    throw new Error("Choose a .json or .csv question file.");
  }

  if (rows.length === 0 || rows.length > 500) {
    throw new Error("Upload between 1 and 500 questions at a time.");
  }
  return rows.map((row, index) => normalizeQuestion(row, index + 1));
}
