import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { api, role } from "../api";
import { Button } from "../ui";
import {
  IconSatellite,
  IconFileDoc,
  IconPulse,
  TopoLinesGraphic,
} from "../icons";

export default function Admin() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [runningArea, setRunningArea] = useState<string | null>(null);
  const [runNotice, setRunNotice] = useState<string | null>(null);
  const [fetchSettings, setFetchSettings] = useState({ frequency_minutes: 60, enabled: true });
  const [acquisition, setAcquisition] = useState<any>({ manual_jobs_limit: 5, unlimited: false, officers: [] });
  const [savingLimit, setSavingLimit] = useState(false);
  const [limitInput, setLimitInput] = useState("5");
  const [savingFetch, setSavingFetch] = useState(false);
  const navigate = useNavigate();
  const currentRole = role();

  const loadDashboard = () => {
    setLoading(true);
    setError("");
    Promise.all([
      api.get("/api/admin/dashboard"),
      api.get("/api/admin/monitoring-areas"),
    ])
      .then(([dashboard, areas]) => {
        setData({
          ...dashboard.data,
          monitoring_areas: Array.isArray(areas.data)
            ? areas.data
            : dashboard.data.monitoring_areas,
        });
      })
      .catch(() => {
        setError("Could not load administrative console data.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (currentRole === "admin") {
      loadDashboard();
      api.get("/api/automatic-review").then((res) => setFetchSettings(res.data)).catch(() => {});
      api.get("/api/admin/acquisition-usage").then((res) => {
        setAcquisition(res.data);
        setLimitInput(String(res.data.manual_jobs_limit));
      }).catch(() => {});
    }
  }, [currentRole]);

  if (currentRole !== "admin") {
    return <Navigate to="/login" />;
  }

  const saveFetchSettings = async () => {
    setSavingFetch(true);
    setError("");
    try {
      await api.put("/api/automatic-review", fetchSettings);
      setRunNotice(`Automatic review is ${fetchSettings.enabled ? "enabled" : "disabled"} and checks every ${fetchSettings.frequency_minutes} minutes.`);
    } catch (err: any) {
      setError(err.response?.data?.detail || "Could not save automatic review settings.");
    } finally {
      setSavingFetch(false);
    }
  };

  const runAutomaticReview = async () => {
    setRunningArea("automatic");
    setError("");
    try {
      const res = await api.post("/api/admin/automatic-review/run");
      setRunNotice(res.data.message);
      loadDashboard();
    } catch (err: any) {
      setError(err.response?.data?.detail || "Automatic review could not be completed.");
    } finally {
      setRunningArea(null);
    }
  };

  const saveAcquisitionLimit = async () => {
    const limit = Number(limitInput);
    if (!Number.isInteger(limit) || limit < 0 || limit > 1000) {
      setError("Enter a whole number from 0 to 1000. Use 0 for unlimited.");
      return;
    }
    setSavingLimit(true);
    setError("");
    try {
      await api.put("/api/admin/acquisition-usage", { manual_jobs_limit: limit });
      const res = await api.get("/api/admin/acquisition-usage");
      setAcquisition(res.data);
      setRunNotice(limit === 0 ? "Officer manual acquisition is unlimited for today." : `Officer manual acquisition limit set to ${limit} jobs per day.`);
    } catch (err: any) {
      setError(err.response?.data?.detail || "Could not save acquisition limit.");
    } finally {
      setSavingLimit(false);
    }
  };

  return (
    <main className="page-enter mx-auto max-w-[1440px] px-5 pb-20 pt-8 sm:px-9 lg:px-16 lg:pt-12">
      {/* Editorial page heading */}
      <section className="relative mb-10 overflow-hidden border-b border-[#1D2A20]/20 pb-8">
        <TopoLinesGraphic className="pointer-events-none absolute -right-20 -top-24 w-[460px] text-[#8D9A78] opacity-[0.14]" />
        <div aria-hidden="true" className="pointer-events-none absolute -right-2 top-4 h-28 w-28 rounded-full border-[18px] border-[#D4F77A]/35 blur-[1px] sm:right-20 sm:h-40 sm:w-40" />
        <div aria-hidden="true" className="pointer-events-none absolute right-24 top-28 h-5 w-5 rounded-full bg-[#87936F]/35" />
        <div className="relative flex flex-col justify-between gap-7 lg:flex-row lg:items-end">
          <div>
            <div className="mb-5 flex items-center gap-3 font-mono text-sm uppercase tracking-[.18em] text-[#7C846F]">
              <span className="text-[#80954E]">01 /</span>
              <span className="h-px w-8 bg-[#A8AD9F]" />
              <span>Supervisory administration · Pune district</span>
            </div>
            <h1 className="font-['Oswald',sans-serif] text-[clamp(3rem,6vw,5.7rem)] font-medium uppercase leading-[.92] tracking-[-.025em] text-[#172019]">
              Monitoring <span className="text-[#87936F]">overview.</span>
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-8 text-[#687166]">
              Review land observations, satellite screening activity and field officer workloads from one place.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/admin/satellite" className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#D4F77A] px-5 text-sm font-bold uppercase tracking-[.12em] text-[#18251B] transition hover:bg-[#C4EA61]">
              <IconSatellite size={16} /> Check satellite images <span>↗</span>
            </Link>
            <Link to="/admin/cases" className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#1D2A20]/20 px-5 text-sm font-bold uppercase tracking-[.12em] text-[#263329] transition hover:bg-[#F0F2EB]">
              <IconFileDoc size={16} /> Manage cases
            </Link>
          </div>
        </div>
      </section>

      {error && (
        <div role="alert" className="mb-5 flex items-start justify-between gap-4 border-l-[3px] border-[#B94A36] bg-[#FBEFEB] px-4 py-3 text-sm text-[#8D3829]">
          <span>{error}</span>
          <button type="button" onClick={() => setError("")} className="font-mono text-sm uppercase underline">Dismiss</button>
        </div>
      )}
      {runNotice && (
        <div role="status" className="mb-5 flex items-start justify-between gap-4 border-l-[3px] border-[#78964B] bg-[#F0F3E9] px-4 py-3 text-sm text-[#34452D]">
          <span>{runNotice}</span>
          <button type="button" onClick={() => setRunNotice(null)} className="shrink-0 font-mono text-sm uppercase tracking-wider underline">Dismiss</button>
        </div>
      )}

      {loading ? (
        <div className="space-y-5 py-8" aria-label="Loading dashboard">
          <div className="h-4 w-40 animate-pulse bg-[#E6E8E0]" />
          <div className="h-24 animate-pulse bg-[#F0F2EB]" />
          <div className="h-40 animate-pulse bg-[#F0F2EB]" />
        </div>
      ) : (
        <>
          <section aria-label="Priority actions" className="mb-7 grid gap-3 sm:grid-cols-2">
            <Link to="/admin/cases" className="group flex min-h-[108px] items-center justify-between gap-4 rounded-2xl border border-[#D7B572]/45 bg-[#FFF9EC] px-5 py-4 transition hover:border-[#B88A36] hover:shadow-sm sm:px-6">
              <span>
                <span className="block text-xs font-bold uppercase tracking-[.14em] text-[#8A5D17]">Cases awaiting review</span>
                <span className="mt-1 block font-['Oswald',sans-serif] text-4xl leading-none text-[#765017] tabular-nums">{data?.cases_waiting_officer ?? data?.open_cases ?? 0}</span>
                <span className="mt-1 block text-sm text-[#77684D]">Open the officer case queue</span>
              </span>
              <IconFileDoc size={24} className="shrink-0 text-[#9A722D] transition-transform group-hover:translate-x-1" />
            </Link>
            <Link to="/admin/cases" className="group flex min-h-[108px] items-center justify-between gap-4 rounded-2xl border border-[#D9AAA0]/55 bg-[#FFF5F2] px-5 py-4 transition hover:border-[#B94A36] hover:shadow-sm sm:px-6">
              <span>
                <span className="block text-xs font-bold uppercase tracking-[.14em] text-[#963F31]">Critical priority</span>
                <span className="mt-1 block font-['Oswald',sans-serif] text-4xl leading-none text-[#8E3429] tabular-nums">{data?.critical_cases ?? 0}</span>
                <span className="mt-1 block text-sm text-[#79534D]">Review high-risk observations</span>
              </span>
              <IconPulse size={24} className="shrink-0 text-[#A94B3B] transition-transform group-hover:translate-x-1" />
            </Link>
          </section>

          {/* Operational controls */}
          <section className="mb-10 rounded-[28px] border border-[#1D2A20]/10 bg-white/75 p-6 shadow-[0_12px_40px_rgba(29,42,32,0.045)] sm:p-8">
            <div className="mb-6 flex items-end justify-between gap-4 border-b border-[#1D2A20]/15 pb-3">
              <div>
                <p className="font-mono text-sm uppercase tracking-[.16em] text-[#87936F]">Control room / 01</p>
                <h2 className="mt-1 font-['Oswald',sans-serif] text-3xl font-medium uppercase text-[#1D2A20]">Automated review schedule</h2>
              </div>
              <span className={`text-sm font-bold uppercase tracking-[.12em] ${fetchSettings.enabled ? "text-[#557A38]" : "text-[#8A6A54]"}`}>
                {fetchSettings.enabled ? "● Active" : "○ Paused"}
              </span>
            </div>
            <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
              <p className="max-w-xl text-base leading-8 text-[#687166]">
                Newest scene pairs are checked automatically. Review frequency and activation can be adjusted here.
                <span className="mt-2 block text-sm leading-6 text-[#7A8377]">This saves the preferred interval. Scheduled checks also require the background worker to be enabled on the server.</span>
              </p>
              <div className="flex flex-wrap items-end gap-3">
                <label className="text-sm font-bold uppercase tracking-wider text-[#687166]">
                  Fetch frequency
                  <select value={fetchSettings.frequency_minutes} onChange={(e) => setFetchSettings({ ...fetchSettings, frequency_minutes: Number(e.target.value) })} className="mt-2 block min-h-[42px] rounded-full border border-[#1D2A20]/20 bg-white px-4 text-sm font-medium normal-case tracking-normal text-[#1D2A20]">
                    <option value={15}>Every 15 minutes</option>
                    <option value={60}>Every hour</option>
                    <option value={360}>Every 6 hours</option>
                    <option value={1440}>Once a day</option>
                  </select>
                </label>
                <label className="flex min-h-[42px] items-center gap-2 px-2 text-sm font-semibold text-[#39463A]">
                  <input type="checkbox" checked={fetchSettings.enabled} onChange={(e) => setFetchSettings({ ...fetchSettings, enabled: e.target.checked })} />
                  Enabled
                </label>
                <Button disabled={savingFetch} onClick={saveFetchSettings} className="!min-h-[46px] !rounded-full !bg-[#1D2A20] !px-5 !text-sm !uppercase !tracking-wider !text-white">
                  {savingFetch ? "Saving..." : "Save schedule"}
                </Button>
                <Button v="ghost" disabled={runningArea === "automatic"} onClick={runAutomaticReview} className="!min-h-[46px] !rounded-full !border-[#1D2A20]/20 !px-5 !text-sm !uppercase !tracking-wider">
                  {runningArea === "automatic" ? "Reviewing..." : "Review now"}
                </Button>
              </div>
            </div>
          </section>

          <section className="mb-10 rounded-[28px] border border-[#1D2A20]/10 bg-[#F4F5EF] p-6 sm:p-8">
            <div className="mb-6 border-b border-[#1D2A20]/15 pb-3">
              <p className="font-mono text-sm uppercase tracking-[.16em] text-[#87936F]">Control room / 02</p>
              <h2 className="mt-1 font-['Oswald',sans-serif] text-3xl font-medium uppercase text-[#1D2A20]">Officer satellite credits</h2>
            </div>
            <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
              <p className="max-w-xl text-base leading-8 text-[#687166]">
                Set the daily manual acquisition allowance for officers. Administrator downloads are not limited.
              </p>
              <div className="flex flex-wrap items-end gap-3">
                <label className="text-sm font-bold uppercase tracking-wider text-[#687166]">
                  Jobs per officer / day
                  <input type="number" min="0" max="1000" value={limitInput} onChange={(e) => setLimitInput(e.target.value)} className="mt-2 block min-h-[42px] w-40 rounded-full border border-[#1D2A20]/20 bg-white px-4 text-sm font-medium text-[#1D2A20]" />
                </label>
                <Button disabled={savingLimit} onClick={saveAcquisitionLimit} className="!min-h-[46px] !rounded-full !bg-[#1D2A20] !px-5 !text-sm !uppercase !tracking-wider !text-white">
                  {savingLimit ? "Saving..." : "Save limit"}
                </Button>
              </div>
            </div>
            <p className="mt-4 text-sm text-[#687166]">Use <b className="text-[#1D2A20]">0</b> for unlimited. Current setting: <b className="text-[#1D2A20]">{acquisition.unlimited ? "Unlimited" : `${acquisition.manual_jobs_limit} jobs`}</b>.</p>
            <div className="mt-5 overflow-x-auto border-y border-[#1D2A20]/15">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead className="font-mono text-sm uppercase tracking-wider text-[#7B8176]">
                  <tr><th className="py-4 pr-4">Officer</th><th className="py-4 pr-4">Used today</th><th className="py-4 pr-4">Daily limit</th><th className="py-3">Credits remaining</th></tr>
                </thead>
                <tbody>
                  {acquisition.officers.map((officer: any) => (
                    <tr key={officer.user_id} className="border-t border-[#1D2A20]/10 text-base text-[#354136]">
                      <td className="py-4 pr-4"><b>{officer.name}</b><span className="ml-2 text-[#858A80]">{officer.email}</span></td>
                      <td className="py-4 pr-4 tabular-nums">{officer.used}</td>
                      <td className="py-4 pr-4">{officer.limit === 0 ? "Unlimited" : officer.limit}</td>
                      <td className="py-3 font-bold text-[#557A38] tabular-nums">{officer.remaining}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {acquisition.officers.length === 0 && <p className="py-4 text-sm text-[#858A80]">No officer accounts found.</p>}
            </div>
          </section>

          {/* Metrics — editorial data strip */}
          <section className="mb-14 rounded-[28px] border border-[#1D2A20]/10 bg-[#F4F5EF]/75 p-6 sm:p-8">
            <div className="mb-6 border-b border-[#1D2A20]/15 pb-3">
              <p className="font-mono text-sm uppercase tracking-[.16em] text-[#87936F]">District pulse / 03</p>
              <h2 className="mt-1 font-['Oswald',sans-serif] text-3xl font-medium uppercase text-[#1D2A20]">At a glance</h2>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="relative overflow-hidden rounded-2xl border border-[#8B9B72]/25 bg-white p-5 shadow-[0_8px_28px_rgba(29,42,32,0.04)] before:absolute before:-right-5 before:-top-5 before:h-20 before:w-20 before:rounded-full before:bg-[#D4F77A]/25">
                <span className="block text-sm font-bold uppercase tracking-[.13em] text-[#777E72]">Citizen reports</span>
                <p className="mt-2 font-['Oswald',sans-serif] text-5xl sm:text-6xl leading-none text-[#1D2A20] tabular-nums">{data?.total_reports ?? data?.petitions ?? 0}</p>
                <span className="mt-2 block text-sm text-[#858A80]">Reports received</span>
              </div>
              <div className="relative overflow-hidden rounded-2xl border border-[#C18A45]/25 bg-white p-5 shadow-[0_8px_28px_rgba(29,42,32,0.04)] before:absolute before:-right-5 before:-top-5 before:h-20 before:w-20 before:rounded-full before:bg-[#F5D9A8]/35">
                <span className="block text-sm font-bold uppercase tracking-[.13em] text-[#947044]">Awaiting action</span>
                <p className="mt-2 font-['Oswald',sans-serif] text-5xl sm:text-6xl leading-none text-[#A76319] tabular-nums">{data?.cases_waiting_officer ?? data?.open_cases ?? 0}</p>
                <span className="mt-2 block text-sm text-[#858A80]">Pending field decision</span>
              </div>
              <div className="relative overflow-hidden rounded-2xl border border-[#B94A36]/25 bg-white p-5 shadow-[0_8px_28px_rgba(29,42,32,0.04)] before:absolute before:-right-5 before:-top-5 before:h-20 before:w-20 before:rounded-full before:bg-[#F3C5B9]/35">
                <span className="block text-sm font-bold uppercase tracking-[.13em] text-[#A24B39]">Critical incidents</span>
                <p className="mt-2 font-['Oswald',sans-serif] text-5xl sm:text-6xl leading-none text-[#A43E2B] tabular-nums">{data?.critical_cases ?? 0}</p>
                <span className="mt-2 block text-sm text-[#858A80]">High-priority review</span>
              </div>
              <div className="relative overflow-hidden rounded-2xl border border-[#536B86]/25 bg-white p-5 shadow-[0_8px_28px_rgba(29,42,32,0.04)] before:absolute before:-right-5 before:-top-5 before:h-20 before:w-20 before:rounded-full before:bg-[#C9D8E6]/40">
                <span className="block text-sm font-bold uppercase tracking-[.13em] text-[#65778B]">Study areas</span>
                <p className="mt-2 font-['Oswald',sans-serif] text-5xl sm:text-6xl leading-none text-[#3D536C] tabular-nums">{data?.satellite_areas_added ?? 0}</p>
                <span className="mt-2 block text-sm text-[#858A80]">Monitored boundaries</span>
              </div>
            </div>
          </section>

          {/* Monitoring areas */}
          <section className="mb-14 rounded-[28px] border border-[#1D2A20]/10 bg-[#F4F5EF]/75 p-6 sm:p-8">
            <div className="mb-6 flex flex-col justify-between gap-3 border-b border-[#1D2A20]/15 pb-3 sm:flex-row sm:items-end">
              <div>
                <p className="font-mono text-sm uppercase tracking-[.16em] text-[#87936F]">Observation register / 04</p>
                <h2 className="mt-1 font-['Oswald',sans-serif] text-3xl font-medium uppercase text-[#1D2A20]">Active observation boundaries</h2>
                <p className="mt-2 max-w-xl text-sm leading-6 text-[#687166]">Select an area to trigger on-demand change verification against recent Sentinel passes.</p>
              </div>
              <Link to="/admin/areas" className="shrink-0 text-sm font-bold uppercase tracking-wider text-[#557A38] underline underline-offset-4">Manage boundaries ↗</Link>
            </div>
            <div className="divide-y divide-[#1D2A20]/15 border-y border-[#1D2A20]/15">
              {(data?.monitoring_areas || []).map((area: any, index: number) => {
                const isChange = area.status === "Change Found";
                return (
                  <article key={area.name} className="my-3 grid gap-5 rounded-2xl border border-[#1D2A20]/10 bg-white px-5 py-6 shadow-[0_8px_28px_rgba(29,42,32,0.035)] transition hover:-translate-y-0.5 hover:shadow-[0_14px_34px_rgba(29,42,32,0.07)] sm:px-7 lg:grid-cols-[1fr_auto] lg:items-center">
                    <div>
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="font-mono text-sm text-[#92978C]">0{index + 1}</span>
                        <h3 className="font-['Oswald',sans-serif] text-xl font-medium uppercase text-[#202A21]">{area.name}</h3>
                        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-sm font-bold uppercase tracking-wider ${
                          isChange ? "bg-[#FBE8E5] text-[#9C3C24]" : area.status === "Needs Check" ? "bg-[#FBF2E3] text-[#8A5314]" : "bg-[#EAF3EC] text-[#315E3E]"
                        }`}>
                          <span className="h-1.5 w-1.5 rounded-full bg-current" />{area.status}
                        </span>
                      </div>
                      <p className="mt-2 pl-7 text-sm text-[#858A80]">
                        Last pass: <b className="font-medium text-[#4A554A]">{area.last_checked}</b> <span className="mx-1">·</span> Registered incidents: <b className="font-medium text-[#4A554A]">{area.alerts ?? area.cases_count ?? 0}</b>
                      </p>
                      {area.recent_incidents?.length > 0 && (
                        <div className="ml-7 mt-4 border-l border-[#1D2A20]/15 pl-4">
                          <p className="font-mono text-sm uppercase tracking-wider text-[#7D896A]">Latest incidents</p>
                          <div className="mt-2 space-y-2">
                            {area.recent_incidents.slice(0, 3).map((incident: any) => (
                              <div key={incident.detection_id} className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#747B70]">
                                <span className="font-semibold text-[#344136]">#{incident.detection_id} {incident.change_type}</span>
                                <span className="font-mono text-sm">{incident.created_at ? new Date(incident.created_at).toLocaleString() : "Time unavailable"}</span>
                                {incident.case_id && <Link to={`/case/${incident.case_id}`} className="font-bold text-[#557A38] underline underline-offset-2">Review case</Link>}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 pl-7 lg:pl-0">
                      <Button v={isChange ? "primary" : "ghost"} className="!min-h-[46px] !rounded-full !px-4 !text-sm !uppercase !tracking-wider" onClick={() => navigate("/admin/areas")}>
                        <IconPulse size={14} /><span>Open grid analysis</span>
                      </Button>
                      <Button v="ghost" className="!min-h-[46px] !rounded-full !px-4 !text-sm !uppercase !tracking-wider" onClick={() => navigate("/admin/satellite")}>
                        Upload imagery
                      </Button>
                    </div>
                  </article>
                );
              })}
            </div>
            {data?.monitoring_areas?.length === 0 && (
              <p className="mt-4 rounded-xl border border-dashed border-[#C9D5C6] bg-white/70 px-4 py-5 text-sm leading-6 text-[#687166]">No monitoring boundaries are registered yet. Add or inspect PMC/PCMC grids in <Link to="/admin/areas" className="font-bold text-[#405B3D] underline underline-offset-2">Monitoring areas</Link>.</p>
            )}
          </section>

          {/* Satellite workflow note */}
          <section className="relative overflow-hidden rounded-[30px] bg-[#202B22] px-6 py-8 text-[#F8F8F2] shadow-[0_18px_50px_rgba(29,42,32,0.16)] sm:px-10 sm:py-10">
            <TopoLinesGraphic className="pointer-events-none absolute -right-16 -top-20 w-[380px] text-white opacity-[.15]" />
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-16 right-24 h-44 w-44 rounded-full border-[22px] border-[#D4F77A]/10" />
            <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
              <div className="flex items-start gap-4">
                <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#D4F77A] text-[#1D2A20]"><IconSatellite size={21} /></div>
                <div>
                  <p className="font-mono text-sm uppercase tracking-[.16em] text-[#D4F77A]">Satellite workflow</p>
                  <h3 className="mt-1 font-['Oswald',sans-serif] text-2xl font-medium uppercase">Three steps to a change review.</h3>
                  <p className="mt-2 max-w-xl text-sm leading-6 text-white/65">1. Select area → 2. Upload / verify optical bands → 3. Run automated spectral comparison.</p>
                </div>
              </div>
              <Link to="/admin/satellite" className="inline-flex min-h-[42px] shrink-0 items-center justify-center rounded-full bg-[#D4F77A] px-5 text-sm font-bold uppercase tracking-wider text-[#1D2A20] transition hover:bg-[#C4EA61]">Open 3-click tool ↗</Link>
            </div>
          </section>
        </>
      )}
    </main>
  );
}
