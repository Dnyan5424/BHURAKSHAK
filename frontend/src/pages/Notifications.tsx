import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, role } from "../api";
import { Button } from "../ui";
import {
  IconBell,
  IconShieldCheck,
  IconFileDoc,
  IconPulse,
} from "../icons";

export default function Notifications() {
  const [mobile, setMobile] = useState("");
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const currentRole = role();

  const loadNotifications = useCallback(() => {
    setLoading(true);
    setError("");
    api
      .get("/api/notifications")
      .then((res) => {
        setNotifications(Array.isArray(res.data) ? res.data : []);
      })
      .catch(() => {
        setError("Unable to load notifications. Please try again.");
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!currentRole) {
      setLoading(false);
      setError("Sign in to view notifications linked to your account.");
      return;
    }
    api.get("/api/auth/me")
      .then((res) => {
        const accountMobile = String(res.data.mobile || "");
        setMobile(accountMobile);
        loadNotifications();
      })
      .catch(() => {
        setLoading(false);
        setError("Sign in to view notifications linked to your account.");
      });
  }, [currentRole, loadNotifications]);

  return (
    <main className="page-enter mx-auto max-w-5xl px-4 py-7 sm:px-6 sm:py-9">
      {/* Page heading */}
      <header className="mb-7 flex flex-col gap-4 border-b border-[#D8DFD3] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-3xl">
          <div className="mb-3 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.15em] text-[#526B4E]">
            <IconBell size={17} />
            Environmental notifications
          </div>
          <h1 className="font-['Oswald',sans-serif] text-3xl font-semibold uppercase tracking-wide text-[#1D2A20] sm:text-4xl">
            My Notifications
          </h1>
          <p className="mt-3 text-sm leading-6 text-[#687465] sm:text-base sm:leading-7">
            A chronological record of officer determinations, registered reports and satellite change alerts.
          </p>
        </div>
        {currentRole && (
          <span className="inline-flex min-h-[34px] items-center self-start rounded-md border border-[#D8DFD3] bg-[#F5F7F2] px-3 text-xs font-bold uppercase tracking-wide text-[#526B4E] sm:self-auto">
            {currentRole} session
          </span>
        )}
      </header>

      {/* Search / filter */}
      <section className="mb-7 rounded-xl border border-[#D8DFD3] bg-white p-4 shadow-[0_4px_16px_rgba(29,42,32,0.035)] sm:p-5">
        <div className="mb-4">
          <p className="text-[11px] font-bold uppercase tracking-[0.15em] text-[#829078]">Account notifications</p>
          <h2 className="mt-1 text-lg font-bold text-[#263B2A] sm:text-xl">Private notification history</h2>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-mono text-sm text-[#536257]">Registered number: {mobile ? `${"•".repeat(Math.max(0, mobile.length - 4))}${mobile.slice(-4)}` : "Unavailable"}</p>
          <Button className="!min-h-[42px] rounded-lg px-5 text-sm font-bold" onClick={loadNotifications}>Refresh notifications</Button>
        </div>
      </section>

      {error && (
        <div role="alert" className="mb-5 rounded-lg border border-[#E6C5BE] border-l-4 border-l-[#A64B3F] bg-[#FFF7F5] px-4 py-3 text-sm leading-6 text-[#8C3F35]">
          {error} {!currentRole && <Link to="/login" className="font-bold underline">Sign in</Link>}
        </div>
      )}

      {/* Notification register */}
      <section>
        <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.15em] text-[#829078]">Dispatch register</p>
            <h2 className="mt-1 font-['Oswald',sans-serif] text-2xl font-semibold uppercase tracking-wide text-[#1D2A20] sm:text-3xl">
              Notification history
            </h2>
          </div>
          <p className="text-sm text-[#74806F]">
            {loading ? "Retrieving records…" : `${notifications.length} records`}
          </p>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((item) => (
              <div key={item} className="animate-pulse rounded-xl border border-[#E1E6DD] bg-white p-5">
                <div className="h-4 w-48 rounded bg-[#E9EDE5]" />
                <div className="mt-4 h-4 w-full max-w-xl rounded bg-[#F0F2ED]" />
                <div className="mt-3 h-3 w-32 rounded bg-[#F0F2ED]" />
              </div>
            ))}
          </div>
        ) : notifications.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#CBD7C6] bg-[#F8F9F5] px-6 py-12 text-center sm:py-14">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-lg border border-[#D8DFD3] bg-white text-[#687765]">
              <IconBell size={22} />
            </div>
            <h3 className="text-base font-bold text-[#263B2A] sm:text-lg">No notification records found</h3>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-[#74806F]">
              Notifications will appear here when a land-use observation is submitted or a verification officer records a determination.
            </p>
            <Link
              to="/report"
              className="mt-5 inline-flex min-h-[42px] items-center justify-center rounded-lg border border-[#526B4E] bg-white px-4 text-sm font-bold text-[#405B3D] hover:bg-[#EEF3EA]"
            >
              Submit a land observation <span className="ml-2" aria-hidden="true">→</span>
            </Link>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-[#D8DFD3] bg-white shadow-[0_4px_16px_rgba(29,42,32,0.035)]">
            {notifications.map((n: any, idx: number) => {
              const isDecision = n.message?.toLowerCase().includes("decision");
              const isReceived = n.message?.toLowerCase().includes("received");

              return (
                <article
                  key={n.id || idx}
                  className={`flex items-start gap-4 border-b border-[#E7EBE3] p-4 last:border-b-0 sm:p-5 ${
                    isDecision
                      ? "border-l-4 border-l-[#526B4E]"
                      : isReceived
                      ? "border-l-4 border-l-[#637B91]"
                      : "border-l-4 border-l-[#B18A45]"
                  }`}
                >
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${
                      isDecision
                        ? "border-[#D6E1D1] bg-[#EEF3EA] text-[#526B4E]"
                        : isReceived
                        ? "border-[#D7E0E9] bg-[#F0F4F8] text-[#536D85]"
                        : "border-[#E9DFC9] bg-[#FAF5E9] text-[#98763A]"
                    }`}
                  >
                    {isDecision ? (
                      <IconShieldCheck size={19} />
                    ) : isReceived ? (
                      <IconFileDoc size={19} />
                    ) : (
                      <IconPulse size={19} />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <p className="text-sm font-bold leading-5 text-[#263B2A] sm:text-base">
                          {isDecision
                            ? "Officer verification decision"
                            : isReceived
                            ? "Complaint filed and registered"
                            : "Cadastral change alert"}
                        </p>
                      </div>
                      <time className="shrink-0 text-xs font-medium text-[#7B8676] sm:text-right">
                        {n.created_at
                          ? new Date(n.created_at).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            }) +
                            ", " +
                            new Date(n.created_at).toLocaleDateString()
                          : "Recent"}
                      </time>
                    </div>

                    <p className="mt-2 text-sm leading-6 text-[#596657]">
                      {n.message}
                    </p>

                    {n.mobile && (
                      <p className="mt-3 inline-flex items-center gap-2 border-t border-[#EDF0EA] pt-2 text-xs text-[#7B8676]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#87936F]" />
                        Registered mobile: <span className="font-mono font-semibold">{n.mobile}</span>
                      </p>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
