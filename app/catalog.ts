export const homeVisitFee = 30;
export type Translate = (ar: string, en: string) => string;
type Member = {
  code: string;
  ar: string;
  en: string;
  price: number;
  prep_ar: string | null;
  prep_en: string | null;
};
export type Item = Member & {
  key: string;
  id: number;
  kind: "test" | "package";
  home: boolean;
  prep: "fast" | "none" | "ask";
  icon: "tube" | "sugar" | "pulse" | "sun" | "drop" | "thyroid" | "box";
  members: Member[] | null;
};
export function testNames(item: Item, ar: boolean) {
  return new Intl.ListFormat(ar ? "ar-EG" : "en-EG").format(
    (item.members ?? []).map((test) => (ar ? test.ar : test.en)),
  );
}
export function savings(item: Item) {
  return (item.members ?? []).reduce((sum, test) => sum + test.price, 0) - item.price;
}
export function preparation(item: Item, t: Translate) {
  const guidance = (item.members ?? [item])
    .map((test) => t(test.prep_ar ?? "", test.prep_en ?? ""))
    .filter(Boolean);
  if (item.prep === "fast")
    guidance.unshift(
      t("يتطلب صيامًا، راجع المعمل للمدة", "Fasting required. Ask the lab about duration."),
    );
  if (guidance.length) return [...new Set(guidance)].join(" · ");
  return item.prep === "none"
    ? t("لا يحتاج صيام", "No fasting required")
    : t("راجع المعمل للتحضير", "Check preparation with the lab");
}
export function included(item: Item) {
  return item.members?.map((test) => test.code) ?? [item.code];
}
export function money(value: number, ar: boolean) {
  return new Intl.NumberFormat(ar ? "ar-EG-u-nu-latn" : "en-EG", {
    style: "currency",
    currency: "EGP",
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  }).format(value);
}
