export type Question = { q: string; options: string[]; answer: number };
export type Course = {
  code: string;
  slug: string;
  title: string;
  level: 300 | 400;
  minutes: number;
  hue: number;
  questions: Question[];
};

export const courses: Course[] = [
  {
    code: "PATH 302", slug: "path-302", title: "General Pathology I", level: 300, minutes: 10, hue: 250,
    questions: [
      { q: "Which cell organelle swells first in reversible cell injury?", options: ["Nucleus", "Mitochondria", "Golgi apparatus", "Lysosome"], answer: 1 },
      { q: "Coagulative necrosis is most characteristic of which organ infarct?", options: ["Brain", "Heart", "Lung abscess", "Pancreas"], answer: 1 },
      { q: "Liquefactive necrosis typically occurs in the:", options: ["Kidney", "Spleen", "Brain", "Liver"], answer: 2 },
      { q: "Programmed cell death is called:", options: ["Necrosis", "Apoptosis", "Autolysis", "Atrophy"], answer: 1 },
      { q: "Increase in cell number is termed:", options: ["Hypertrophy", "Hyperplasia", "Metaplasia", "Dysplasia"], answer: 1 },
    ],
  },
  {
    code: "PATH 304", slug: "path-304", title: "Inflammation & Repair", level: 300, minutes: 10, hue: 210,
    questions: [
      { q: "The first leukocytes to arrive in acute inflammation are:", options: ["Lymphocytes", "Neutrophils", "Monocytes", "Eosinophils"], answer: 1 },
      { q: "A granuloma is composed mainly of:", options: ["Neutrophils", "Epithelioid macrophages", "Plasma cells", "Mast cells"], answer: 1 },
      { q: "Histamine is mainly released by:", options: ["Mast cells", "Neutrophils", "Platelets only", "Hepatocytes"], answer: 0 },
      { q: "Granulation tissue is characterised by:", options: ["Dense collagen", "New capillaries and fibroblasts", "Fat cells", "Calcification"], answer: 1 },
      { q: "Rubor in inflammation refers to:", options: ["Heat", "Swelling", "Redness", "Pain"], answer: 2 },
    ],
  },
  {
    code: "PATH 306", slug: "path-306", title: "Haemodynamic Disorders", level: 300, minutes: 10, hue: 190,
    questions: [
      { q: "Virchow's triad includes all EXCEPT:", options: ["Endothelial injury", "Stasis", "Hypercoagulability", "Hypotension"], answer: 3 },
      { q: "Most pulmonary emboli originate from:", options: ["Deep leg veins", "Heart valves", "Portal vein", "Carotid artery"], answer: 0 },
      { q: "Lines of Zahn are found in:", options: ["Post-mortem clots", "Thrombi formed in flowing blood", "Emboli of fat", "Infarcts"], answer: 1 },
      { q: "Oedema due to low plasma protein is seen in:", options: ["Nephrotic syndrome", "Asthma", "Gout", "Anaemia"], answer: 0 },
      { q: "Septic shock is primarily caused by:", options: ["Blood loss", "Microbial infection", "Heart failure", "Allergy"], answer: 1 },
    ],
  },
  {
    code: "PATH 401", slug: "path-401", title: "Systemic Pathology I", level: 400, minutes: 12, hue: 265,
    questions: [
      { q: "Aschoff bodies are pathognomonic for:", options: ["Rheumatic heart disease", "Infective endocarditis", "Myocardial infarction", "Pericarditis"], answer: 0 },
      { q: "The most common site of atherosclerosis is the:", options: ["Abdominal aorta", "Pulmonary artery", "Renal vein", "Radial artery"], answer: 0 },
      { q: "Reed–Sternberg cells are seen in:", options: ["Hodgkin lymphoma", "CML", "Multiple myeloma", "ALL"], answer: 0 },
      { q: "Barrett's oesophagus is an example of:", options: ["Hyperplasia", "Metaplasia", "Atrophy", "Anaplasia"], answer: 1 },
      { q: "Curschmann spirals are found in:", options: ["Asthma", "Tuberculosis", "Pneumonia", "Silicosis"], answer: 0 },
    ],
  },
  {
    code: "PATH 402", slug: "Path402", title: "Clinical Biochemistry", level: 400, minutes: 12, hue: 225,
    questions: [
      { q: "A raised troponin level indicates damage to the:", options: ["Liver", "Myocardium", "Kidney", "Pancreas"], answer: 1 },
      { q: "HbA1c reflects glycaemic control over about:", options: ["1 week", "2–3 months", "1 year", "24 hours"], answer: 1 },
      { q: "Serum amylase is markedly elevated in:", options: ["Acute pancreatitis", "Hepatitis", "Gout", "Asthma"], answer: 0 },
      { q: "ALT is most specific for injury to the:", options: ["Heart", "Liver", "Muscle", "Bone"], answer: 1 },
      { q: "Normal fasting blood glucose is approximately:", options: ["2–3 mmol/L", "3.9–5.5 mmol/L", "8–10 mmol/L", "12–14 mmol/L"], answer: 1 },
    ],
  },
  {
    code: "PATH 403", slug: "path-403", title: "Neoplasia", level: 400, minutes: 12, hue: 240,
    questions: [
      { q: "A benign tumour of glandular epithelium is a:", options: ["Carcinoma", "Adenoma", "Sarcoma", "Lymphoma"], answer: 1 },
      { q: "p53 is best described as a:", options: ["Oncogene", "Tumour suppressor gene", "Growth factor", "Viral protein"], answer: 1 },
      { q: "Sarcomas most commonly spread via:", options: ["Lymphatics", "Blood", "Transcoelomic route", "Implantation"], answer: 1 },
      { q: "HPV is strongly associated with cancer of the:", options: ["Cervix", "Stomach", "Thyroid", "Bone"], answer: 0 },
      { q: "Alpha-fetoprotein is a tumour marker for:", options: ["Prostate cancer", "Hepatocellular carcinoma", "Breast cancer", "Melanoma"], answer: 1 },
    ],
  },
  {
    code: "PATH 404", slug: "path-404", title: "Forensic & Chemical Pathology", level: 400, minutes: 12, hue: 205,
    questions: [
      { q: "Rigor mortis usually becomes fully established within:", options: ["30 minutes", "About 12 hours", "3 days", "1 week"], answer: 1 },
      { q: "Cherry-red lividity suggests poisoning by:", options: ["Carbon monoxide", "Arsenic", "Lead", "Opioids"], answer: 0 },
      { q: "Livor mortis is caused by:", options: ["Muscle stiffening", "Gravitational pooling of blood", "Cooling of the body", "Decomposition gases"], answer: 1 },
      { q: "Algor mortis refers to:", options: ["Body cooling", "Stiffening", "Discoloration", "Putrefaction"], answer: 0 },
      { q: "Tattooing around a gunshot wound indicates:", options: ["Distant shot", "Close-range shot", "Exit wound", "Ricochet"], answer: 1 },
    ],
  },
];

export const getCourse = (slug: string) => courses.find((c) => c.slug === slug);
