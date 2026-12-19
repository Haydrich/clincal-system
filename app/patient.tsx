"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { homeVisitFee, included, money, type Item, type Translate } from "./catalog";
import { Icon, Logo } from "./icons";
import Booking from "./booking";

type Filter = "all" | "tests" | "packages";
type Channel = "whatsapp" | "facebook";
type Panel = "booking" | Channel | null;
type PatientState = {
  ar: boolean;
  t: Translate;
  chosen: Item[];
  toggle: (item: Item) => void;
  openChannel: (channel: Channel) => void;
  filter: Filter;
  query: string;
  homeOnly: boolean;
  search: (value: string) => void;
  setHomeOnly: (value: boolean) => void;
  switchTab: (f: Filter) => void;
  browse: (f: Filter) => void;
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
    if (completed && !p) {
      setCompleted(false);
      setHome(false);
      setChosen([]);
      setConflict(null);
      browse("all", true);
    }
    setMenu(false);
    setPanel(p);
    if (p) dialog.current?.showModal();
    else dialog.current?.close();
  }
  function switchTab(next: Filter) {
    setConflict(null);
    fade.current?.cancel();
    fade.current = null;
    const panel = onHome ? document.getElementById("catalog-results") : null;
    if (
      next === filter ||
      !panel?.animate ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setFilter(next);
      return;
    }

    const out = panel.animate(
      { opacity: [1, 0] },
      { duration: 90, easing: "ease-in", fill: "forwards" },
    );
    fade.current = out;
    out.onfinish = () => {
      if (fade.current !== out || !panel.isConnected) return;
      setFilter(next);
      out.cancel();
      fade.current = panel.animate({ opacity: [0, 1] }, { duration: 150, easing: "ease-out" });
    };
  }
  function browse(f: Filter, top = false) {
    setQuery("");
    switchTab(f);
    setHomeOnly(false);
    setMenu(false);
    if (!onHome) router.push(top ? "/" : "/#catalog");
    else if (top) window.scrollTo(0, 0);
    else document.getElementById("catalog")?.scrollIntoView();
  }
  function toggle(item: Item) {
    setConflict(null);
    if (chosen.includes(item)) {
      if (chosen.length === 1) setHome(false);
      setChosen(chosen.filter((i) => i !== item));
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
  const whatsapp = t("تواصل عبر واتساب", "Contact via WhatsApp");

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
          <button className="brand" onClick={() => browse("all", true)}>
            <Logo />
            <bdi dir="ltr">[Lab Name]</bdi>
          </button>
          <nav className={menu ? "expanded" : ""} aria-label={t("التنقل", "Navigation")}>
            <button
              aria-current={onHome && filter === "all" ? "page" : undefined}
              onClick={() => browse("all", true)}
            >
              {t("الرئيسية", "Home")}
            </button>
            <button
              aria-current={onHome && filter === "tests" ? "page" : undefined}
              onClick={() => browse("tests")}
            >
              {t("التحاليل", "Tests")}
            </button>
            <button
              aria-current={onHome && filter === "packages" ? "page" : undefined}
              onClick={() => browse("packages")}
            >
              {t("الباقات", "Packages")}
            </button>
            <Link href="/#faq" onClick={() => setMenu(false)}>
              {faq}
            </Link>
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
            openChannel: open,
          }}
        >
          {children}
        </PatientContext>
      </main>
      <footer className="wrap">
        <span>
          {t(
            "نسخة تجريبية • الأسعار والمواعيد وتعليمات التحضير للتجربة فقط.",
            "Demo only • Prices, slots and preparation details are illustrative.",
          )}
        </span>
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
        <button
          className="whatsapp-float"
          title={whatsapp}
          aria-label={whatsapp}
          onClick={() => open("whatsapp")}
        >
          <Icon name="chat" size={29} />
        </button>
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
        aria-label={
          panel === "facebook"
            ? facebook
            : panel === "whatsapp"
              ? whatsapp
              : t("تفاصيل الحجز", "Booking details")
        }
        onCancel={() => open(null)}
        onClick={(e) => {
          if (e.target === dialog.current) open(null);
        }}
      >
        <div className="dialog-inner">
          <button className="icon-button" onClick={() => open(null)} aria-label={t("إغلاق", "Close")}>
            <Icon name="close" />
          </button>
          <Booking
            key={chosen.map((x) => x.code).join(",")}
            {...{ ar, t, chosen, total, home, setHome, toggle }}
            visible={panel === "booking"}
            close={() => open(null)}
            chooseTests={() => {
              open(null);
              browse("all");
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
          {panel === "whatsapp" && (
            <div className="info">
              <h2>{whatsapp}</h2>
              <div className="summary">
                <strong>{t("رقم واتساب المعمل", "Lab WhatsApp number")}</strong>
                <bdi dir="ltr">+20 1X XXXX XXXX</bdi>
              </div>
              <p>
                {t(
                  "إرسال الرسائل متوقف في النسخة التجريبية لحد ما يتحدد رقم المعمل.",
                  "Messaging is off in this demo until a lab number is configured.",
                )}
              </p>
            </div>
          )}
        </div>
      </dialog>
    </>
  );
}
