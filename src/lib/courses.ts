export type Question = { q: string; options: string[]; answer: number };
export type QuestionFormat = "mcq" | "essay" | "practicals";
export type DifficultyLevel = 1 | 2 | 3;

export type Course = {
  slug: string;
  title: string;
  minutes: number;
  hue: number;
  questions: Question[];
};

export const questionFormats: {
  value: QuestionFormat;
  label: string;
  available: boolean;
}[] = [
  { value: "mcq", label: "MCQ", available: true },
  { value: "essay", label: "Essay", available: false },
  { value: "practicals", label: "Practicals", available: false },
];

export const difficultyLevels: DifficultyLevel[] = [1, 2, 3];

export const courses: Course[] = [
  {
    slug: "cellular-general-pathology",
    title: "Cellular and General Pathology",
    minutes: 30,
    hue: 250,
    questions: [
      { q: "Rosenthal fibres contain alpha-B crystallin, HSP27 and ubiquitin.", options: ["True", "False"], answer: 0 },
      { q: "Oral defence against indigenous flora includes secretory IgA elaboration by mucosal lymphocytes and plasma cells.", options: ["True", "False"], answer: 0 },
      { q: "Stress ulcers are most common in individuals with shock, sepsis, or severe trauma.", options: ["True", "False"], answer: 0 },
      { q: "The complications of peptic ulcer include gastric outlet obstruction from oedema or scarring of pyloric channel ulcers.", options: ["True", "False"], answer: 0 },
      { q: "Adenomatous gastric polyps are associated with chronic gastritis.", options: ["True", "False"], answer: 1 },
      { q: "The first leukocytes to arrive in acute inflammation are neutrophils.", options: ["True", "False"], answer: 0 },
      { q: "Granulomas are mainly composed of epithelioid macrophages.", options: ["True", "False"], answer: 0 },
      { q: "Histamine is mainly released by mast cells.", options: ["True", "False"], answer: 0 },
      { q: "Granulation tissue is characterised by new capillaries and fibroblasts.", options: ["True", "False"], answer: 0 },
      { q: "The inflammation response characteristic rubor refers to pain.", options: ["True", "False"], answer: 1 },
      { q: "Virchow triad includes endothelial injury, stasis, and hypercoagulability.", options: ["True", "False"], answer: 0 },
      { q: "Most pulmonary emboli originate from deep leg veins.", options: ["True", "False"], answer: 0 },
      { q: "Lines of Zahn are found in thrombi formed in flowing blood.", options: ["True", "False"], answer: 0 },
      { q: "Oedema due to low plasma protein is seen in nephrotic syndrome.", options: ["True", "False"], answer: 0 },
      { q: "Septic shock is primarily caused by blood loss.", options: ["True", "False"], answer: 1 },
    ],
  },
  {
    slug: "systemic-pathology",
    title: "Systemic Pathology",
    minutes: 48,
    hue: 265,
    questions: [
      { q: "Aschoff bodies are pathognomonic for rheumatic heart disease.", options: ["True", "False"], answer: 0 },
      { q: "The most common site of atherosclerosis is the abdominal aorta.", options: ["True", "False"], answer: 0 },
      { q: "Reed-Sternberg cells are seen in Hodgkin lymphoma.", options: ["True", "False"], answer: 0 },
      { q: "Barrett oesophagus is an example of metaplasia.", options: ["True", "False"], answer: 0 },
      { q: "Curschmann spirals are found in asthma.", options: ["True", "False"], answer: 0 },
      { q: "A raised troponin level indicates myocardial damage.", options: ["True", "False"], answer: 0 },
      { q: "HbA1c reflects glycaemic control over about 2 to 3 months.", options: ["True", "False"], answer: 0 },
      { q: "Serum amylase is markedly elevated in acute pancreatitis.", options: ["True", "False"], answer: 0 },
      { q: "ALT is most specific for liver injury.", options: ["True", "False"], answer: 0 },
      { q: "Normal fasting blood glucose is approximately 3.9 to 5.5 mmol/L.", options: ["True", "False"], answer: 0 },
      { q: "A benign tumour of glandular epithelium is an adenoma.", options: ["True", "False"], answer: 0 },
      { q: "p53 is a tumour suppressor gene.", options: ["True", "False"], answer: 0 },
      { q: "Sarcomas most commonly spread via the blood.", options: ["True", "False"], answer: 0 },
      { q: "HPV is strongly associated with cervical cancer.", options: ["True", "False"], answer: 0 },
      { q: "Alpha-fetoprotein is a tumour marker for hepatocellular carcinoma.", options: ["True", "False"], answer: 0 },
      { q: "Rigor mortis usually becomes fully established within about 12 hours.", options: ["True", "False"], answer: 0 },
      { q: "Cherry-red lividity suggests carbon monoxide poisoning.", options: ["True", "False"], answer: 0 },
      { q: "Livor mortis is caused by gravitational pooling of blood.", options: ["True", "False"], answer: 0 },
      { q: "Algor mortis refers to body cooling after death.", options: ["True", "False"], answer: 0 },
      { q: "Tattooing around a gunshot wound indicates a close-range shot.", options: ["True", "False"], answer: 0 },
    ],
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
