"use client";
import Image from "next/image";
import Link from "next/link";
import { type Item, homeVisitFee, included, money, preparation, savings, testNames } from "./catalog";
import { Icon } from "./icons";
import { usePatient } from "./patient";

const clean = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u064B-\u065F\s-]/g, "")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي");

export default function CatalogView({ items }: { items: Item[] | null }) {
  const catalog = items ?? [];
  const { ar, t, chosen, toggle, query, search, homeOnly, setHomeOnly, filter, switchTab, browse } =
    usePatient();
  const terms = clean(query);
  const results = catalog.filter(
    (item) =>
      (filter === "all" || (filter === "packages") === (item.kind === "package")) &&
      (!homeOnly || item.home) &&
      (clean([item.code, item.ar, item.en, ...included(item)].join(" ")).includes(terms) ||
        (item.kind === "package" &&
          clean(testNames(item, true) + testNames(item, false)).includes(terms))),
  );
  const filters = [
    ["all", t("الكل", "All")],
    ["tests", t("التحاليل", "Tests")],
    ["packages", t("الباقات", "Packages")],
  ] as const;

  const faq = t("الأسئلة الشائعة", "FAQs");
  const fee = money(homeVisitFee, ar);
  const questions = [
    [
      t("المعمل فاتح من الساعة كام؟", "What are your opening hours?"),
      t("كل يوم من ٨ الصبح لحد ١٠ بالليل، بتوقيت القاهرة.", "Every day from 8 am to 10 pm, Cairo time."),
    ],
    [
      t("فين مكان المعمل؟", "Where is the lab?"),
      t(
        "مدينة نصر، القاهرة. ده موقع تجريبي لحد ما نضيف عنوان الفرع بالتفصيل.",
        "Nasr City, Cairo. This is a placeholder until the full address is available.",
      ),
    ],
    [
      t("الزيارة المنزلية بكام؟", "How much does home collection cost?"),
      t(
        `رسوم سحب العينة في البيت ${fee} للزيارة كلها، حتى لو حجزت أكتر من تحليل. لو هتيجي المعمل، مفيش رسوم زيارة.`,
        `Home collection costs ${fee} per visit, even for multiple tests. There’s no visit fee at the lab.`,
      ),
    ],
    [
      t("هل كل التحاليل متاحة في البيت؟", "Can all samples be collected at home?"),
      t(
        "اضغط على «زيارة منزلية» عشان تشوف التحاليل والباقات المتاحة في البيت. لو اخترت تحليل متاح في المعمل بس، هتحتاج تحجز في المعمل.",
        "Select “Home visit” to see eligible tests and packages. If any selected test is lab-only, you’ll need to visit the lab.",
      ),
    ],
    [
      t("إزاي أعرف لو محتاج أصوم؟", "How do I know if I need to fast?"),
      t(
        "هتلاقي تعليمات التحضير تحت اسم كل تحليل وفي مراجعة الحجز. اتأكد من المعمل من مدة الصيام المطلوبة قبل التحليل.",
        "Check the preparation notes on each test and in your booking review. Confirm any fasting duration with the lab.",
      ),
    ],
  ];

  return (
    <>
      <title>{t("حجز التحاليل", "Lab booking") + " | [Lab Name]"}</title>
      <section className="hero">
        <div className="photo">
          <Image src="/lab.png" sizes="(max-width: 700px) 100vw, 700px" alt="" fill preload />
        </div>
        <div className="hero-copy">
          <h1>
            {t("احجز تحاليلك ", "Book lab tests ")}
            <span>{t("بسهولة", "with ease")}</span>
          </h1>
          <p>
            {t(
              "اختار تحاليلك واحجز ميعادك في المعمل أو من البيت.",
              "Choose your tests and book a lab visit or home collection.",
            )}
          </p>
          <form
            className="search"
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              document.getElementById("catalog")?.scrollIntoView();
            }}
          >
            <Icon name="search" size={23} />
            <input
              type="search"
              aria-label={t("البحث عن تحليل", "Search tests")}
              placeholder={t("ابحث عن تحليل أو باقة…", "Search tests or packages…")}
              value={query}
              onChange={(e) => search(e.target.value)}
            />
            <button className="primary">{t("بحث", "Search")}</button>
          </form>
        </div>
      </section>
      <section id="catalog" className="catalog" aria-labelledby="catalog-title">
        <div className="section-heading">
          <h2 id="catalog-title">
            {terms ? t("نتائج البحث", "Search results") : t("التحاليل والباقات", "Tests & packages")}
          </h2>
          <div className="filters">
            <div className="tabs">
              {filters.map(([key, label]) => (
                <button key={key} aria-pressed={filter === key} onClick={() => switchTab(key)}>
                  {label}
                </button>
              ))}
            </div>
            <button
              className="home-filter"
              aria-pressed={homeOnly}
              onClick={() => setHomeOnly(!homeOnly)}
            >
              <Icon name={homeOnly ? "check" : "home"} size={17} />
              {t("زيارة منزلية", "Home visit")}
            </button>
          </div>
        </div>
        <span aria-live="polite" className="sr-only">
          {results.length} {t("نتيجة", "results")}
        </span>
        <div id="catalog-results" className="catalog-results">
          {!items ? (
            <div className="empty" role="alert">
              <h3>{t("تعذّر تحميل التحاليل", "Couldn’t load tests")}</h3>
              <button className="outline" onClick={() => window.location.reload()}>
                {t("حاول تاني", "Retry")}
              </button>
            </div>
          ) : (
            !results.length && (
              <div className="empty">
                <h3>{t("مفيش نتائج مطابقة", "No matches found")}</h3>
                <button className="outline" onClick={() => browse()}>
                  {t("عرض الكل", "Show all")}
                </button>
              </div>
            )
          )}
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-6">
            {results.map((item) => (
              <article
                key={item.key}
                className={item.kind === "package" ? "lg:col-span-3" : "lg:col-span-2"}
              >
                <div className="test-title">
                  <div className={"symbol " + item.icon}>
                    <Icon name={item.icon} size={27} />
                  </div>
                  <div>
                    <h3>{ar ? item.ar : item.en}</h3>
                    {ar && (
                      <div className="sub" lang="en" dir="ltr">
                        {item.en}
                      </div>
                    )}
                  </div>
                </div>
                {item.kind === "package" && <p className="includes">{testNames(item, ar)}</p>}
                <div className="facts">
                  <span>
                    <Icon name="cup" size={17} />
                    {preparation(item, t)}
                  </span>
                  <span className={item.home ? "available" : ""}>
                    <Icon name={item.home ? "home" : "lab"} size={17} />
                    {item.home
                      ? t("متاح زيارة منزلية", "Home visit available")
                      : t("في المعمل فقط", "Lab only")}
                  </span>
                </div>
                <div className="buy">
                  <div>
                    <strong>{money(item.price, ar)}</strong>
                    {item.kind === "package" && savings(item) > 0 && (
                      <small className="saving">
                        {t("بتوفّر ", "Save ")}
                        <bdi>{money(savings(item), ar)}</bdi>
                      </small>
                    )}
                  </div>
                  <button
                    className="outline"
                    aria-pressed={chosen.some((selected) => selected.key === item.key)}
                    onClick={() => toggle(item)}
                  >
                    <Icon
                      name={chosen.some((selected) => selected.key === item.key) ? "check" : "plus"}
                      size={18}
                    />
                    {chosen.some((selected) => selected.key === item.key)
                      ? t("تمت الإضافة", "Added")
                      : t("إضافة", "Add")}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section id="faq" aria-labelledby="faq-title">
        <div>
          <h2 id="faq-title">{ar ? faq : "Frequently asked questions"}</h2>
          <Link className="link" href="/contact">
            {t("عندك سؤال تاني؟ اتصل بنا", "Another question? Contact us")}
          </Link>
        </div>
        <div className="questions">
          {questions.map(([question, answer], index) => (
            <details key={index}>
              <summary>
                {question}
                <Icon name="plus" size={20} />
              </summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
