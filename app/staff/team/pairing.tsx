import { useEffect, useRef, useState } from "react";
import { createClient } from "../../../lib/supabase/client";
import { usePatient } from "../../patient";
import { Icon } from "../../icons";

export type PairingMember = {
  user_id: string;
  display_name: string | null;
  mfa_approved: boolean;
  mfa_until: string | null;
};

export function Pairing({
  member,
  self = false,
  reload,
}: {
  member: PairingMember;
  self?: boolean;
  reload: () => void;
}) {
  const { t } = usePatient();
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [open, setOpen] = useState(false);
  const deadline = member.mfa_until ? Date.parse(member.mfa_until) : 0;
  useEffect(() => {
    const remaining = deadline - Date.now();
    setOpen(remaining > 0);
    if (remaining <= 0) return;
    const timer = window.setTimeout(() => {
      dialog.current?.close();
      setOpen(false);
    }, remaining);
    return () => window.clearTimeout(timer);
  }, [deadline]);

  if (member.mfa_approved)
    return (
      <span className="paired">
        <Icon name="check" size={18} />
        {t("التحقق بخطوتين مفعّل", "Two-step verification on")}
      </span>
    );

  const label = open
    ? t("اعتماد الربط", "Approve pairing")
    : deadline
      ? t("تجديد مهلة الربط", "Restart pairing")
      : self
        ? t("ربط Google Authenticator", "Set up Google Authenticator")
        : t("بدء الربط", "Start pairing");
  async function submit(form: HTMLFormElement) {
    if (busy) return;
    setBusy(true);
    setError(false);
    try {
      const { error } = await createClient().rpc("pair_staff", {
        p_action: open ? "approve" : "open",
        p_user: member.user_id,
        p_match: open ? String(new FormData(form).get("match")).trim().toUpperCase() : null,
      });
      if (error) throw error;
      dialog.current?.close();
      if (self) window.location.replace("/staff/verify");
      else reload();
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        className="outline pair-button"
        aria-label={self ? label : label + " " + member.display_name}
        onClick={() => {
          setError(false);
          dialog.current?.showModal();
        }}
      >
        {label}
      </button>
      <dialog
        ref={dialog}
        aria-label={label}
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
        onClose={() => dialog.current?.querySelector("form")?.reset()}
      >
        <form
          className="dialog-inner booking team-confirm"
          onSubmit={(e) => {
            e.preventDefault();
            void submit(e.currentTarget);
          }}
        >
          <h2>
            {label} {!self && <bdi>{member.display_name}</bdi>}
          </h2>
          {open ? (
            <>
              <p>
                {t(
                  "اتأكد من هوية الموظف، وخد رقم الطلب من شاشة الربط قدامك بعد ما يمسح رمز QR ويأكد الكود بنفسه.",
                  "Check the employee’s identity. Read the request reference from their screen after they scan the QR and verify their code.",
                )}
              </p>
              <label>
                {t("رقم الطلب من ٨ خانات", "8-character request reference")}
                <input
                  name="match"
                  required
                  pattern="[a-fA-F0-9]{8}"
                  maxLength={8}
                  autoComplete="off"
                  dir="ltr"
                />
              </label>
            </>
          ) : (
            <p>
              {self
                ? t(
                    "جهّز موبايلك وGoogle Authenticator. عندك ١٠ دقايق للربط. هتحتاج كود من التطبيق لكل دخول بعد كده، ولو فقدت الموبايل هتحتاج مساعدة مسؤول Supabase.",
                    "Have Google Authenticator ready. You have 10 minutes to pair it. Each future sign-in needs a code. Losing your phone requires help from the Supabase administrator.",
                  )
                : t(
                    "ابدأ والموظف قدامك. هيتوقف وصوله للحجوزات لحد ما تعتمد الربط. عندكم ١٠ دقايق لتسجيل دخوله ومسح الرمز وتأكيد الطلب. لو الوقت خلص، جدّد المهلة.",
                    "Start with the employee present. Booking access will pause until approval. You have 10 minutes to sign in, scan and approve the request. You can reopen an expired window.",
                  )}
            </p>
          )}
          {error && (
            <p role="alert">
              {open
                ? t(
                    "تعذّر الاعتماد. راجع رقم الطلب والمهلة.",
                    "Approval failed. Check the reference and deadline.",
                  )
                : t("تعذّر بدء الربط. حدّث القائمة.", "Could not start pairing. Refresh the list.")}
            </p>
          )}
          <div className="staff-actions">
            <button
              type="button"
              className="outline"
              disabled={busy}
              onClick={() => dialog.current?.close()}
            >
              {t("رجوع", "Back")}
            </button>
            <button className="primary" disabled={busy}>
              {busy
                ? t("جاري الحفظ…", "Saving…")
                : open
                  ? t("اعتماد", "Approve")
                  : t("ابدأ الآن", "Start now")}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
