"use client";

import { useEffect, useRef, useState } from "react";
import { usePatient } from "../patient";
import { Icon } from "../icons";
import { money } from "../catalog";
import { createClient } from "../../lib/supabase/client";
import { useReceptionFeed } from "./use-reception-feed";

type Status = "pending" | "confirmed" | "cancelled";
type BookingRow = {
  id: string;
  created_at: string;
  status: Status;
  patient_name: string;
  phone: string;
  visit_date: string;
  visit_hour: number;
  home_visit: boolean;
  address: string | null;
  visit_fee: number;
  total: number;
  booking_items: { name_ar: string; name_en: string; price: number }[];
};
const pageSize = 12;

export default function Reception() {
  const { ar, t } = usePatient();
  const [filter, setFilter] = useState<Status | "all">("all");
  const [day, setDay] = useState("");
  const [page, setPage] = useState(0);
  const [rows, setRows] = useState<BookingRow[]>([]);
  const [count, setCount] = useState(0);
  const { version, reload, connection, sound, soundError, toggleSound, notify } = useReceptionFeed();
  const latest = useRef<Pick<BookingRow, "id" | "created_at"> | null | undefined>(undefined);
  const [notice, setNotice] = useState(false);
  const lastView = useRef("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [selected, select] = useState<BookingRow | null>(null);
  const [cancel, setCancel] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const labels = {
    all: t("الكل", "All"),
    pending: t("قيد الانتظار", "Pending"),
    confirmed: t("مؤكد", "Confirmed"),
    cancelled: t("ملغي", "Cancelled"),
  };
  const ref = (row: BookingRow) => "#" + row.id.slice(0, 8).toUpperCase();
  const locationName = (row: BookingRow) =>
    row.home_visit ? t("زيارة منزلية", "Home visit") : t("في المعمل", "At the lab");
  const dateFormat = new Intl.DateTimeFormat(ar ? "ar-EG" : "en-EG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
  const hourFormat = new Intl.DateTimeFormat(ar ? "ar-EG" : "en-EG", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "UTC",
  });
  function visit(row: BookingRow) {
    const date = new Date(row.visit_date + "T00:00:00Z");
    date.setUTCHours(row.visit_hour);
    return dateFormat.format(date) + " · " + hourFormat.format(date);
  }
  useEffect(() => {
    const db = createClient();
    const {
      data: { subscription },
    } = db.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        setRows([]);
        select(null);
        dialog.current?.close();
        window.location.replace("/staff/login");
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  const selectedId = selected?.id;
  useEffect(() => {
    if (!selectedId) return;
    let active = true;
    // A status change can move the open request outside the current filter or page.
    async function syncDetails() {
      const { data, error } = await createClient()
        .from("bookings")
        .select("status")
        .eq("id", selectedId)
        .maybeSingle();
      if (!active) return;
      if (error || !data) {
        dialog.current?.close();
        return;
      }
      select((row) =>
        row && row.id === selectedId && row.status !== data.status
          ? { ...row, status: data.status }
          : row,
      );
    }
    void syncDetails();
    return () => {
      active = false;
    };
  }, [selectedId, version]);

  useEffect(() => {
    let active = true;
    const db = createClient();
    const view = [filter, day, page].join("/");
    async function load() {
      if (view !== lastView.current) setLoading(true);
      try {
        let query = db
          .from("bookings")
          .select(
            "id,created_at,status,patient_name,phone,visit_date,visit_hour,home_visit,address,visit_fee,total,booking_items(name_ar,name_en,price)",
            { count: "exact" },
          )
          .order("created_at", { ascending: false })
          .order("id");
        if (filter !== "all") query = query.eq("status", filter);
        if (day) query = query.eq("visit_date", day);
        // Filters and pagination must not hide new arrivals or trigger false alerts.
        const [list, head] = await Promise.all([
          query.range(page * pageSize, (page + 1) * pageSize - 1),
          filter === "all" && !day && page === 0
            ? null
            : db
                .from("bookings")
                .select("id,created_at")
                .order("created_at", { ascending: false })
                .order("id")
                .limit(1),
        ]);
        if (!active) return;
        if (list.error || head?.error) throw Error();
        const first = (head ?? list).data?.[0];
        const previous = latest.current;
        if (
          first &&
          previous !== undefined &&
          (!previous || (previous.id !== first.id && first.created_at >= previous.created_at))
        ) {
          setNotice(true);
          notify();
        }
        latest.current = first ? { id: first.id, created_at: first.created_at } : null;
        lastView.current = view;
        setError(false);
        setRows(list.data as BookingRow[]);
        setCount(list.count ?? 0);
        if (page > 0 && list.data.length === 0) setPage(page - 1);
      } catch {
        if (active) {
          setError(true);
          setRows([]);
          setCount(0);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [filter, day, page, version]);
  async function changeStatus(next: Status) {
    if (!selected || saving) return;
    setSaving(true);
    setConflict(false);
    try {
      const { data, error } = await createClient()
        .from("bookings")
        .update({ status: next })
        .eq("id", selected.id)
        .eq("status", selected.status)
        .select("id")
        .maybeSingle();
      if (error || !data) throw Error();
      dialog.current?.close();
      reload((n) => n + 1);
    } catch {
      setConflict(true);
    } finally {
      setSaving(false);
    }
  }
  const title = t("طلبات الحجز", "Booking requests");
  const syncLabel = {
    connecting: t("جاري الاتصال…", "Connecting…"),
    live: t("تحديث مباشر", "Live updates"),
    delayed: t("تحديث تلقائي كل ١٥ ثانية", "Checking every 15 seconds"),
    offline: t("الاتصال مقطوع", "Offline"),
  }[connection];
  const arrival = notice && (
    <div className="arrival" role="status">
      <Icon name="bell" />
      <strong>{t("طلب حجز جديد", "New booking request")}</strong>
      <button
        className="link"
        disabled={saving}
        onClick={() => {
          dialog.current?.close();
          setPage(0);
          setFilter("all");
          setDay("");
          setNotice(false);
          document.querySelector(".requests")?.scrollIntoView({ block: "nearest" });
        }}
      >
        {t("عرض الأحدث", "View latest")}
      </button>
      <button
        className="icon-button"
        aria-label={t("إخفاء التنبيه", "Dismiss notification")}
        onClick={() => setNotice(false)}
      >
        <Icon name="close" size={16} />
      </button>
    </div>
  );
  return (
    <>
      <title>{title + " | [Lab Name]"}</title>
      <div className="desk-top">
        <div>
          <div className="staff-caption">
            <Icon name="lab" />
            {t("استقبال المعمل", "Lab reception")}
          </div>
          <h1>{title}</h1>
        </div>
        <button
          className="outline"
          onClick={async () => {
            const { error } = await createClient().auth.signOut({ scope: "local" });
            if (error) setError(true);
            else window.location.replace("/staff/login");
          }}
        >
          {t("تسجيل الخروج", "Sign out")}
        </button>
      </div>
      <div className="feed-tools">
        <span role="status" className={"feed-state " + connection}>
          {syncLabel}
        </span>
        <button className="link" aria-pressed={sound} onClick={toggleSound}>
          <Icon name={sound ? "bell" : "muted"} size={18} />
          {sound ? t("كتم الصوت", "Mute alerts") : t("تفعيل الصوت", "Enable sound")}
        </button>
        {soundError && (
          <span role="alert">
            {t("تعذّر تشغيل الصوت. فعّله من جديد.", "Audio unavailable. Enable it again.")}
          </span>
        )}
      </div>
      {!selected && arrival}
      <div className="desk-filters">
        <div className="tabs">
          {(["all", "pending", "confirmed", "cancelled"] as const).map((status) => (
            <button
              key={status}
              aria-pressed={filter === status}
              onClick={() => {
                setPage(0);
                setFilter(status);
              }}
            >
              {labels[status]}
            </button>
          ))}
        </div>
        <label>
          {t("تاريخ الزيارة", "Visit date")}
          <input
            type="date"
            value={day}
            onChange={(e) => {
              setDay(e.target.value);
              setPage(0);
            }}
          />
        </label>
        {day && (
          <button
            className="link"
            onClick={() => {
              setDay("");
              setPage(0);
            }}
          >
            {t("مسح التاريخ", "Clear date")}
          </button>
        )}
        <button className="outline" disabled={loading} onClick={() => reload((n) => n + 1)}>
          {t("تحديث", "Refresh")}
        </button>
      </div>
      <section className="requests" aria-label={title} aria-busy={loading}>
        <div className="desk-columns">
          {[
            t("المريض", "Patient"),
            t("الموعد بتوقيت القاهرة", "Visit · Cairo time"),
            t("نوع الزيارة", "Visit type"),
            t("الإجمالي", "Total"),
            t("الحالة", "Status"),
          ].map((x) => (
            <span key={x}>{x}</span>
          ))}
        </div>
        {loading ? (
          <p className="desk-empty" role="status">
            {t("بنحمّل الطلبات…", "Loading requests…")}
          </p>
        ) : error ? (
          <p className="desk-empty" role="alert">
            {t("تعذّر تحميل الطلبات. جرّب التحديث.", "Couldn’t load requests. Try refreshing.")}
          </p>
        ) : !rows.length ? (
          <p className="desk-empty">{t("مفيش طلبات في القائمة دي.", "No requests in this list.")}</p>
        ) : (
          rows.map((row) => (
            <button
              className="desk-row"
              key={row.id}
              onClick={() => {
                if (row.id === latest.current?.id) setNotice(false);
                select(row);
                setCancel(false);
                setConflict(false);
                dialog.current?.showModal();
              }}
            >
              <span>
                <strong>{row.patient_name}</strong>
                <small>
                  <bdi dir="ltr">{ref(row)}</bdi>
                </small>
              </span>
              <span>{visit(row)}</span>
              <span>{locationName(row)}</span>
              <strong>{money(row.total, ar)}</strong>
              <span className={"status " + row.status}>{labels[row.status]}</span>
              <Icon name="arrow" />
            </button>
          ))
        )}
        <div className="desk-pager">
          <small>
            {t("عدد الطلبات", "Requests")} · {count}
          </small>
          {count > pageSize && (
            <>
              <button className="link" disabled={!page || loading} onClick={() => setPage(page - 1)}>
                {t("السابق", "Previous")}
              </button>
              <bdi>
                {page + 1} / {Math.ceil(count / pageSize)}
              </bdi>
              <button
                className="link"
                disabled={(page + 1) * pageSize >= count || loading}
                onClick={() => setPage(page + 1)}
              >
                {t("التالي", "Next")}
              </button>
            </>
          )}
        </div>
      </section>
      <dialog
        ref={dialog}
        aria-label={t("تفاصيل الطلب", "Request details")}
        onClose={() => select(null)}
        onCancel={(e) => {
          if (saving) e.preventDefault();
        }}
      >
        <div className="dialog-inner">
          <button
            className="icon-button"
            disabled={saving}
            aria-label={t("إغلاق", "Close")}
            onClick={() => dialog.current?.close()}
          >
            <Icon name="close" />
          </button>
          {selected && (
            <div className="booking">
              {arrival}
              <div className="desk-top">
                <h2>{selected.patient_name}</h2>
                <span className={"status " + selected.status}>{labels[selected.status]}</span>
              </div>
              <div className="summary">
                <strong>
                  {locationName(selected)} · <bdi dir="ltr">{ref(selected)}</bdi>
                </strong>
                <span>{visit(selected)}</span>
                {selected.address && <p>{selected.address}</p>}
                {/^01[0125]\d{8}$/.test(selected.phone) ? (
                  <a className="link" href={"tel:" + selected.phone}>
                    <Icon name="phone" />
                    <bdi dir="ltr">{selected.phone}</bdi>
                  </a>
                ) : (
                  <bdi dir="ltr">{selected.phone}</bdi>
                )}
              </div>
              <div className="order">
                {selected.booking_items.map((item, i) => (
                  <div className="line" key={i}>
                    <span>{ar ? item.name_ar : item.name_en}</span>
                    <bdi>{money(item.price, ar)}</bdi>
                  </div>
                ))}
                {selected.home_visit && (
                  <div className="line">
                    <span>{t("رسوم الزيارة", "Visit fee")}</span>
                    <bdi>{money(selected.visit_fee, ar)}</bdi>
                  </div>
                )}
                <div className="line">
                  <strong>{t("الإجمالي", "Total")}</strong>
                  <strong>{money(selected.total, ar)}</strong>
                </div>
              </div>
              {conflict ? (
                <p role="alert">
                  {t(
                    "تعذّر تعديل الطلب. اقفل التفاصيل وحدّث القائمة.",
                    "Couldn’t update. Close the details and refresh the list.",
                  )}
                </p>
              ) : (
                selected.status !== "cancelled" && (
                  <>
                    {cancel && (
                      <p>
                        {t(
                          "إلغاء الطلب هيفتح الميعاد للحجز من جديد. متأكد؟",
                          "Cancelling will release this slot. Are you sure?",
                        )}
                      </p>
                    )}
                    <div className="actions">
                      {cancel ? (
                        <button className="outline" disabled={saving} onClick={() => setCancel(false)}>
                          {t("رجوع", "Back")}
                        </button>
                      ) : (
                        selected.status === "pending" && (
                          <button
                            className="primary"
                            disabled={saving}
                            onClick={() => changeStatus("confirmed")}
                          >
                            {t("تأكيد الحجز", "Confirm booking")}
                          </button>
                        )
                      )}
                      <button
                        className="danger"
                        disabled={saving}
                        onClick={() => (cancel ? changeStatus("cancelled") : setCancel(true))}
                      >
                        {cancel
                          ? t("نعم، إلغاء الطلب", "Yes, cancel request")
                          : t("إلغاء الطلب", "Cancel request")}
                      </button>
                    </div>
                  </>
                )
              )}
            </div>
          )}
        </div>
      </dialog>
    </>
  );
}
