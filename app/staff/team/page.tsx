"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "../../../lib/supabase/client";
import { Icon } from "../../icons";
import { usePatient } from "../../patient";
import { StaffActions } from "../staff-actions";
import { Pairing, type PairingMember } from "./pairing";
import { Recovery } from "./recovery";

type Member = PairingMember & {
  active: boolean;
  mfa_factor: string | null;
  recovery_was_active: boolean | null;
};
const fields =
  "user_id,display_name,active,role,mfa_until,mfa_approved,mfa_factor,recovery_was_active";

export default function Team() {
  const { t } = usePatient();
  const [members, setMembers] = useState<Member[] | null>(null);
  const [owner, setOwner] = useState<Member | null>(null);
  const [revision, setRevision] = useState(0);
  const [failed, setFailed] = useState(false);
  const [selected, select] = useState<Member | null>(null);
  const [saving, setSaving] = useState(false);
  const [changed, setChanged] = useState<Member | null>(null);
  const [recovered, setRecovered] = useState<Member | null>(null);
  const [conflict, setConflict] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const title = t("إدارة الموظفين", "Manage staff");
  const name = (member: Member) => member.display_name ?? t("موظف بدون اسم", "Unnamed employee");
  const action = (active: boolean) =>
    active ? t("تعطيل الدخول", "Disable access") : t("إعادة التفعيل", "Restore access");

  useEffect(() => {
    let current = true;
    async function load() {
      try {
        const { data, error } = await createClient()
          .from("staff")
          .select(fields)
          .order("display_name")
          .order("user_id");
        if (!current) return;
        if (error) throw error;
        const manager = data.find((m) => m.role === "owner" && m.active);
        if (!manager) {
          window.location.replace("/staff");
          return;
        }
        setOwner(manager);
        setMembers(data.filter((m) => m.role === "receptionist"));
      } catch {
        if (current) setFailed(true);
      }
    }
    void load();
    return () => {
      current = false;
    };
  }, [revision]);

  function reload(recovery: Member | null = null) {
    setRecovered(recovery);
    setMembers(null);
    setFailed(false);
    setRevision((v) => v + 1);
  }

  async function toggle() {
    if (!selected || saving) return;
    setSaving(true);
    try {
      const { data, error } = await createClient()
        .from("staff")
        .update({ active: !selected.active })
        .eq("user_id", selected.user_id)
        .eq("role", "receptionist")
        .eq("active", selected.active)
        .select(fields)
        .maybeSingle();
      if (error || !data) throw Error();
      setChanged(data);
      setMembers((list) => list?.map((m) => (m.user_id === data.user_id ? data : m)) ?? null);
    } catch {
      setConflict(true);
      reload();
    } finally {
      setSaving(false);
      dialog.current?.close();
    }
  }

  return (
    <>
      <title>{title + " | [Lab Name]"}</title>
      <div className="desk-top">
        <div>
          <div className="staff-caption">
            <Icon name="team" />
            {t("إدارة المعمل", "Lab administration")}
          </div>
          <h1>{title}</h1>
        </div>
        <StaffActions team />
      </div>
      {members && owner && (
        <div className="owner-security">
          <strong>{t("حماية حساب المدير", "Manager account security")}</strong>
          <Pairing member={owner} self reload={reload} />
          {!owner.mfa_approved && (
            <small>
              {t(
                "اربط حسابك الأول عشان تقدر تستعيد دخول موظف فقد موبايله.",
                "Pair your account first to help employees who lose their phone.",
              )}
            </small>
          )}
        </div>
      )}
      <section className="requests team-list" aria-labelledby="team-heading">
        <div className="team-bar">
          <h2 id="team-heading">{t("فريق الاستقبال", "Reception team")}</h2>
          <button
            className="link"
            disabled={saving || (!members && !failed)}
            onClick={() => {
              setConflict(false);
              setChanged(null);
              reload();
            }}
          >
            {t("تحديث القائمة", "Refresh list")}
          </button>
        </div>
        {failed ? (
          <p className="desk-empty" role="alert">
            {t(
              "تعذّر تحميل الفريق. جرّب تحديث القائمة.",
              "Could not load staff. Refresh the list to retry.",
            )}
          </p>
        ) : !members ? (
          <p className="desk-empty" role="status">
            {t("جاري تحميل الفريق…", "Loading staff…")}
          </p>
        ) : members.length === 0 ? (
          <p className="desk-empty">{t("مفيش موظفين استقبال حاليًا.", "No reception staff yet.")}</p>
        ) : (
          <ul>
            {members.map((member) => (
              <li className="team-row" key={member.user_id}>
                <strong>
                  <bdi>{name(member)}</bdi>
                </strong>
                <span className={member.active ? "status confirmed" : "status cancelled"}>
                  {member.active ? t("نشط", "Active") : t("معطّل", "Disabled")}
                </span>
                <div className="member-security">
                  {member.active && member.display_name && (
                    <Pairing member={member} reload={reload} />
                  )}
                  {member.mfa_approved &&
                    member.display_name &&
                    owner?.mfa_approved &&
                    owner.mfa_factor && (
                      <Recovery
                        employee={member.user_id}
                        name={member.display_name}
                        managerFactor={owner.mfa_factor}
                        suspended={!(member.recovery_was_active ?? member.active)}
                        retry={member.recovery_was_active !== null}
                        onComplete={() => {
                          setChanged(null);
                          setConflict(false);
                          reload(member);
                        }}
                      />
                    )}
                </div>
                <button
                  className={member.active ? "danger" : "outline"}
                  aria-label={action(member.active) + " " + name(member)}
                  disabled={saving || !member.display_name || member.recovery_was_active !== null}
                  onClick={() => {
                    setChanged(null);
                    setRecovered(null);
                    setConflict(false);
                    select(member);
                    dialog.current?.showModal();
                  }}
                >
                  {action(member.active)}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
      {conflict && (
        <p role="alert" className="team-note">
          {t(
            "تعذّر تأكيد التغيير. راجع حالة الموظف قبل المحاولة تاني.",
            "Change not confirmed. Check the current status before retrying.",
          )}
        </p>
      )}
      <p className="team-note" role="status">
        {recovered && (
          <>
            <Icon name="check" />
            <bdi>{name(recovered)}</bdi>
            {(recovered.recovery_was_active ?? recovered.active)
              ? t(
                  "تم إلغاء الربط القديم. اطلب من الموظف تسجيل الدخول وربط الموبايل الجديد خلال ١٠ دقايق، وبعدها اعتمد الطلب.",
                  "Old pairing removed. Ask the employee to sign in and pair the new phone within 10 minutes, then approve the request.",
                )
              : t(
                  "تم إلغاء الربط القديم. الدخول لسه معطّل. بعد إعادة التفعيل، جدّد مهلة الربط.",
                  "Old pairing removed. Access is still disabled. Reopen pairing after reactivation.",
                )}
          </>
        )}
        {changed && (
          <>
            <Icon name="check" />
            <bdi>{name(changed)}</bdi>
            {changed.active
              ? t("يقدر يسجّل الدخول من جديد.", "can sign in again.")
              : t("اتعطّل دخوله للوحة الاستقبال.", "can no longer access reception.")}
          </>
        )}
      </p>
      <dialog
        ref={dialog}
        aria-labelledby="access-title"
        aria-describedby="access-effect"
        onCancel={(event) => {
          if (saving) event.preventDefault();
        }}
        onClose={() => select(null)}
      >
        <div className="dialog-inner team-confirm">
          <h2 id="access-title">
            {selected && (
              <>
                {action(selected.active)} <bdi>{name(selected)}</bdi>
                {t("؟", "?")}
              </>
            )}
          </h2>
          <p id="access-effect">
            {selected?.active
              ? t(
                  "الموظف هيفقد صلاحية عرض الحجوزات وتعديلها فورًا. تقدر تعيد تفعيله في أي وقت.",
                  "Access to bookings will stop immediately. You can restore it at any time.",
                )
              : t(
                  "الموظف هيحتاج يسجّل الدخول من جديد عشان يشوف الحجوزات ويعدّلها.",
                  "The employee must sign in again to view and update bookings.",
                )}
          </p>
          <div className="staff-actions">
            <button className="outline" disabled={saving} onClick={() => dialog.current?.close()}>
              {t("رجوع", "Back")}
            </button>
            <button
              className={selected?.active ? "danger" : "primary"}
              onClick={toggle}
              disabled={saving}
            >
              {saving ? t("جاري الحفظ…", "Saving…") : selected && action(selected.active)}
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
