"use client";

import { useEffect, useState } from "react";
import { createClient } from "../../../lib/supabase/client";
import { staffAccess, type StaffAccess } from "../../../lib/supabase/staff-access";
import { usePatient } from "../../patient";
import { Icon } from "../../icons";

const factorName = "[Lab Name] Staff";

export default function Verify() {
  const { ar, t } = usePatient();
  const [access, setAccess] = useState<StaffAccess | null>(null);
  const [qr, setQr] = useState<{ id: string; src: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const [revision, setRevision] = useState(0);
  const state = access?.state;
  const until = access && "until" in access ? access.until : null;
  const refresh = () => setRevision((n) => n + 1);

  useEffect(() => {
    const db = createClient();
    let current = true;
    let timer: number | undefined;
    async function check() {
      try {
        let next = await staffAccess(db);
        if (!current) return;
        if (next?.state === "submit") {
          const { error } = await db.rpc("pair_staff", { p_action: "submit" });
          next = await staffAccess(db);
          if (error && next?.state === "submit") throw error;
        }
        if (!current) return;
        if (!next) return window.location.replace("/staff/login");
        if (next.state === "ready") return window.location.replace("/staff");
        if (next.state !== "setup") setQr(null);
        setAccess(next);
        setFailed(false);
        if (next.state === "pending" || next.state === "expired") {
          timer = window.setTimeout(check, 4000);
        } else if ("until" in next && next.until) {
          timer = window.setTimeout(
            check,
            Math.max(1000, Date.parse(next.until) - Date.now() + 500),
          );
        }
      } catch {
        if (current) {
          setQr(null);
          setFailed(true);
        }
      }
    }
    void check();
    const {
      data: { subscription },
    } = db.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") window.location.replace("/staff/login");
    });
    return () => {
      current = false;
      window.clearTimeout(timer);
      subscription.unsubscribe();
    };
  }, [revision]);

  async function run(task: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setInvalid(false);
    try {
      await task();
    } catch {
      setQr(null);
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  async function enroll() {
    const db = createClient();
    if ((await staffAccess(db))?.state !== "setup") return refresh();
    const mfa = db.auth.mfa;
    const list = await mfa.listFactors();
    if (list.error) throw list.error;
    // Reloading the page discards the QR. Only clear our own unfinished attempt.
    for (const f of list.data.all) {
      if (f.factor_type === "totp" && f.status === "unverified" && f.friendly_name === factorName) {
        const { error } = await mfa.unenroll({ factorId: f.id });
        if (error) throw error;
      }
    }
    const { data, error } = await mfa.enroll({
      factorType: "totp",
      friendlyName: factorName,
      issuer: "[Lab Name]",
    });
    if (error) throw error;
    setQr({ id: data.id, src: data.totp.qr_code });
  }

  async function verify(code: string) {
    const factorId = access?.state === "challenge" ? access.factor : qr?.id;
    if (!factorId) return refresh();
    const { error } = await createClient().auth.mfa.challengeAndVerify({ factorId, code });
    if (error) {
      setInvalid(true);
      return;
    }
    setQr(null);
    setAccess(null);
    refresh();
  }

  const title =
    state === "setup"
      ? t("ربط Google Authenticator", "Set up Google Authenticator")
      : state === "pending"
        ? t("بانتظار اعتماد المدير", "Waiting for manager approval")
        : t("التحقق بخطوتين", "Two-step verification");
  return (
    <div className="sign-in">
      <title>{title}</title>
      <form
        className="booking verification"
        onSubmit={(e) => {
          e.preventDefault();
          if (busy || failed) return;
          const input = e.currentTarget.elements.namedItem("code");
          if (!(input instanceof HTMLInputElement)) return;
          const code = input.value.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632));
          input.value = "";
          input.focus();
          void run(() => verify(code));
        }}
      >
        <div className="staff-caption">
          <Icon name="lab" />
          {t("دخول الموظفين", "Staff sign in")}
        </div>
        <h1>{title}</h1>
        {failed ? (
          <>
            <p role="alert">
              {t(
                "تعذّر إكمال التحقق. جرّب تاني أو راجع المدير.",
                "Verification unavailable. Try again or contact your manager.",
              )}
            </p>
            <button className="outline" type="button" onClick={refresh}>
              {t("حاول تاني", "Try again")}
            </button>
          </>
        ) : (
          <>
            {!access && <p role="status">{t("جاري التحقق…", "Checking…")}</p>}
            {state === "setup" && (
              <>
                <p>
                  {t(
                    "افتح Google Authenticator على موبايلك، اضغط + واختار مسح رمز QR. ما تشاركش صورة الرمز مع حد.",
                    "In Google Authenticator, tap + and scan the QR code. Keep the QR code private.",
                  )}
                </p>
                {qr ? (
                  <img
                    className="totp-qr"
                    src={qr.src}
                    width="224"
                    height="224"
                    alt={t("رمز ربط الحساب", "Account setup QR code")}
                  />
                ) : (
                  <button
                    type="button"
                    className="primary"
                    disabled={busy}
                    onClick={() => run(enroll)}
                  >
                    {t("عرض رمز QR", "Show QR code")}
                  </button>
                )}
              </>
            )}
            {state === "challenge" && (
              <p>
                {t(
                  "افتح Google Authenticator واكتب الكود الحالي لحساب المعمل.",
                  "Enter the current code for your lab account from Google Authenticator.",
                )}
              </p>
            )}
            {(state === "challenge" || qr) && (
              <>
                <label>
                  {t("كود التحقق المكوّن من ٦ أرقام", "6-digit verification code")}
                  <input
                    name="code"
                    autoComplete="one-time-code"
                    dir="ltr"
                    inputMode="numeric"
                    maxLength={6}
                    pattern="[0-9٠-٩]{6}"
                    required
                    aria-invalid={invalid}
                    onChange={() => setInvalid(false)}
                  />
                </label>
                {invalid && (
                  <p role="alert">
                    {t(
                      "تعذّر التحقق. اتأكد من الكود أو استنى الكود الجديد.",
                      "Could not verify. Check the code or wait for a new one.",
                    )}
                  </p>
                )}
                <button className="primary" disabled={busy}>
                  {busy ? t("جاري التحقق…", "Verifying…") : t("تحقق", "Verify")}
                </button>
              </>
            )}
            {access?.state === "pending" && (
              <>
                <p>
                  {t(
                    "ورّي المدير رقم الطلب ده على شاشتك عشان يعتمده. الصفحة هتفتح تلقائيًا بعد الموافقة.",
                    "Show this request reference to your manager. This page will continue automatically after approval.",
                  )}
                </p>
                <strong className="pair-reference" dir="ltr">
                  {access.match}
                </strong>
              </>
            )}
            {until && (
              <small>
                {t("مهلة الربط لحد ", "Pairing closes at ")}
                {new Date(until).toLocaleTimeString(ar ? "ar-EG" : "en-EG", {
                  hour: "numeric",
                  minute: "2-digit",
                })}
              </small>
            )}
            {state === "expired" && (
              <p role="status">
                {t(
                  "مهلة الربط خلصت. اطلب من المدير يبدأ مهلة جديدة.",
                  "The pairing window expired. Ask your manager to reopen it.",
                )}
              </p>
            )}
            {state === "renew" && (
              <button
                className="primary"
                type="button"
                disabled={busy}
                onClick={() =>
                  run(async () => {
                    const { error } = await createClient().rpc("pair_staff", { p_action: "open" });
                    if (error) throw error;
                    refresh();
                  })
                }
              >
                {t("ابدأ مهلة ربط جديدة", "Restart pairing")}
              </button>
            )}
            {(state === "recovery" || state === "challenge") && (
              <small>
                {t(
                  "لو فقدت الموبايل أو حذفت الحساب من التطبيق، تواصل مع إدارة المعمل لاستعادة الدخول.",
                  "Lost your phone or deleted the entry? Contact lab administration for recovery.",
                )}
              </small>
            )}
          </>
        )}
        <button
          className="link"
          type="button"
          disabled={busy}
          onClick={() =>
            run(async () => {
              const { error } = await createClient().auth.signOut({ scope: "local" });
              if (error) throw error;
              window.location.replace("/staff/login");
            })
          }
        >
          {t("تسجيل الخروج", "Sign out")}
        </button>
      </form>
    </div>
  );
}
