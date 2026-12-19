"use client";

import Image from "next/image";
import Link from "next/link";
import { usePatient } from "../patient";

export default function About() {
  const { t } = usePatient();
  const team = [
    {
      name: t("د. سلمى فريد", "Dr. Salma Farid"),
      role: t("مديرة المعمل", "Laboratory director"),
      bio: t(
        "عندها ١٢ سنة خبرة في التحاليل الطبية. بتراجع النتائج مع الفريق وبتتابع جودة الشغل في المعمل.",
        "Salma has 12 years of experience in laboratory medicine. She reviews results with the team and oversees quality control.",
      ),
      position: "25%",
    },
    {
      name: t("كريم عادل", "Karim Adel"),
      role: t("مسؤول الزيارات المنزلية", "Home visit coordinator"),
      bio: t(
        "بقاله ٧ سنين بينظّم زيارات سحب العينات. بيتأكد من ميعاد الزيارة معاك وبيوضح لك إزاي تستعد قبلها.",
        "Karim has coordinated home collections for seven years. He confirms your appointment and walks you through how to prepare.",
      ),
      position: "75%",
    },
  ];
  return (
    <section className="details-page">
      <title>{t("من نحن", "About us") + " | [Lab Name]"}</title>
      <div className="page-intro">
        <h1>{t("من نحن", "About us")}</h1>
        <p>
          {t(
            "إحنا معمل تحاليل طبية في مدينة نصر. تقدر تعرف الأسعار وتعليمات التحضير قبل ما تحجز، وتختار بين زيارة المعمل وسحب العينة في البيت.",
            "We’re a medical laboratory in Nasr City. Check prices and preparation instructions before you book, then choose a lab visit or home collection.",
          )}
        </p>
      </div>
      <h2>{t("فريق المعمل", "Meet the team")}</h2>
      <div className="team">
        {team.map((person) => (
          <article className="profile" key={person.position}>
            <div className="portrait" dir="ltr">
              <div
                className="portrait-strip"
                style={{ insetInlineStart: person.position === "25%" ? "0" : "-100%" }}
              >
                <Image
                  src="/team.png"
                  alt={person.name}
                  fill
                  sizes="(max-width: 700px) 190vw, (max-width: 1100px) 94vw, 520px"
                  style={{ objectFit: "cover", objectPosition: person.position }}
                />
              </div>
            </div>
            <div>
              <h3>{person.name}</h3>
              <strong>{person.role}</strong>
              <p>{person.bio}</p>
            </div>
          </article>
        ))}
      </div>
      <div className="team-note">
        <small>
          {t(
            "الأسماء والصور والسير الذاتية لشخصيات خيالية لأغراض العرض.",
            "These names, portraits and profiles are fictional and for demonstration only.",
          )}
        </small>
        <Link className="outline" href="/contact">
          {t("اتصل بنا", "Contact us")}
        </Link>
      </div>
    </section>
  );
}
