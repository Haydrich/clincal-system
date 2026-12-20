"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { homeVisitFee, included, money, type Item, type Translate } from "./catalog";
import { Icon, Logo } from "./icons";
import Booking from "./booking";
import { whatsappHref } from "./whatsapp";

// NANPA reserves 555-0100 through 555-0199 for fictional, non-working numbers.
export const labPhone = "+1 202 555 0147";
export const phoneHref = `tel:${labPhone.replaceAll(" ", "")}`;

type Filter = "all" | "tests" | "packages";
type Panel = "booking" | "facebook" | null;
type PatientState = {
  ar: boolean;
  t: Translate;
  chosen: Item[];
  toggle: (item: Item) => void;
  openFacebook: () => void;
  filter: Filter;
  query: string;
  homeOnly: boolean;
  search: (value: string) => void;
  setHomeOnly: (value: boolean) => void;
  switchTab: (f: Filter) => void;
  browse: () => void;
};
const PatientContext = createContext<PatientState | null>(null);
export function usePatient() {
  const patient = useContext(PatientContext);
  if (!patient) throw new Error("Missing patient layout");
  return patient;
}

export default function Patient({
  initialArabic,
  children,
}: {
  initialArabic: boolean;
  children: React.ReactNode;
}) {
  const path = usePathname();
  const onHome = path === "/";
  const staff = path.startsWith("/staff");
  const router = useRouter();
  const [ar, setAr] = useState(initialArabic);
  const t: Translate = (a, e) => (ar ? a : e);
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [homeOnly, setHomeOnly] = useState(false);
  const [home, setHome] = useState(false);
  const [chosen, setChosen] = useState<Item[]>([]);
  const [menu, setMenu] = useState(false);
  const [panel, setPanel] = useState<Panel>(null);
  const [conflict, setConflict] = useState<Item | null>(null);
  const [sending, setSending] = useState(false);
  const [completed, setCompleted] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const fade = useRef<Animation | null>(null);
  const total = chosen.reduce((sum, item) => sum + item.price, 0) + (home ? homeVisitFee : 0);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const update = () => {
      try {
        if (localStorage.getItem("lab-theme")) return;
      } catch {}
      document.documentElement.dataset.theme = media.matches ? "dark" : "light";
    };
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  function switchLanguage() {
    const lang = ar ? "en" : "ar";
    document.documentElement.lang = lang;
    document.documentElement.dir = ar ? "ltr" : "rtl";
    document.cookie = "lab-lang=" + lang + "; Path=/; Max-Age=31536000; SameSite=Lax";
    setAr(!ar);
  }
  function theme() {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("lab-theme", next);
    } catch {}
  }
  function open(p: Panel) {
    if (sending) return;
    if (completed && !p) {
      setCompleted(false);
      setHome(false);
      setChosen([]);
      setConflict(null);
      browse(true);
    }
    setMenu(false);
    setPanel(p);
    if (p) dialog.current?.showModal();
    else dialog.current?.close();
  }
  // Keep the old results hidden until React has rendered the next list.
  useLayoutEffect(() => {
    const out = fade.current;
    const panel = document.getElementById("catalog-results");
    if (!out || !panel) return;
    const from = panel.offsetHeight;
    out.cancel();
    fade.current = null;
    panel.animate(
      { opacity: [0, 1], height: [from + "px", panel.offsetHeight + "px"] },
      { duration: 180, easing: "ease-out" },
    );
  }, [filter]);

  function switchTab(next: Filter) {
    setConflict(null);
    const panel = document.getElementById("catalog-results");
    const height = panel?.offsetHeight;
    panel?.getAnimations?.().forEach((animation) => animation.cancel());
    fade.current = null;
    if (
      next === filter ||
      !panel?.animate ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setFilter(next);
      return;
    }
    const out = panel.animate(
      { opacity: [1, 0], height: [height + "px", height + "px"] },
      { duration: 90, easing: "ease-in", fill: "forwards" },
    );
    fade.current = out;
    out.onfinish = () => {
      if (fade.current === out && panel.isConnected) setFilter(next);
    };
  }
  function browse(top = false) {
    search("");
    setHomeOnly(false);
    setMenu(false);
    if (!onHome) router.push(top ? "/" : "/#catalog");
    else if (top) window.scrollTo(0, 0);
    else document.getElementById("catalog")?.scrollIntoView();
  }
  function toggle(item: Item) {
    setConflict(null);
    if (chosen.some((i) => i.key === item.key)) {
      if (chosen.length === 1) setHome(false);
      setChosen(chosen.filter((i) => i.key !== item.key));
      return;
    }
    const overlap = chosen.find((i) => included(i).some((code) => included(item).includes(code)));
    if (overlap) {
      setConflict(overlap);
      return;
    }
    if (!item.home) setHome(false);
    setChosen([...chosen, item]);
  }
  const about = t("من نحن", "About us");
  const contact = t("اتصل بنا", "Contact us");
  const chat = whatsappHref(t);
  const whatsapp = chat
    ? t("تواصل عبر واتساب", "Contact via WhatsApp")
    : t("واتساب غير متاح حاليًا", "WhatsApp is currently unavailable");

  function search(value: string) {
    fade.current?.cancel();
    fade.current = null;
    setQuery(value);
    setFilter("all");
    setConflict(null);
  }
  const faq = t("الأسئلة الشائعة", "FAQs");
  const facebook = t("صفحة المعمل على فيسبوك", "Lab Facebook page");
  const showBar = onHome && chosen.length > 0;
  return (
    <>
      <header>
        <div className="wrap bar">
          <button className="brand" onClick={() => browse(true)}>
            <Logo />
            <bdi dir="ltr">[Lab Name]</bdi>
          </button>
          {!staff && (
            <>
              <nav className={menu ? "expanded" : ""} aria-label={t("التنقل", "Navigation")}>
                <button aria-current={onHome ? "page" : undefined} onClick={() => browse(true)}>
                  {t("الرئيسية", "Home")}
                </button>
                <Link
                  href="/about"
                  aria-current={path === "/about" ? "page" : undefined}
                  onClick={() => setMenu(false)}
                >
                  {about}
                </Link>
                <Link
                  href="/contact"
                  aria-current={path === "/contact" ? "page" : undefined}
                  onClick={() => setMenu(false)}
                >
                  {contact}
                </Link>
              </nav>
              <a
                className="header-phone"
                href={phoneHref}
                aria-label={t("اتصل بالمعمل", "Call the lab") + " " + labPhone}
              >
                <Icon name="phone" size={19} />
                <bdi dir="ltr">{labPhone}</bdi>
              </a>
            </>
          )}
          <div className="tools">
            <button
              className="icon-button theme"
              type="button"
              onClick={theme}
              aria-label={t("تغيير المظهر", "Switch theme")}
            >
              <Icon name="moon" />
              <Icon name="sun" />
            </button>
            <button
              type="button"
              className="language"
              onClick={switchLanguage}
              aria-label={t("English", "العربية")}
            >
              <Icon name="globe" size={18} />
              {t("EN", "عربي")}
            </button>
            {!staff && (
              <>
                <button
                  className="primary cart"
                  onClick={() => open("booking")}
                  aria-label={t("حجزي", "My booking") + " (" + chosen.length + ")"}
                >
                  <Icon name="bag" />
                  <span>{t("حجزي", "My booking")}</span>
                  <b>{chosen.length}</b>
                </button>
                <button
                  className="mobile-menu icon-button"
                  aria-expanded={menu}
                  aria-label={t("القائمة", "Menu")}
                  onClick={() => setMenu(!menu)}
                >
                  <Icon name={menu ? "close" : "menu"} />
                </button>
              </>
            )}
          </div>
        </div>
      </header>
      <main className="wrap">
        <PatientContext
          value={{
            ar,
            t,
            chosen,
            toggle,
            query,
            search,
            homeOnly,
            setHomeOnly,
            filter,
            switchTab,
            browse,
            openFacebook: () => open("facebook"),
          }}
        >
          {children}
        </PatientContext>
      </main>
      {!staff && (
        <>
          <footer>
            <div className="wrap">
              <div className="footer-links">
                <div className="footer-brand">
                  <button className="brand" onClick={() => browse(true)}>
                    <Logo />
                    <bdi dir="ltr">[Lab Name]</bdi>
                  </button>
                  <p>
                    {t(
                      "معمل تحاليل طبية في مدينة نصر، القاهرة.",
                      "Medical laboratory in Nasr City, Cairo.",
                    )}
                  </p>
                </div>
                <section>
                  <h2>{t("روابط سريعة", "Quick links")}</h2>
                  <button onClick={() => browse(true)}>{t("الرئيسية", "Home")}</button>
                  <button onClick={() => browse()}>{t("التحاليل والباقات", "Tests & packages")}</button>
                  <Link href="/about" onClick={() => setMenu(false)}>
                    {about}
                  </Link>
                  <Link href="/#faq" onClick={() => setMenu(false)}>
                    {faq}
                  </Link>
                </section>
                <section>
                  <h2>{t("تواصل معنا", "Get in touch")}</h2>
                  <Link href="/contact" onClick={() => setMenu(false)}>
                    <Icon name="pin" size={18} />
                    {t("بيانات الفرع", "Branch details")}
                  </Link>
                  <a href={phoneHref}>
                    <Icon name="phone" size={18} />
                    <bdi dir="ltr">{labPhone}</bdi>
                  </a>
                  <a
                    href={chat}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-disabled={!chat}
                    title={whatsapp}
                  >
                    <Icon name="chat" size={19} />
                    {t("واتساب", "WhatsApp")}
                  </a>
                </section>
                <section>
                  <h2>{t("تابعنا", "Follow us")}</h2>
                  <button onClick={() => open("facebook")}>
                    <span className="network facebook">
                      <Icon name="facebook" size={17} />
                    </span>
                    {t("فيسبوك", "Facebook")}
                  </button>
                </section>
              </div>
              <small>
                {t(
                  "نسخة تجريبية • الأسعار والمواعيد وبيانات التواصل للتجربة فقط.",
                  "Demo only • Prices, appointments and contact details are illustrative.",
                )}
              </small>
            </div>
          </footer>
          <div className="patient-dock">
            {onHome && conflict && (
              <div role="alert" className="notice">
                {t(
                  "فيه تحليل مشترك مع " + conflict.ar + "، شيله من حجزك الأول.",
                  "Overlaps with " + conflict.en + ". Remove it from your booking first.",
                )}
                <button aria-label={t("إغلاق", "Close")} onClick={() => setConflict(null)}>
                  <Icon name="close" />
                </button>
              </div>
            )}
            <a
              className="whatsapp-float"
              title={whatsapp}
              aria-label={whatsapp}
              href={chat}
              target="_blank"
              rel="noopener noreferrer"
              aria-disabled={!chat}
            >
              <Icon name="chat" size={29} />
            </a>
            {showBar && (
              <div className="bottom">
                <div className="wrap">
                  <div>
                    <small>
                      {home
                        ? t("شامل الزيارة المنزلية", "Includes home visit")
                        : t("إجمالي الحجز", "Booking total")}{" "}
                      ({chosen.length})
                    </small>
                    <strong>{money(total, ar)}</strong>
                  </div>
                  <button className="primary next" onClick={() => open("booking")}>
                    {t("متابعة الحجز", "Continue booking")}
                    <Icon name="arrow" />
                  </button>
                </div>
              </div>
            )}
          </div>
          <dialog
            ref={dialog}
            aria-label={panel === "facebook" ? facebook : t("تفاصيل الحجز", "Booking details")}
            onCancel={(e) => {
              e.preventDefault();
              open(null);
            }}
            onClick={(e) => {
              if (e.target === dialog.current) open(null);
            }}
          >
            <div className="dialog-inner">
              <button
                className="icon-button"
                disabled={sending}
                onClick={() => open(null)}
                aria-label={t("إغلاق", "Close")}
              >
                <Icon name="close" />
              </button>
              <Booking
                key={chosen.map((x) => x.key).join(",")}
                {...{ ar, t, chosen, total, home, setHome, toggle, sending, setSending }}
                visible={panel === "booking"}
                close={() => open(null)}
                chooseTests={() => {
                  open(null);
                  browse();
                }}
                complete={() => setCompleted(true)}
              />

              {panel === "facebook" && (
                <div className="info">
                  <h2>{facebook}</h2>
                  <div className="summary">
                    <bdi dir="ltr">[Lab Name]</bdi>
                  </div>
                  <p>
                    {t(
                      "دي معاينة تجريبية. هنضيف رابط الصفحة الرسمية هنا لما يبقى متاح.",
                      "This is a preview. We’ll add a link when the official page is available.",
                    )}
                  </p>
                </div>
              )}
            </div>
          </dialog>
        </>
      )}
    </>
  );
}
