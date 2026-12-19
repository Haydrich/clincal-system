import type { Translate } from "./catalog";

const number = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.trim().replace(/^\+/, "");
const whatsappNumber = number && /^[1-9]\d{7,14}$/.test(number) ? number : "";

// Only predefined messages belong in URLs. Never include the patient's form or selections.
export function whatsappHref(t: Translate, afterBooking = false) {
  if (!whatsappNumber) return undefined;
  const message = afterBooking
    ? t("أهلًا، ممكن تساعدوني في تأكيد ميعاد الحجز؟", "Hi, can you help me confirm an appointment?")
    : t("أهلًا، عندي استفسار عن المعمل.", "Hi, I have a question about the lab.");
  return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
}
