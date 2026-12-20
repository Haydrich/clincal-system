"use client";
import { useState } from "react";
import { usePatient } from "../../patient";
import { Icon } from "../../icons";
import { createClient } from "../../../lib/supabase/client";

export default function Login() {
  const { t } = usePatient();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const title = t("تسجيل دخول الموظفين", "Staff sign in");
  return (
    <div className="sign-in">
      <title>{title}</title>
      <form
        className="booking"
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy) return;
          const values = new FormData(e.currentTarget);
          setError(false);
          setBusy(true);
          try {
            const db = createClient();
            const { data, error } = await db.auth.signInWithPassword({
              email: String(values.get("email")).trim(),
              password: String(values.get("password")),
            });
            if (error || !data.user) throw Error();
            const { data: member } = await db
              .from("staff")
              .select("role")
              .eq("user_id", data.user.id)
              .eq("active", true)
              .maybeSingle();
            if (!member) {
              await db.auth.signOut({ scope: "local" });
              throw Error();
            }
            window.location.replace("/staff");
          } catch {
            setBusy(false);
            setError(true);
          }
        }}
      >
        <div className="staff-caption">
          <Icon name="lab" />
          {t("استقبال المعمل", "Lab reception")}
        </div>
        <h1>{title}</h1>
        <label>
          {t("البريد الإلكتروني", "Email")}
          <input name="email" type="email" dir="ltr" required autoComplete="username" />
        </label>
        <label>
          {t("كلمة السر", "Password")}
          <input name="password" type="password" dir="ltr" required autoComplete="current-password" />
        </label>
        {error && (
          <p role="alert">
            {t(
              "تعذّر الدخول. راجع البيانات وصلاحية حساب الموظف.",
              "Sign-in failed. Check your details and staff access.",
            )}
          </p>
        )}
        <button className="primary next" disabled={busy}>
          {busy ? t("جاري التحقق…", "Signing in…") : t("دخول", "Sign in")}
          <Icon name="arrow" />
        </button>
        <small>{t("الدخول للموظفين المصرّح لهم فقط.", "Access is limited to authorized staff.")}</small>
      </form>
    </div>
  );
}
