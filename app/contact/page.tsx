"use client";

import Link from "next/link";
import { Icon } from "../icons";
import { whatsappHref } from "../whatsapp";
import { labPhone, phoneHref, usePatient } from "../patient";

export default function Contact() {
  const { t, openFacebook } = usePatient();
  const chat = whatsappHref(t);
  return (
    <section className="details-page">
      <title>{t("اتصل بنا", "Contact us") + " | [Lab Name]"}</title>
      <div className="page-intro">
        <h1>{t("اتصل بنا", "Contact us")}</h1>
        <p>
          {t(
            "عندك سؤال عن تحليل أو محتاج ترتّب زيارة منزلية؟ اختار طريقة التواصل اللي تناسبك.",
            "Have a question about a test or a home visit? Choose how you’d like to reach us.",
          )}
        </p>
      </div>
      <div className="contact-layout">
        <div>
          <h2>{t("طرق التواصل", "Get in touch")}</h2>
          <a
            className="channel"
            href={chat}
            target="_blank"
            rel="noopener noreferrer"
            aria-disabled={!chat}
          >
            <span className="network whatsapp">
              <Icon name="chat" size={26} />
            </span>
            <span>
              {t("واتساب", "WhatsApp")}
              <small>
                {chat
                  ? t("للاستفسار عن التحاليل والحجز", "Questions about tests and bookings")
                  : t("غير متاح حاليًا", "Currently unavailable")}
              </small>
            </span>
            <Icon name="arrow" />
          </a>
          <button className="channel" onClick={openFacebook}>
            <span className="network facebook">
              <Icon name="facebook" size={26} />
            </span>
            <span>
              {t("فيسبوك", "Facebook")}
              <small>{t("تابع أخبار المعمل والباقات الجديدة", "Lab updates and new packages")}</small>
            </span>
            <Icon name="arrow" />
          </button>
          <small>
            {t(
              "صفحة فيسبوك تجريبية. واتساب بيفتح رسالة تقدر تعدّلها قبل ما تبعتها.",
              "Facebook is a preview. You can edit the WhatsApp message before sending.",
            )}
          </small>
        </div>
        <div className="branch">
          <h2>{t("بيانات الفرع", "Branch information")}</h2>
          <dl>
            <dt>
              <Icon name="pin" />
              {t("العنوان", "Location")}
            </dt>
            <dd>{t("مدينة نصر، القاهرة", "Nasr City, Cairo")}</dd>
            <dt>
              <Icon name="clock" />
              {t("مواعيد العمل", "Opening hours")}
            </dt>
            <dd>
              {t(
                "يوميًا من ٨ الصبح لحد ١٠ بالليل بتوقيت القاهرة",
                "Daily from 8 am to 10 pm, Cairo time",
              )}
            </dd>
            <dt>
              <Icon name="phone" />
              {t("تليفون المعمل", "Lab phone")}
            </dt>
            <dd>
              <a className="link" href={phoneHref}>
                <bdi dir="ltr">{labPhone}</bdi>
              </a>
            </dd>
          </dl>
          <Link className="link" href="/#faq">
            {t("شوف الأسئلة الشائعة", "Read frequently asked questions")}
          </Link>
        </div>
      </div>
    </section>
  );
}
