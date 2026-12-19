// Synthetic catalog for the local patient demo. No clinical guidance or live prices.
export const homeVisitFee = 30;

export const tests = [
  {
    code: "CBC",
    ar: "صورة دم كاملة",
    en: "Complete Blood Count",
    price: 150,
    icon: "drop",
    home: true,
    prep: "none",
  },
  { code: "VIT-D", ar: "فيتامين د", en: "Vitamin D", price: 450, icon: "sun", home: true, prep: "none" },
  {
    code: "FBS",
    ar: "سكر صائم",
    en: "Fasting Blood Sugar",
    price: 80,
    icon: "sugar",
    home: true,
    prep: "fast",
  },
  {
    code: "TSH",
    ar: "هرمون الغدة الدرقية",
    en: "Thyroid Stimulating Hormone",
    price: 250,
    icon: "thyroid",
    home: true,
    prep: "ask",
  },
  {
    code: "HBA1C",
    ar: "السكر التراكمي",
    en: "Glycated Hemoglobin",
    price: 200,
    icon: "pulse",
    home: true,
    prep: "none",
  },
  {
    code: "UA",
    ar: "تحليل بول كامل",
    en: "Urinalysis",
    price: 100,
    icon: "tube",
    home: false,
    prep: "ask",
  },
] as const;
export const packages = [
  {
    code: "CHECK",
    ar: "باقة الاطمئنان",
    en: "Wellness panel",
    price: 600,
    icon: "box",
    home: true,
    prep: "fast",
    items: ["CBC", "VIT-D", "FBS"],
    description: {
      ar: "بتجمع قياس عدد خلايا الدم ومستوى فيتامين د وسكر الدم أثناء الصيام في زيارة واحدة.",
      en: "Check blood cell counts, vitamin D levels and fasting blood sugar in one visit.",
    },
  },
  {
    code: "GLU",
    ar: "باقة متابعة السكر",
    en: "Blood sugar panel",
    price: 240,
    icon: "box",
    home: true,
    prep: "fast",
    items: ["FBS", "HBA1C"],
    description: {
      ar: "بتوضح مستوى السكر وقت الصيام ومتوسطه خلال آخر شهرين أو تلاتة.",
      en: "Compare fasting blood sugar with your average over the last two to three months.",
    },
  },
] as const;
export const catalog = [...tests, ...packages];
export type Item = (typeof catalog)[number];
export type Translate = (ar: string, en: string) => string;
function packageTests(item: (typeof packages)[number]) {
  return tests.filter((test) => item.items.some((code) => code === test.code));
}
export function testNames(item: (typeof packages)[number], ar: boolean) {
  return new Intl.ListFormat(ar ? "ar-EG" : "en-EG").format(
    packageTests(item).map((test) => (ar ? test.ar : test.en)),
  );
}
export function savings(item: (typeof packages)[number]) {
  return packageTests(item).reduce((sum, test) => sum + test.price, 0) - item.price;
}
export function preparation(item: Item, t: Translate) {
  if (item.prep === "fast")
    return t("يتطلب صيامًا، راجع المعمل للمدة", "Fasting required. Ask the lab about duration.");
  if (item.prep === "ask") return t("راجع المعمل للتحضير", "Check preparation with the lab");
  return t("لا يحتاج صيام", "No fasting required");
}
export function included(item: Item) {
  return "items" in item ? [...item.items] : [item.code];
}
export function money(value: number, ar: boolean) {
  return new Intl.NumberFormat(ar ? "ar-EG-u-nu-latn" : "en-EG", {
    style: "currency",
    currency: "EGP",
    maximumFractionDigits: 0,
    minimumFractionDigits: 0,
  }).format(value);
}
