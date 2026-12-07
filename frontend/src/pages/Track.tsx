import { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api, download } from "../api";
import { Button, FormField, StatusBadge, Timeline, Disclaimer } from "../ui";
import {
  IconSearch,
  IconFileDoc,
  IconGovPillar,
  IconShieldCheck,
} from "../icons";

export default function Track() {
  const [searchParams] = useSearchParams();
  const [code, setCode] = useState(searchParams.get("code") || "");
  const [mobile, setMobile] = useState(
    searchParams.get("mobile") || localStorage.getItem("last_mobile") || ""
  );
  const [petition, setPetition] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleTrack = async (targetCode?: string, targetMobile?: string) => {
    const c = (targetCode || code).trim();
    const m = (targetMobile || mobile).trim();

    if (!c || !m) {
      setError("Please enter both Petition ID and registered mobile number.");
      return;
    }

    setLoading(true);
    setError("");
    setPetition(null);

    try {
      const res = await api.get(`/api/petitions/track/${encodeURIComponent(c)}`, {
        params: { mobile: m },
      });
      setPetition(res.data);
      localStorage.setItem("last_mobile", m);
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
          "No record found matching this Petition reference and mobile number. Please check your submission confirmation."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const paramCode = searchParams.get("code");
    const paramMobile = searchParams.get("mobile");
    if (paramCode && paramMobile) {
      setCode(paramCode);
      setMobile(paramMobile);
      handleTrack(paramCode, paramMobile);
    }
  }, [searchParams]);

  const getTimelineStep = (status: string) => {
    const s = (status || "").toLowerCase();
    if (s.includes("closed")) return 4;
    if (s.includes("legal") || s.includes("violation") || s.includes("decision") || s.includes("alarm"))
      return 3;
    if (s.includes("officer") || s.includes("verification") || s.includes("field")) return 2;
    if (s.includes("review") || s.includes("ai")) return 1;
    return 0;
  };

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <header className="mb-6 flex flex-col justify-between gap-3 border-b border-[#DCE3DA] pb-5 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#657A62]">BhuRakshak / Petition services</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#203B2B]">Track petition status</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#68746B]">Check the recorded progress of a submitted observation using its petition reference and registered mobile number.</p>
        </div>
        <span className="border-l-2 border-[#B78B35] bg-[#F8F5EC] px-3 py-2 text-xs text-[#66552E]">Petition audit trail</span>
      </header>

      <section className="mb-7 border border-[#DCE3DA] bg-white p-5 sm:p-6">
        <div className="mb-5">
          <p className="font-mono text-[11px] tracking-widest text-[#657A62]">RECORD LOOKUP</p>
          <h2 className="mt-1 text-lg font-semibold text-[#203B2B]">Enter petition details</h2>
          <p className="mt-1 text-sm leading-5 text-[#68746B]">Both fields are required to verify the record.</p>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleTrack();
          }}
          className="space-y-4"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Petition reference ID">
              <input
                type="text"
                required
                placeholder="e.g. PET-2025-00001"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full font-mono text-sm uppercase"
              />
            </FormField>
            <FormField label="Registered contact number">
              <input
                type="tel"
                inputMode="tel"
                required
                placeholder="10-digit mobile number"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                className="w-full font-mono text-sm"
              />
            </FormField>
          </div>

          {error && (
            <div className="flex items-start justify-between gap-3 border border-[#E4C4BE] bg-[#FBF3F1] px-3.5 py-3 text-sm text-[#963F32]" role="alert">
              <span>{error}</span>
              <button type="button" onClick={() => setError("")} className="shrink-0 font-semibold underline underline-offset-2">Dismiss</button>
            </div>
          )}

          <div className="flex flex-col-reverse justify-between gap-3 border-t border-[#E7EBE5] pt-4 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={() => {
                setCode("PET-2025-00001");
                setMobile("9000000001");
                handleTrack("PET-2025-00001", "9000000001");
              }}
              className="min-h-[40px] text-left text-xs font-semibold text-[#31583D] underline-offset-2 hover:underline"
            >
              Use demo petition record
            </button>
            <Button
              type="submit"
              className="!min-h-[44px] w-full px-6 text-sm font-semibold sm:w-auto"
              disabled={loading || !code.trim() || !mobile.trim()}
            >
              <IconSearch size={16} />
              <span>{loading ? "Searching register…" : "Verify petition status"}</span>
            </Button>
          </div>
        </form>
      </section>

      {petition && (
        <section className="space-y-5 border border-[#DCE3DA] bg-white p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-3 border-b border-[#DCE3DA] pb-4 sm:flex-row sm:items-start">
            <div>
              <p className="font-mono text-[11px] tracking-widest text-[#657A62]">OFFICIAL CASE RECORD</p>
              <h2 className="mt-1 break-all font-mono text-2xl font-semibold text-[#203B2B]">{petition.petition_id}</h2>
              <p className="mt-1 text-sm text-[#68746B]">{petition.village_city}, {petition.district} · {petition.category}</p>
            </div>
            <div className="sm:text-right">
              <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-[#68746B]">Recorded status</span>
              <StatusBadge status={petition.status} />
            </div>
          </div>

          <div>
            <p className="mb-3 font-mono text-[11px] tracking-widest text-[#657A62]">REVIEW PROGRESS</p>
            <div className="border border-[#DCE3DA] bg-[#F7F8F5] p-4 sm:p-5">
              <Timeline
                steps={[
                  "Submitted",
                  "Under Review",
                  "With Officer",
                  "Decision Received",
                  "Closed",
                ]}
                currentStep={getTimelineStep(petition.status)}
              />
            </div>
          </div>

          <div className="border-l-4 border-l-[#31583D] bg-[#F1F6F0] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#31583D]">
              <IconShieldCheck size={15} />
              Officer verification remark
            </div>
            <p className="mt-2 text-sm leading-6 text-[#294733]">"{petition.response}"</p>
            {petition.officer_decision && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#C9D8C7] pt-3 text-sm">
                <span className="font-semibold text-[#31583D]">Official determination</span>
                <span className="border border-[#C9D8C7] bg-white px-3 py-1 font-semibold text-[#203B2B]">{petition.officer_decision}</span>
              </div>
            )}
          </div>

          <div className="border border-[#DCE3DA] bg-[#F7F8F5] p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#536257]">Citizen-submitted observation</p>
            <p className="mt-2 border border-[#E0E6DE] bg-white p-3 text-sm leading-6 text-[#536257]">"{petition.description}"</p>
            {petition.photo_url && (
              <div className="mt-4">
                <span className="mb-2 block text-xs font-semibold text-[#68746B]">Submitted photograph</span>
                <img src={petition.photo_url} alt="Citizen observation photo" className="max-h-72 w-auto border border-[#DCE3DA] object-contain" />
              </div>
            )}
          </div>

          <div className="flex flex-col justify-between gap-3 border-t border-[#DCE3DA] pt-4 text-xs sm:flex-row sm:items-center">
            <span className="text-[#68746B]">Last updated: <b className="font-semibold text-[#203B2B]">{petition.updated ? new Date(petition.updated).toLocaleDateString() : "Today"}</b></span>
            <div className="flex flex-wrap gap-2">
              {petition.case_id && (
                <Button
                  v="ghost"
                  className="!min-h-[40px] text-xs font-semibold"
                  onClick={() => download(`/api/reports/${petition.case_id}/pdf`, `case_${petition.case_id}.pdf`)}
                >
                  <IconFileDoc size={15} />
                  <span>Download audit PDF</span>
                </Button>
              )}
              <Link
                to="/official-links"
                className="inline-flex min-h-[40px] items-center gap-2 border border-[#CBD5CA] bg-[#F7F8F5] px-3 text-xs font-semibold text-[#31583D] hover:bg-white"
              >
                <IconGovPillar size={15} />
                <span>Department portals</span>
              </Link>
            </div>
          </div>
          <Disclaimer />
        </section>
      )}

      <div className="mt-7 text-center">
        <Link to="/report" className="text-sm font-semibold text-[#31583D] underline-offset-2 hover:underline">
          + File another observation report
        </Link>
      </div>
    </main>
  );
}
