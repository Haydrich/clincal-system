import { useRef, useState } from "react";
import { createClient } from "../../../lib/supabase/client";
import { usePatient } from "../../patient";

type Props = {
  employee: string;
  name: string;
  managerFactor: string;
  suspended: boolean;
  retry: boolean;
  onComplete: () => void;
};

export function Recovery({ employee, name, managerFactor, suspended, retry, onComplete }: Props) {
  const { t } = usePatient();
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<"code" | "request" | null>(null);
  const label = retry
    ? t("استكمال الاستعادة", "Resume recovery")
    : t("فقدان الموبايل", "Lost phone");

  async function recover(form: HTMLFormElement) {
    if (busy) return;
    setBusy(true);
    setFailure(null);
    const input = form.elements.namedItem("code") as HTMLInputElement;
    const code = input.value.replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 1632));
    input.value = "";
    try {
      const db = createClient();
      const { data, error } = await db.auth.mfa.challenge({ factorId: managerFactor });
      if (error) throw error;
      const challenge = data.id;
      const intent = await db.rpc("recover_reception", {
        p_step: "prepare",
        p_employee: employee,
        p_challenge: challenge,
      });
      if (intent.error) throw intent.error;
      const verification = await db.auth.mfa.verify({
        factorId: managerFactor,
        challengeId: challenge,
        code,
      });
      if (verification.error) {
        setFailure("code");
        return;
      }
      const result = await db.functions.invoke("recover-reception", {
        body: { employee, challenge },
      });
      if (result.error || result.data?.ok !== true) throw Error();
      dialog.current?.close();
      onComplete();
    } catch {
      setFailure("request");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        className="link recover-button"
        aria-label={label + " " + name}
        onClick={() => {
          setFailure(null);
          dialog.current?.showModal();
        }}
      >
        {label}
      </button>
      <dialog
        ref={dialog}
        aria-label={label + " " + name}
        onCancel={(event) => {
          if (busy) event.preventDefault();
        }}
        onClose={() => dialog.current?.querySelector("form")?.reset()}
      >
        <form
          className="booking team-confirm dialog-inner"
          onSubmit={(e) => {
            e.preventDefault();
            void recover(e.currentTarget);
          }}
        >
          <h2>
            {t("استعادة دخول", "Recover access for")} <bdi>{name}</bdi>
          </h2>
          <p>
            {t(
              "اتأكد من هوية الموظف قدامك. الخطوة دي هتلغي ربط الموبايل القديم وتمنع الجلسات السابقة من الوصول للحجوزات.",
              "Verify the employee’s identity in person. This removes the old pairing and blocks previous sessions from bookings.",
            )}
          </p>
          <p>
            {suspended
              ? t(
                  "الدخول هيفضل معطّل لحد ما تعيد تفعيله وتجدّد مهلة الربط.",
                  "Access stays disabled until you reactivate the account and reopen pairing.",
                )
              : t(
                  "بعد التأكيد، الموظف عنده ١٠ دقايق يسجّل الدخول ويربط موبايله الجديد وتوافق على طلبه.",
                  "After confirmation you have 10 minutes for the employee to sign in, pair a new phone and get your approval.",
                )}
          </p>
          <label>
            {t(
              "كود جديد من تطبيق المدير",
              "New code from your manager account in Google Authenticator",
            )}
            <input
              name="code"
              required
              pattern="[0-9٠-٩]{6}"
              inputMode="numeric"
              dir="ltr"
              maxLength={6}
              autoComplete="one-time-code"
              disabled={busy}
              aria-invalid={failure === "code"}
              onChange={() => setFailure(null)}
            />
          </label>
          {failure && (
            <p role="alert">
              {failure === "code"
                ? t(
                    "تعذّر التحقق. استنى كود جديد من حساب المدير وحاول تاني.",
                    "Verification failed. Wait for a new manager code and retry.",
                  )
                : t(
                    "تعذّر تأكيد الاستعادة. حدّث القائمة وراجع حالة الدخول قبل إعادة المحاولة.",
                    "Recovery not confirmed. Refresh the team list and check access before retrying.",
                  )}
            </p>
          )}
          <div className="staff-actions">
            <button
              className="outline"
              type="button"
              disabled={busy}
              onClick={() => dialog.current?.close()}
            >
              {t("رجوع", "Back")}
            </button>
            <button className="primary" disabled={busy}>
              {busy
                ? t("جاري الاستعادة…", "Recovering…")
                : t("تأكيد الاستعادة", "Confirm recovery")}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
