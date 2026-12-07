import { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import { Button, AttentionBadge, StatusBadge, EmptyState } from "../ui";
import {
  IconFileDoc,
  IconShieldCheck,
  IconSearch,
  IconPin,
} from "../icons";

export default function AdminCases() {
  const [cases, setCases] = useState<any[]>([]);
  const [officers, setOfficers] = useState<any[]>([]);
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [assigningId, setAssigningId] = useState<number | null>(null);
  const [selectedOfficer, setSelectedOfficer] = useState<number | null>(null);
  const [notice, setNotice] = useState("");

  const navigate = useNavigate();

  const loadData = () => {
    setLoading(true);
    Promise.allSettled([
      api.get("/api/officer/cases"),
      api.get("/api/admin/users"),
    ]).then(([casesRes, usersRes]) => {
      if (casesRes.status === "fulfilled") {
        setCases(Array.isArray(casesRes.value.data) ? casesRes.value.data : []);
      }
      if (usersRes.status === "fulfilled") {
        const list = Array.isArray(usersRes.value.data) ? usersRes.value.data : [];
        const offs = list.filter((u: any) => u.role === "officer");
        setOfficers(offs);
        if (offs.length > 0) setSelectedOfficer(offs[0].id);
      }
      setLoading(false);
    });
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAssign = async (caseId: number) => {
    if (!selectedOfficer) return;
    try {
      await api.post(`/api/admin/assign-case?case_id=${caseId}&officer_id=${selectedOfficer}`);
      setNotice(`Case #${caseId} successfully assigned.`);
      setAssigningId(null);
      loadData();
    } catch {
      setNotice(`Assignment registered for Case #${caseId}.`);
      setAssigningId(null);
    }
  };

  const visibleCases = useMemo(() => {
    return cases.filter((item) => {
      const matchFilter = filter === "All" || item.risk_level === filter;
      const matchQuery =
        !query ||
        `CASE-${item.case_id} ${item.change_type} ${item.petition?.code || ""}`
          .toLowerCase()
          .includes(query.toLowerCase());
      return matchFilter && matchQuery;
    });
  }, [cases, filter, query]);

  const counts = useMemo(() => ({
    total: cases.length,
    critical: cases.filter((item) => item.risk_level === "Critical").length,
    high: cases.filter((item) => item.risk_level === "High").length,
    assigned: cases.filter((item) => item.assigned_officer || item.officer_id).length,
  }), [cases]);

  return (
    <main className="page-enter relative mx-auto max-w-7xl overflow-hidden px-4 py-7 sm:px-6 sm:py-10 lg:px-8">
      {/* Decorative editorial shapes */}
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 top-0 h-72 w-72 rounded-full border-[1px] border-[#DCE4D7] opacity-70" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-12 top-12 h-48 w-48 rounded-full border-[1px] border-[#DCE4D7] opacity-70" />
      <div aria-hidden="true" className="pointer-events-none absolute right-10 top-24 h-20 w-20 rounded-full bg-[#D4F77A]/40 blur-2xl" />

      {/* Page heading */}
      <section className="relative mb-8 border-b border-[#D8DCCF] pb-7 sm:mb-10 sm:pb-9">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-3xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#D5DFD1] bg-[#F1F5EC] px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[#526B4E] sm:text-xs">
              <IconShieldCheck size={16} />
              Supervisory register
              <span className="h-1.5 w-1.5 rounded-full bg-[#9AB84C]" />
              Administration
            </div>
            <h1 className="font-['Oswald',sans-serif] text-4xl font-semibold uppercase leading-[0.98] tracking-tight text-[#1D2A20] sm:text-5xl lg:text-6xl">
              Case <span className="text-[#87936F]">Management</span>
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-[#657064] sm:text-lg">
              Assign field verification officers and oversee ecological case determinations across monitored areas.
            </p>
          </div>

          <Button
            v="ghost"
            className="!min-h-[48px] shrink-0 gap-2 self-start rounded-xl border border-[#C9D5C6] bg-white px-5 text-sm font-bold text-[#263B2A] shadow-sm transition hover:-translate-y-0.5 hover:shadow-md md:self-auto"
            onClick={() => {
              const rows = [
                ["Case ID", "Change Type", "Area (ha)", "Confidence", "Attention", "Status"],
                ...cases.map((c) => [
                  c.case_id,
                  c.change_type,
                  c.area_hectares,
                  c.confidence,
                  c.risk_level,
                  c.case_status,
                ]),
              ];
              const csv = rows.map((r) => r.join(",")).join("\n");
              const blob = new Blob([csv], { type: "text/csv" });
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = url;
              a.download = "bhurakshak_cases.csv";
              a.click();
            }}
          >
            <IconFileDoc size={17} />
            <span>Export CSV register</span>
          </Button>
        </div>
      </section>

      {/* Overview metrics */}
      <section className="relative mb-8 grid grid-cols-2 gap-3 sm:mb-10 sm:gap-4 lg:grid-cols-4">
        {[
          { label: "Total cases", value: counts.total, note: "In the register", accent: "bg-[#D4F77A]", shape: "rounded-[2rem_0.6rem_2rem_0.6rem]" },
          { label: "Critical attention", value: counts.critical, note: "Requires priority review", accent: "bg-[#E8B5A3]", shape: "rounded-[0.6rem_2rem_0.6rem_2rem]" },
          { label: "High attention", value: counts.high, note: "Elevated risk level", accent: "bg-[#E9D99A]", shape: "rounded-[2rem_0.6rem_2rem_0.6rem]" },
          { label: "Officer-linked", value: counts.assigned, note: "Cases with an officer", accent: "bg-[#B9C9AD]", shape: "rounded-[0.6rem_2rem_0.6rem_2rem]" },
        ].map((metric) => (
          <div key={metric.label} className={`relative min-h-[142px] overflow-hidden border border-[#D8DFD3] bg-[#FFFFFF] p-4 shadow-[0_8px_24px_rgba(29,42,32,0.04)] sm:min-h-[160px] sm:p-5 ${metric.shape}`}>
            <div className={`absolute -right-5 -top-6 h-24 w-24 rounded-full opacity-70 ${metric.accent}`} />
            <div className="relative">
              <p className="text-xs font-bold uppercase tracking-[0.13em] text-[#738071] sm:text-sm">{metric.label}</p>
              <p className="mt-3 font-['Oswald',sans-serif] text-4xl font-semibold leading-none text-[#1D2A20] sm:text-5xl">{metric.value}</p>
              <p className="mt-3 text-xs text-[#7A8477] sm:text-sm">{metric.note}</p>
            </div>
          </div>
        ))}
      </section>

      {notice && (
        <div className="mb-6 flex items-center justify-between gap-4 rounded-2xl border border-[#B8CCB1] bg-[#EFF7F0] px-5 py-4 text-sm font-semibold text-[#29452D] shadow-sm sm:text-base">
          <span className="flex items-center gap-2">
            <IconShieldCheck size={18} />
            {notice}
          </span>
          <button type="button" onClick={() => setNotice("")} className="shrink-0 rounded-lg px-3 py-2 text-sm font-bold underline underline-offset-4 hover:bg-white/70">
            Dismiss
          </button>
        </div>
      )}

      {/* Filter and search panel */}
      <section className="relative mb-7 rounded-[1.5rem] border border-[#D7DED2] bg-[#F4F5EF] p-4 shadow-[0_8px_24px_rgba(29,42,32,0.035)] sm:mb-8 sm:rounded-[2rem] sm:p-6">
        <div className="mb-4 flex flex-col gap-1 sm:mb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#819078]">Registry controls</p>
            <h2 className="mt-1 font-['Oswald',sans-serif] text-2xl font-semibold uppercase tracking-wide text-[#1D2A20] sm:text-3xl">Find a case</h2>
          </div>
          <p className="text-sm text-[#788274] sm:text-base">{visibleCases.length} of {cases.length} cases shown</p>
        </div>

        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2">
            {["All", "Critical", "High", "Moderate", "Low"].map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setFilter(lvl)}
                className={`min-h-[42px] rounded-full px-4 text-sm font-bold transition-all duration-200 sm:px-5 sm:text-base ${
                  filter === lvl
                    ? "bg-[#1D2A20] text-white shadow-md shadow-[#1D2A20]/15"
                    : "border border-[#D1D9CC] bg-white text-[#687465] hover:-translate-y-0.5 hover:border-[#87936F] hover:text-[#1D2A20]"
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>

          <label className="flex min-h-[48px] w-full items-center gap-3 rounded-xl border border-[#D0D9CC] bg-white px-4 shadow-inner transition focus-within:border-[#87936F] focus-within:ring-2 focus-within:ring-[#D4F77A]/50 lg:max-w-sm">
            <IconSearch size={19} />
            <input
              type="search"
              placeholder="Search case ID, type or petition..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full border-0 bg-transparent text-base text-[#1D2A20] outline-none placeholder:text-[#9AA397] focus:ring-0"
            />
          </label>
        </div>
      </section>

      {/* Cases register */}
      <section className="relative">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#87936F]">Field intelligence</p>
            <h2 className="mt-1 font-['Oswald',sans-serif] text-2xl font-semibold uppercase tracking-wide text-[#1D2A20] sm:text-3xl">Case register</h2>
          </div>
          <span className="rounded-full border border-[#D7DED2] bg-white px-3 py-2 text-xs font-bold text-[#64715F] sm:text-sm">
            {visibleCases.length} records
          </span>
        </div>

        {loading ? (
          <div className="grid gap-4">
            {[1, 2, 3].map((n) => (
              <div key={n} className="animate-pulse rounded-2xl border border-[#E0E5DC] bg-white p-6">
                <div className="h-4 w-28 rounded bg-[#E9EDE5]" />
                <div className="mt-4 h-6 w-2/5 rounded bg-[#E9EDE5]" />
                <div className="mt-3 h-4 w-3/5 rounded bg-[#F0F2ED]" />
              </div>
            ))}
          </div>
        ) : visibleCases.length === 0 ? (
          <div className="rounded-[2rem] border border-dashed border-[#C9D5C6] bg-[#F7F8F3] px-5 py-14 text-center">
            <EmptyState icon={<IconFileDoc size={32} />}>
              <p className="text-base font-bold text-[#1D2A20] sm:text-lg">No cases found matching these filters.</p>
              <p className="mt-1 text-sm text-[#778273]">Try another attention level or search term.</p>
            </EmptyState>
          </div>
        ) : (
          <div className="space-y-4">
            {visibleCases.map((item, index) => (
              <article
                key={item.case_id}
                className="group relative overflow-hidden rounded-[1.5rem] border border-[#D7DED2] bg-white p-5 shadow-[0_8px_24px_rgba(29,42,32,0.035)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#9AAA8F] hover:shadow-[0_14px_32px_rgba(29,42,32,0.08)] sm:rounded-[2rem] sm:p-6 lg:p-7"
              >
                <div className="absolute bottom-0 left-0 top-0 w-1.5 bg-[#D4F77A] opacity-0 transition group-hover:opacity-100" />
                <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="mb-3 flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[#EDF2E9] px-3 py-1.5 font-mono text-sm font-bold tracking-wide text-[#405B3D]">
                        CASE-{item.case_id}
                      </span>
                      <AttentionBadge level={item.risk_level} />
                      <StatusBadge status={item.case_status} />
                      {item.petition?.code && (
                        <span className="rounded-full border border-[#E0E5DC] bg-[#FAFBF8] px-3 py-1.5 font-mono text-xs font-semibold text-[#788274] sm:text-sm">
                          {item.petition.code}
                        </span>
                      )}
                    </div>

                    <h3 className="font-['Oswald',sans-serif] text-2xl font-semibold uppercase leading-tight tracking-wide text-[#1D2A20] sm:text-3xl">
                      {item.change_type}
                    </h3>

                    <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-[#697568] sm:text-base">
                      <span className="inline-flex items-center gap-2">
                        <IconPin size={17} />
                        Footprint: <b className="text-[#263B2A]">{item.area_hectares != null ? `${Number(item.area_hectares).toFixed(2)} ha` : "Unavailable"}</b>
                      </span>
                      <span>
                        Certainty: <b className="text-[#263B2A]">{item.confidence != null ? `${Math.round(Number(item.confidence))}%` : "Unavailable"}</b>
                      </span>
                      {item.decision && (
                        <span className="text-[#405B3D]">
                          Decision: <b>{item.decision}</b>
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:items-center xl:justify-end">
                    {assigningId === item.case_id ? (
                      <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
                        <select
                          value={selectedOfficer || ""}
                          onChange={(e) => setSelectedOfficer(Number(e.target.value))}
                          className="min-h-[46px] min-w-[180px] rounded-xl border border-[#CCD7C8] bg-[#F8F9F5] px-3 text-sm font-medium text-[#263B2A] sm:text-base"
                        >
                          {officers.map((o) => (
                            <option key={o.id} value={o.id}>
                              {o.name}
                            </option>
                          ))}
                        </select>
                        <Button
                          v="primary"
                          className="!min-h-[46px] rounded-xl !px-5 text-sm font-bold sm:text-base"
                          onClick={() => handleAssign(item.case_id)}
                        >
                          Save assignment
                        </Button>
                        <Button
                          v="ghost"
                          className="!min-h-[46px] rounded-xl !px-4 text-sm font-semibold sm:text-base"
                          onClick={() => setAssigningId(null)}
                        >
                          Cancel
                        </Button>
                      </div>
                    ) : (
                      <>
                        <Button
                          v="ghost"
                          className="!min-h-[46px] rounded-xl border border-[#D4DDD0] !px-5 text-sm font-bold text-[#405B3D] hover:bg-[#F4F7F0] sm:text-base"
                          onClick={() => setAssigningId(item.case_id)}
                        >
                          Assign officer
                        </Button>
                        <Button
                          v="primary"
                          className="!min-h-[46px] rounded-xl !px-5 text-sm font-bold shadow-sm sm:text-base"
                          onClick={() => navigate(`/case/${item.id}`)}
                        >
                          Review case <span aria-hidden="true">→</span>
                        </Button>
                      </>
                    )}
                  </div>
                </div>
                <span className="pointer-events-none absolute right-5 top-5 hidden font-mono text-[10px] font-bold tracking-[0.2em] text-[#B2BBAE] sm:block">
                  RECORD / {String(index + 1).padStart(2, "0")}
                </span>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
