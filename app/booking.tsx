import { useRef, useState } from "react";
import { homeVisitFee, money, preparation, testNames, type Item, type Translate } from "./catalog";
import { Icon } from "./icons";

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
};

function nextDays() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Cairo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const datePart = (key: string) => Number(parts.find((p) => p.type === key)?.value);
  return Array.from({ length: 7 }, (_, i) =>
    Date.UTC(datePart("year"), datePart("month") - 1, datePart("day") + i + 1),
  );
}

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
}: Props) {
  const [step, setStep] = useState(0);
  const [day, setDay] = useState(0);
  const [hour, setHour] = useState(0);
  const [person, setPerson] = useState({ name: "", phone: "", address: "" });
  const [error, setError] = useState(false);
  const [preview, setPreview] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const locale = ar ? "ar-EG" : "en-EG";
  const date = (d: number) =>
    new Intl.DateTimeFormat(locale, {
      weekday: "long",
      month: "short",
      day: "numeric",
      timeZone: "Africa/Cairo",
    }).format(d);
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
  const days = nextDays();
  const current = !day || days.includes(day) ? step : 0;
  const where = home ? t("زيارة منزلية", "Home collection") : t("زيارة المعمل", "Lab visit");
  return (
    <form
      className="booking"
      ref={form}
      onSubmit={(e) => {
        e.preventDefault();
        if (current === 0 && (!day || !hour || !days.includes(day))) {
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
        if (current === 2) complete();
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
            <div className="line" key={item.code}>
              <div>
                <strong>{ar ? item.ar : item.en}</strong>
                {"items" in item && <small>{testNames(item, ar)}</small>}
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
              value={days.includes(day) ? day : 0}
              onChange={(e) => {
                setDay(Number(e.target.value));
                setHour(0);
                setError(false);
              }}
            >
              <option value="0" disabled>
                {t("اختار يوم", "Choose a day")}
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
                  aria-pressed={hour === h}
                  disabled={!day}
                  onClick={() => {
                    setHour(h);
                    setError(false);
                  }}
                >
                  {time(h)}
                </button>
              ))}
            </div>
          </fieldset>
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
              "راجع تعليمات التحضير مع المعمل. الطلب تجريبي ومش هيتبعت لأي جهة.",
              "Verify preparation with the lab. This demo request won’t be sent.",
            )}
          </p>
        </>
      )}
      {current === 3 && (
        <div className="success">
          <span className="symbol">
            <Icon name="check" size={34} />
          </span>
          <h2 tabIndex={-1}>{t("تم تسجيل طلبك التجريبي", "Demo request complete")}</h2>
          <p>
            {t(
              "مفيش ميعاد حقيقي اتحجز أو بيانات اتبعتت.",
              "No real appointment was booked or data sent.",
            )}
          </p>
          <div className="summary">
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
          <button
            className="outline"
            type="button"
            aria-expanded={preview}
            onClick={() => setPreview(!preview)}
          >
            <Icon name="chat" />
            {t("معاينة رسالة واتساب", "Preview WhatsApp message")}
          </button>
          {preview && (
            <p className="demo">
              {t(
                "أهلًا، حابب أتأكد من ميعاد الحجز. ممكن تساعدوني؟",
                "Hi, could you help me confirm my appointment?",
              )}
            </p>
          )}
        </div>
      )}
      <div className="actions">
        {current > 0 && current < 3 && (
          <button type="button" className="outline" onClick={() => go(current - 1)}>
            {t("رجوع", "Back")}
          </button>
        )}
        <button className="primary next" type="submit">
          {
            [
              t("متابعة", "Continue"),
              t("مراجعة الطلب", "Review request"),
              t("تأكيد الطلب التجريبي", "Confirm demo request"),
              t("إنهاء والعودة للرئيسية", "Finish and return home"),
            ][current]
          }
          {current < 2 && <Icon name="arrow" />}
        </button>
      </div>
    </form>
  );
}
