import { useEffect, useState, useMemo } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { api, role } from "../api";
import { Button, AttentionBadge, StatusBadge, EmptyState } from "../ui";
import {
  IconShieldCheck,
  IconSearch,
  IconFileDoc,
} from "../icons";

export default function Officer() {
  const [cases, setCases] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");
  const [alerts, setAlerts] = useState<any[]>([]);
  const [frequency, setFrequency] = useState({ frequency_minutes: 60, enabled: true });
  const [savingFrequency, setSavingFrequency] = useState(false);
  const navigate = useNavigate();

  const currentRole = role();

  const loadCases = () => {
    setLoading(true);
    setError("");
    api
      .get("/api/officer/cases")
      .then((res) => {
        setCases(Array.isArray(res.data) ? res.data : []);
      })
      .catch(() => {
        setError("Could not load officer case queue. Please check connection.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (currentRole === "officer" || currentRole === "admin") {
      loadCases();
      api.get("/api/officer/alerts").then((res) => setAlerts(Array.isArray(res.data) ? res.data : [])).catch(() => {});
      api.get("/api/automatic-review").then((res) => setFrequency(res.data)).catch(() => {});
    }
  }, [currentRole]);

  if (!currentRole || currentRole === "citizen") {
    return <Navigate to="/login" />;
  }

  const filteredCases = useMemo(() => {
    return cases.filter((item) => {
      const matchFilter =
        filter === "All" ||
        item.risk_level === filter ||
        (filter === "Pending" && !item.decision);
      const matchQuery =
        !query ||
        `CASE-${item.case_id} ${item.change_type} ${item.petition?.code || ""}`
          .toLowerCase()
          .includes(query.toLowerCase());
      return matchFilter && matchQuery;
    });
  }, [cases, filter, query]);

  const pendingCount = cases.filter((c) => !c.decision).length;
  const criticalCount = cases.filter(
    (c) => c.risk_level === "Critical" || c.risk_level === "High"
  ).length;

  const saveFrequency = async () => {
    setSavingFrequency(true);
    setError("");
    try {
      await api.put("/api/automatic-review", frequency);
    } catch (err: any) {
      setError(err.response?.data?.detail || "Could not save the acquisition schedule.");
    } finally {
      setSavingFrequency(false);
    }
  };

  return (
    <main className="page-enter mx-auto w-full max-w-6xl px-4 py-7 sm:px-6 sm:py-10">
      <header className="mb-7 border-b border-[#D8DCCF] pb-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="mb-3 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[#526B50]">
              <IconShieldCheck size={15} />
              <span>Field verification register</span>
              <span className="text-[#A3AA9A]">/</span>
              <span className="font-mono tracking-[0.12em]">OFFICER PORTAL</span>
            </div>
            <h1 className="text-3xl font-bold leading-tight tracking-tight text-[#26372C] sm:text-4xl">
              Officer case queue
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-[#687267]">
              Review remote-sensing detections, examine supporting observations and record field enforcement decisions.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:min-w-[390px]">
            <div className="border-l-2 border-[#758B70] bg-[#F2F4EF] px-3 py-3">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#687267]">Assigned</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#293B2E]">{cases.length}</p>
            </div>
            <div className="border-l-2 border-[#B78B45] bg-[#F8F4EA] px-3 py-3">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#80683F]">Pending</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#705326]">{pendingCount}</p>
            </div>
            <div className="border-l-2 border-[#A85D50] bg-[#F8F0ED] px-3 py-3">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8A554D]">High / critical</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#81483F]">{criticalCount}</p>
            </div>
          </div>
        </div>
      </header>

      {error && (
        <div role="alert" className="mb-5 border border-[#D9B6AE] bg-[#FBF3F0] px-4 py-3 text-sm text-[#8A4036]">
          {error}
        </div>
      )}

      {alerts.length > 0 && (
        <section className="mb-5 border border-[#D9C8A5] bg-[#FAF6EC] px-4 py-4 sm:px-5" aria-label="Automatic review alerts">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#80602C]">
                Automatic review alert · {alerts.length} active
              </p>
              <p className="mt-1 text-sm leading-6 text-[#625A4B]">{alerts[0].message}</p>
            </div>
            <span className="mt-1 inline-flex w-fit items-center border border-[#D9C8A5] px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#80602C]">
              Attention required
            </span>
          </div>
        </section>
      )}

      <section className="mb-7 border border-[#D8DCCF] bg-white" aria-labelledby="review-schedule-title">
        <div className="flex flex-col gap-4 border-b border-[#E5E8E0] px-4 py-4 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#72896B]" />
              <h2 id="review-schedule-title" className="text-base font-semibold text-[#293B2E]">
                Automatic review schedule
              </h2>
            </div>
            <p className="mt-1 text-sm leading-5 text-[#687267]">
              Provider discovery runs once daily after 06:00 IST. This setting controls review checks.
            </p>
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <label className="block text-xs font-semibold text-[#596458]">
              Review interval
              <select
                value={frequency.frequency_minutes}
                onChange={(e) => setFrequency({ ...frequency, frequency_minutes: Number(e.target.value) })}
                className="mt-1.5 block min-h-[40px] min-w-[172px] border border-[#CDD4C8] bg-[#FBFCF9] px-3 text-sm text-[#293B2E] outline-none focus:border-[#607B5C] focus:ring-1 focus:ring-[#607B5C]"
              >
                <option value={15}>Every 15 minutes</option>
                <option value={60}>Every hour</option>
                <option value={360}>Every 6 hours</option>
                <option value={1440}>Once a day</option>
              </select>
            </label>
            <label className="flex min-h-[40px] items-center gap-2 border border-[#D8DCCF] px-3 text-sm font-medium text-[#435044]">
              <input
                type="checkbox"
                checked={frequency.enabled}
                onChange={(e) => setFrequency({ ...frequency, enabled: e.target.checked })}
                className="h-4 w-4 accent-[#526B50]"
              />
              Enabled
            </label>
            <Button disabled={savingFrequency} onClick={saveFrequency}>
              {savingFrequency ? "Saving..." : "Save schedule"}
            </Button>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#F7F8F4] px-4 py-2.5 text-[11px] text-[#737D70] sm:px-5">
          <span className="font-mono uppercase tracking-wider">Review configuration</span>
          <span>{frequency.enabled ? "Scheduled checks enabled" : "Scheduled checks disabled"}</span>
        </div>
      </section>

      <section aria-labelledby="case-register-title">
        <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.17em] text-[#75816F]">Work allocation</p>
            <h2 id="case-register-title" className="mt-1 text-xl font-semibold text-[#293B2E]">
              Assigned case register
            </h2>
          </div>
          <p className="text-xs text-[#7A8377]">
            Showing <span className="font-mono font-semibold text-[#3F5140]">{filteredCases.length}</span> of{" "}
            <span className="font-mono font-semibold text-[#3F5140]">{cases.length}</span> cases
          </p>
        </div>

        <div className="mb-4 border border-[#D8DCCF] bg-white p-3 sm:p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter cases by status or risk">
              {["All", "Pending", "Critical", "High", "Moderate", "Low"].map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  aria-pressed={filter === f}
                  className={`min-h-[36px] border px-3 text-xs font-semibold transition-colors ${
                    filter === f
                      ? "border-[#425D45] bg-[#425D45] text-white"
                      : "border-[#D8DCCF] bg-[#FAFBF8] text-[#626E60] hover:border-[#91A18B] hover:bg-[#F2F5EF]"
                  }`}
                >
                  {f === "Pending" ? "Awaiting decision" : f}
                </button>
              ))}
            </div>
            <label className="relative block w-full lg:max-w-xs">
              <span className="sr-only">Search cases</span>
              <IconSearch size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#899287]" />
              <input
                type="search"
                placeholder="Search case number or type..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="min-h-[40px] w-full border border-[#CDD4C8] bg-[#FBFCF9] pl-9 pr-3 text-sm text-[#293B2E] outline-none placeholder:text-[#929A8F] focus:border-[#607B5C] focus:ring-1 focus:ring-[#607B5C]"
              />
            </label>
          </div>
        </div>

        {loading ? (
          <div className="border border-[#D8DCCF] bg-white px-5 py-14 text-center">
            <div className="mx-auto mb-3 h-5 w-5 animate-spin rounded-full border-2 border-[#D8E0D5] border-t-[#526B50]" />
            <p className="text-sm text-[#687267]">Loading case register…</p>
          </div>
        ) : filteredCases.length === 0 ? (
          <div className="border border-[#D8DCCF] bg-white px-5 py-12 text-center">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center border border-[#D8DCCF] bg-[#F5F7F2] text-[#65775F]">
              <IconFileDoc size={22} />
            </div>
            <p className="font-semibold text-[#354638]">No cases match these criteria.</p>
            <p className="mt-1 text-sm text-[#7A8377]">Adjust the filters or search parameters above.</p>
          </div>
        ) : (
          <div className="divide-y divide-[#E3E7DE] border border-[#D8DCCF] bg-white">
            {filteredCases.map((item) => {
              const hasDecision = Boolean(item.decision);
              return (
                <article key={item.case_id} className="px-4 py-5 transition-colors hover:bg-[#FAFBF8] sm:px-5">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold tracking-wide text-[#526B50]">
                          CASE-{item.case_id}
                        </span>
                        <AttentionBadge level={item.risk_level} />
                        <StatusBadge status={item.case_status} />
                        {item.petition?.code && (
                          <span className="border border-[#E0E4DA] bg-[#F7F8F4] px-2 py-1 font-mono text-[10px] text-[#737D70]">
                            {item.petition.code}
                          </span>
                        )}
                      </div>

                      <h3 className="text-lg font-semibold leading-snug text-[#293B2E]">
                        {item.activity_type || item.change_type}
                      </h3>
                      <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-[#687267]">
                        <span>Disturbed area: <strong className="font-semibold text-[#3E4D40]">{item.area_hectares != null ? `${Number(item.area_hectares).toFixed(2)} ha` : "Unavailable"}</strong></span>
                        <span>Algorithm confidence: <strong className="font-semibold text-[#3E4D40]">{item.confidence != null ? `${Math.round(Number(item.confidence))}%` : "Unavailable"}</strong></span>
                      </div>

                      {item.petition?.description && (
                        <div className="mt-3 border-l-2 border-[#A7B39E] bg-[#F7F8F4] px-3 py-2">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#75816F]">Citizen observation</p>
                          <p className="mt-1 line-clamp-2 text-sm leading-5 text-[#586457]">“{item.petition.description}”</p>
                        </div>
                      )}

                      {hasDecision && (
                        <p className="mt-3 flex flex-wrap items-center gap-2 text-sm font-medium text-[#526B50]">
                          <IconShieldCheck size={15} />
                          Decision recorded: <strong>{item.decision}</strong>
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-3 border-t border-[#EDF0E9] pt-3 lg:border-0 lg:pt-0">
                      <span className={`text-[10px] font-bold uppercase tracking-wider ${hasDecision ? "text-[#71806D]" : "text-[#98713A]"}`}>
                        {hasDecision ? "Decision on file" : "Action pending"}
                      </span>
                      <Button
                        v={hasDecision ? "ghost" : "primary"}
                        className="!min-h-[42px] text-xs font-bold"
                        onClick={() => navigate(`/case/${item.id}`)}
                      >
                        {hasDecision ? "Review dossier →" : "Review & decide →"}
                      </Button>
                    </div>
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
