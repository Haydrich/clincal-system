import { useEffect, useRef, useState } from "react";
import { homeVisitFee, money, preparation, testNames, type Item, type Translate } from "./catalog";
import { Icon } from "./icons";
import { whatsappHref } from "./whatsapp";

type Props = {
  ar: boolean;
  t: Translate;
  chosen: Item[];
  total: number;
  home: boolean;
  setHome: (value: boolean) => void;
  visible: boolean;
  toggle: (item: Item) => void;
  close: () => void;
  chooseTests: () => void;
  complete: () => void;
  sending: boolean;
  setSending: (value: boolean) => void;
};

type Slot = { visit_date: string; visit_hour: number };
export default function Booking({
  ar,
  t,
  chosen,
  total,
  home,
  setHome,
  visible,
  toggle,
  close,
  chooseTests,
  complete,
  sending,
  setSending,
}: Props) {
  const [step, setStep] = useState(0);
  const [day, setDay] = useState("");
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [failure, setFailure] = useState("");
  const [reference, setReference] = useState("");
  const requestId = useRef("");
  useEffect(() => {
    if (!visible || !chosen.length || step !== 0) return;
    const controller = new AbortController();
    setLoading(true);
    setSlots(null);
    fetch("/api/slots", { cache: "no-store", signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw Error();
        return res.json();
      })
      .then((rows: Slot[]) => {
        if (!controller.signal.aborted) setSlots(rows);
      })
      .catch(() => {
        if (!controller.signal.aborted) setSlots(null);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [visible, chosen.length, step, refresh]);
  const [hour, setHour] = useState(0);
  const [person, setPerson] = useState({ name: "", phone: "", address: "" });
  const [error, setError] = useState(false);
  const chat = whatsappHref(t, true);
  const form = useRef<HTMLFormElement>(null);
  const locale = ar ? "ar-EG" : "en-EG";
  const date = (d: string) =>
    new Intl.DateTimeFormat(locale, {
      weekday: "long",
      month: "short",
      day: "numeric",
      timeZone: "Africa/Cairo",
    }).format(new Date(d + "T00:00:00Z"));
  const time = (h: number) =>
    new Intl.DateTimeFormat(locale, {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
      timeZone: "UTC",
    }).format(Date.UTC(2026, 0, 1, h));
  const allowed = chosen.every((x) => x.home);
  const heading = [
    t("حجزك والميعاد", "Your booking & time"),
    t("بياناتك", "Your details"),
    t("راجع طلبك", "Review request"),
  ];
  const demo = t("تجربة فقط. استخدم بيانات وهمية.", "Demo only. Use fictional details.");
  const validName = person.name.trim().length >= 2;
  const phone = person.phone.trim().replace(/[٠-٩]/g, (c) => String("٠١٢٣٤٥٦٧٨٩".indexOf(c)));
  const validPhone = /^01[0125][0-9]{8}$/.test(phone) || phone === "01XXXXXXXXX";
  const validAddress = !home || person.address.trim().length >= 5;
  function go(n: number) {
    setError(false);
    setFailure("");
    setStep(n);
    requestAnimationFrame(() => {
      const dlg = form.current?.closest("dialog");
      if (dlg) dlg.scrollTop = 0;
      form.current?.querySelector("h2")?.focus();
    });
  }
  if (!visible) return null;
  if (!chosen.length)
    return (
      <div className="empty">
        <Icon name="bag" size={35} />
        <h2>{t("حجزك فاضي", "Your booking is empty")}</h2>
        <button className="primary" onClick={chooseTests}>
          {t("اختار تحاليلك", "Choose tests")}
        </button>
      </div>
    );
  const days = [...new Set(slots?.map((s) => s.visit_date))];
  const current = step;
  const available = (h: number) =>
    slots?.some((s) => s.visit_date === day && s.visit_hour === h) ?? false;
  async function submit() {
    if (sending) return;
    setSending(true);
    setFailure("");
    try {
      requestId.current ||= crypto.randomUUID();
      const res = await fetch("/api/bookings", {
        method: "POST",
        signal: AbortSignal.timeout(20000),
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          requestId: requestId.current,
          items: chosen.map((i) => i.key),
          day,
          hour,
          home,
          name: person.name.trim(),
          phone,
          address: home ? person.address.trim() : null,
          total: Number(total.toFixed(2)),
        }),
      });
      const result = await res.json();
      if (!res.ok || !result.id) {
        if (result.error === "slot") {
          setHour(0);
          go(0);
        }
        setFailure(result.error || "unavailable");
        return;
      }
      setConfirmed(result.status === "confirmed");
      setReference(result.id.slice(0, 8).toUpperCase());
      complete();
      go(3);
    } catch {
      setFailure("unavailable");
    } finally {
      setSending(false);
    }
  }
  const where = home ? t("زيارة منزلية", "Home collection") : t("زيارة المعمل", "Lab visit");
  return (
    <form
      className="booking"
      ref={form}
      aria-busy={sending}
      onSubmit={(e) => {
        e.preventDefault();
        if (current === 0 && !available(hour)) {
          setError(true);
          return;
        }
        if (current === 1 && !(validName && validPhone && validAddress)) {
          setError(true);
          return;
        }
        if (current === 3) {
          close();
          return;
        }
        if (current === 2) {
          void submit();
          return;
        }
        go(current + 1);
      }}
    >
      {current < 3 && (
        <>
          <div className="progress-row">
            {heading.map((label, i) => (
              <i key={label} className={i <= current ? "done" : ""} />
            ))}
          </div>
          <div className="step-head">
            <h2 tabIndex={-1}>{heading[current]}</h2>
            <small dir="ltr">{current + 1} / 3</small>
          </div>
        </>
      )}
      {(current === 0 || current === 2) && (
        <div className="order">
          {chosen.map((item) => (
            <div className="line" key={item.key}>
              <div>
                <strong>{ar ? item.ar : item.en}</strong>
                {item.kind === "package" && <small>{testNames(item, ar)}</small>}
                <small>{preparation(item, t)}</small>
              </div>
              <bdi>{money(item.price, ar)}</bdi>
              {current === 0 && (
                <button
                  type="button"
                  className="icon-button"
                  aria-label={t("إزالة ", "Remove ") + (ar ? item.ar : item.en)}
                  onClick={() => {
                    toggle(item);
                    go(0);
                  }}
                >
                  <Icon name="close" size={18} />
                </button>
              )}
            </div>
          ))}
          {home && (
            <div className="line visit-fee">
              <span>{t("رسوم الزيارة المنزلية", "Home collection fee")}</span>
              <bdi>{money(homeVisitFee, ar)}</bdi>
            </div>
          )}
          <div className="line" aria-live="polite">
            <strong>{t("الإجمالي", "Total")}</strong>
            <strong>{money(total, ar)}</strong>
          </div>
        </div>
      )}
      {current === 0 && (
        <>
          <fieldset>
            <legend>{t("مكان سحب العينة", "Collection method")}</legend>
            <div className="options">
              <button type="button" aria-pressed={!home} onClick={() => setHome(false)}>
                <Icon name="lab" />
                {t("في المعمل", "At the lab")}
              </button>
              <button
                type="button"
                disabled={!allowed}
                aria-pressed={home}
                onClick={() => setHome(true)}
              >
                <Icon name="home" />
                <span>
                  {t("في البيت", "At home")}
                  <small>
                    + <bdi>{money(homeVisitFee, ar)}</bdi>
                  </small>
                </span>
              </button>
            </div>
          </fieldset>
          {!allowed && (
            <small>
              {chosen
                .filter((x) => !x.home)
                .map((x) => (ar ? x.ar : x.en))
                .join("، ")}{" "}
              — {t("متاح في المعمل فقط", "Lab only")}
            </small>
          )}
          <label>
            {t("اليوم", "Day")}
            <select
              disabled={loading || !days.length}
              value={days.includes(day) ? day : ""}
              onChange={(e) => {
                setDay(e.target.value);
                setFailure("");
                setHour(0);
                setError(false);
              }}
            >
              <option value="" disabled>
                {loading ? t("بنحمّل المواعيد…", "Loading times…") : t("اختار يوم", "Choose a day")}
              </option>
              {days.map((d) => (
                <option key={d} value={d}>
                  {date(d)}
                </option>
              ))}
            </select>
          </label>
          <fieldset>
            <legend>{t("الميعاد بتوقيت القاهرة", "Time in Cairo")}</legend>
            <div className="times">
              {[9, 11, 13, 15, 17, 19].map((h) => (
                <button
                  key={h}
                  type="button"
                  aria-pressed={hour === h && available(h)}
                  disabled={!available(h)}
                  onClick={() => {
                    setHour(h);
                    setFailure("");
                    setError(false);
                  }}
                >
                  {time(h)}
                </button>
              ))}
            </div>
          </fieldset>
          {!loading && !days.length && (
            <div role="alert">
              {slots
                ? t("مفيش مواعيد متاحة الأسبوع ده.", "No available times this week.")
                : t("تعذّر تحميل المواعيد.", "Couldn't load appointment times.")}{" "}
              <button type="button" className="link" onClick={() => setRefresh((n) => n + 1)}>
                {t("حاول تاني", "Retry")}
              </button>
            </div>
          )}
          {error && <p role="alert">{t("اختار اليوم والميعاد الأول.", "Choose a day and time.")}</p>}
        </>
      )}
      {current === 1 && (
        <>
          <div className="demo">
            <p>{demo}</p>
            <button
              type="button"
              className="link"
              onClick={() => {
                setError(false);
                setPerson({
                  name: t("نور تجربة", "Nour Demo"),
                  phone: "01XXXXXXXXX",
                  address: t("شارع تجريبي، مدينة نصر", "Demo Street, Nasr City"),
                });
              }}
            >
              {t("املأ بيانات تجريبية", "Fill example details")}
            </button>
          </div>
          <label>
            {t("الاسم", "Name")}
            <input
              autoComplete="off"
              maxLength={60}
              value={person.name}
              onChange={(e) => setPerson({ ...person, name: e.target.value })}
            />
          </label>
          {error && !validName && (
            <p role="alert">{t("اكتب اسم من حرفين على الأقل.", "Enter at least two characters.")}</p>
          )}
          <label>
            {t("رقم الموبايل", "Mobile number")}
            <input
              dir="ltr"
              type="tel"
              autoComplete="off"
              maxLength={11}
              placeholder="01XXXXXXXXX"
              value={person.phone}
              onChange={(e) => setPerson({ ...person, phone: e.target.value })}
            />
          </label>
          {error && !validPhone && (
            <p role="alert">
              {t(
                "استخدم رقم مصري من ١١ رقم أو املأ البيانات التجريبية.",
                "Use an 11-digit Egyptian number or fill the example details.",
              )}
            </p>
          )}
          {home && (
            <label>
              {t("عنوان الزيارة", "Collection address")}
              <input
                autoComplete="off"
                maxLength={140}
                value={person.address}
                onChange={(e) => setPerson({ ...person, address: e.target.value })}
              />
            </label>
          )}
          {error && !validAddress && (
            <p role="alert">{t("كمّل عنوان الزيارة.", "Enter a collection address.")}</p>
          )}
        </>
      )}
      {current === 2 && (
        <>
          <div className="summary">
            <h3>{where}</h3>
            <p>
              {date(day)} · {time(hour)}
            </p>
            <p>
              {person.name} · <bdi>{person.phone}</bdi>
            </p>
            {home && <p>{person.address}</p>}
          </div>
          <p className="demo">
            {t(
              "الطلب هيتحفظ في قاعدة بيانات التطوير. استخدم بيانات وهمية فقط.",
              "This request will be saved in the development database. Use fictional details only.",
            )}
          </p>
        </>
      )}
      {current === 3 && (
        <div className="success">
          <span className="symbol">
            <Icon name="check" size={34} />
          </span>
          <h2 tabIndex={-1}>{t("استلمنا طلبك", "Request received")}</h2>
          <p>
            {confirmed
              ? t("المعمل أكّد الحجز. دي نسخة للتجربة فقط.", "Confirmed by the lab. Development use only.")
              : t(
                  "الطلب في انتظار تأكيد المعمل. دي نسخة للتجربة فقط.",
                  "Waiting for confirmation from the lab. Development use only.",
                )}
          </p>
          <div className="summary">
            <bdi dir="ltr">#{reference}</bdi>
            <h3>{where}</h3>
            <p>
              {date(day)} · {time(hour)}
            </p>
            <strong>
              {t("الإجمالي", "Total")} · <bdi>{money(total, ar)}</bdi>
            </strong>
            {home && (
              <small>
                {t("شامل رسوم الزيارة المنزلية", "Includes home collection fee")} ·{" "}
                <bdi>{money(homeVisitFee, ar)}</bdi>
              </small>
            )}
          </div>
          {chat && (
            <a className="outline" href={chat} target="_blank" rel="noopener noreferrer">
              <Icon name="chat" />
              {t("افتح واتساب", "Open WhatsApp")}
            </a>
          )}
        </div>
      )}
      {failure && (
        <p role="alert">
          {failure === "slot"
            ? t("الميعاد اتحجز. اختار ميعاد تاني.", "That slot was taken. Pick another time.")
            : failure === "limit"
              ? t(
                  "طلبات كتير في وقت قصير. حاول بعد ١٠ دقايق.",
                  "Too many requests. Try again in 10 minutes.",
                )
              : ["items", "price", "changed"].includes(failure)
                ? t(
                    "الطلب أو الأسعار اتغيّرت. حدّث الصفحة وراجع اختياراتك.",
                    "The order or prices changed. Reload and review your selections.",
                  )
                : failure === "invalid"
                  ? t("راجع بيانات الطلب.", "Check the request details.")
                  : t(
                      "تعذّر التحقق من استلام الطلب. جرّب تاني بنفس البيانات.",
                      "We couldn't verify receipt. Retry with the same details.",
                    )}
        </p>
      )}
      <div className="actions">
        {current > 0 && current < 3 && (
          <button type="button" className="outline" disabled={sending} onClick={() => go(current - 1)}>
            {t("رجوع", "Back")}
          </button>
        )}
        <button
          className="primary next"
          disabled={sending || (current === 0 && (loading || !days.length))}
          type="submit"
        >
          {
            [
              t("متابعة", "Continue"),
              t("مراجعة الطلب", "Review request"),
              sending ? t("جاري الإرسال…", "Submitting…") : t("إرسال طلب الحجز", "Submit request"),
              t("إنهاء والعودة للرئيسية", "Finish and return home"),
            ][current]
          }
          {current < 2 && <Icon name="arrow" />}
        </button>
      </div>
    </form>
  );
}
