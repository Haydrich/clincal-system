"use client";

import { useEffect, useState } from "react";
import { createClient } from "../../lib/supabase/client";
import { staffAccess } from "../../lib/supabase/staff-access";
import { Icon } from "../icons";
import { usePatient } from "../patient";

export function StaffActions({ team = false }: { team?: boolean }) {
  const { t } = usePatient();
  const [owner, setOwner] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const db = createClient();
    let mounted = true;
    let checking = false;
    const leave = () => window.location.replace("/staff/login");
    const {
      data: { subscription },
    } = db.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") leave();
    });

    // RLS protects every request. Recheck idle screens even without new bookings.
    async function check() {
      if (checking || document.hidden) return;
      checking = true;
      try {
        const access = await staffAccess(db);
        if (!mounted) return;
        if (!access) return leave();
        if (access.state !== "ready") return window.location.replace("/staff/verify");
        const isOwner = access.role === "owner";
        setOwner(isOwner);
        if (team && !isOwner) window.location.replace("/staff");
      } catch {
        if (mounted) setOwner(false);
      } finally {
        checking = false;
      }
    }
    void check();
    const timer = window.setInterval(check, 15000);
    document.addEventListener("visibilitychange", check);
    return () => {
      mounted = false;
      subscription.unsubscribe();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [team]);

  return (
    <div className="staff-actions">
      {team ? (
        <a className="outline" href="/staff">
          <Icon name="lab" />
          {t("طلبات الحجز", "Booking requests")}
        </a>
      ) : (
        owner && (
          <a className="outline" href="/staff/team">
            <Icon name="team" />
            {t("إدارة الموظفين", "Manage staff")}
          </a>
        )
      )}
      <button
        className="outline"
        onClick={async () => {
          const { error } = await createClient().auth.signOut({ scope: "local" });
          if (error) setFailed(true);
          else window.location.replace("/staff/login");
        }}
      >
        {t("تسجيل الخروج", "Sign out")}
      </button>
      {failed && <span role="alert">{t("تعذّر تسجيل الخروج", "Could not sign out")}</span>}
    </div>
  );
}
