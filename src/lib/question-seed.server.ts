import type { DifficultyLevel } from "@/lib/courses";

export type SeedQuestion = {
  courseSlug: string;
  format: "mcq";
  difficulty: DifficultyLevel;
  prompt: string;
  options: string[];
  answerIndex: number;
  modelAnswer: string;
};

const seed = (
  courseSlug: string,
  prompt: string,
  options: string[],
  answerIndex: number,
): SeedQuestion => ({
  courseSlug,
  format: "mcq",
  difficulty: 1,
  prompt,
  options,
  answerIndex,
  modelAnswer: "",
});

export const initialQuestions: SeedQuestion[] = [
  seed("cellular-general-pathology", "Rosenthal fibres contain alpha-B crystallin, HSP27 and ubiquitin.", ["True", "False"], 0),
  seed("cellular-general-pathology", "Oral defence against indigenous flora includes secretory IgA elaboration by mucosal lymphocytes and plasma cells.", ["True", "False"], 0),
  seed("cellular-general-pathology", "Stress ulcers are most common in individuals with shock, sepsis, or severe trauma.", ["True", "False"], 0),
  seed("cellular-general-pathology", "The complications of peptic ulcer include gastric outlet obstruction from oedema or scarring of pyloric channel ulcers.", ["True", "False"], 0),
  seed("cellular-general-pathology", "Adenomatous gastric polyps are associated with chronic gastritis.", ["True", "False"], 1),
  seed("cellular-general-pathology", "The first leukocytes to arrive in acute inflammation are neutrophils.", ["True", "False"], 0),
  seed("cellular-general-pathology", "Granulomas are mainly composed of epithelioid macrophages.", ["True", "False"], 0),
  seed("cellular-general-pathology", "Histamine is mainly released by mast cells.", ["True", "False"], 0),
  seed("cellular-general-pathology", "Granulation tissue is characterised by new capillaries and fibroblasts.", ["True", "False"], 0),
  seed("cellular-general-pathology", "The inflammation response characteristic rubor refers to pain.", ["True", "False"], 1),
  seed("cellular-general-pathology", "Virchow triad includes endothelial injury, stasis, and hypercoagulability.", ["True", "False"], 0),
  seed("cellular-general-pathology", "Most pulmonary emboli originate from deep leg veins.", ["True", "False"], 0),
  seed("cellular-general-pathology", "Lines of Zahn are found in thrombi formed in flowing blood.", ["True", "False"], 0),
  seed("cellular-general-pathology", "Oedema due to low plasma protein is seen in nephrotic syndrome.", ["True", "False"], 0),
  seed("cellular-general-pathology", "Septic shock is primarily caused by blood loss.", ["True", "False"], 1),
  seed("systemic-pathology", "Aschoff bodies are pathognomonic for rheumatic heart disease.", ["True", "False"], 0),
  seed("systemic-pathology", "The most common site of atherosclerosis is the abdominal aorta.", ["True", "False"], 0),
  seed("systemic-pathology", "Reed-Sternberg cells are seen in Hodgkin lymphoma.", ["True", "False"], 0),
  seed("systemic-pathology", "Barrett oesophagus is an example of metaplasia.", ["True", "False"], 0),
  seed("systemic-pathology", "Curschmann spirals are found in asthma.", ["True", "False"], 0),
  seed("systemic-pathology", "A raised troponin level indicates myocardial damage.", ["True", "False"], 0),
  seed("systemic-pathology", "HbA1c reflects glycaemic control over about 2 to 3 months.", ["True", "False"], 0),
  seed("systemic-pathology", "Serum amylase is markedly elevated in acute pancreatitis.", ["True", "False"], 0),
  seed("systemic-pathology", "ALT is most specific for liver injury.", ["True", "False"], 0),
  seed("systemic-pathology", "Normal fasting blood glucose is approximately 3.9 to 5.5 mmol/L.", ["True", "False"], 0),
  seed("systemic-pathology", "A benign tumour of glandular epithelium is an adenoma.", ["True", "False"], 0),
  seed("systemic-pathology", "p53 is a tumour suppressor gene.", ["True", "False"], 0),
  seed("systemic-pathology", "Sarcomas most commonly spread via the blood.", ["True", "False"], 0),
  seed("systemic-pathology", "HPV is strongly associated with cervical cancer.", ["True", "False"], 0),
  seed("systemic-pathology", "Alpha-fetoprotein is a tumour marker for hepatocellular carcinoma.", ["True", "False"], 0),
  seed("systemic-pathology", "Rigor mortis usually becomes fully established within about 12 hours.", ["True", "False"], 0),
  seed("systemic-pathology", "Cherry-red lividity suggests carbon monoxide poisoning.", ["True", "False"], 0),
  seed("systemic-pathology", "Livor mortis is caused by gravitational pooling of blood.", ["True", "False"], 0),
  seed("systemic-pathology", "Algor mortis refers to body cooling after death.", ["True", "False"], 0),
  seed("systemic-pathology", "Tattooing around a gunshot wound indicates a close-range shot.", ["True", "False"], 0),
];
