import { useEffect, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { api, API, download, role } from "../api";
import MapView, { Legend } from "../MapView";
import {
  Button,
  FormField,
  FileUploader,
  PlainLanguageAiCard,
  AttentionBadge,
  StatusBadge,
  SkeletonLoader,
  Disclaimer,
} from "../ui";
import {
  IconShieldCheck,
  IconSatellite,
  IconMapSheet,
  IconFileDoc,
  IconPin,
  IconGovPillar,
} from "../icons";

const OFFICER_DECISIONS = [
  "Legal / Permitted",
  "Potential Violation",
  "False Alarm",
  "Need More Checking",
];

export default function CaseDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const currentRole = role();

  const [detection, setDetection] = useState<any>(null);
  const [officerCase, setOfficerCase] = useState<any>(null);
  const [scenes, setScenes] = useState<any[]>([]);
  const [view, setView] = useState("after"); // 'before' | 'after'
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [decision, setDecision] = useState(OFFICER_DECISIONS[1]); // 'Potential Violation'
  const [remarks, setRemarks] = useState("");
  const [permitReference, setPermitReference] = useState("");
  const [fieldPhoto, setFieldPhoto] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [decisionSubmitted, setDecisionSubmitted] = useState(false);

  useEffect(() => {
    setLoading(true);
    setError("");

    Promise.allSettled([
      api.get(`/api/change-detections/${id}`),
      api.get("/api/officer/cases"),
      api.get("/api/scenes"),
    ])
      .then(([detRes, caseRes, sceneRes]) => {
        if (detRes.status === "fulfilled") {
          setDetection(detRes.value.data);
        } else {
          setError("Could not load case observation.");
        }

        if (caseRes.status === "fulfilled" && Array.isArray(caseRes.value.data)) {
          const matched = caseRes.value.data.find(
            (c: any) => String(c.id) === String(id) || String(c.case_id) === String(id)
          );
          if (matched) {
            setOfficerCase(matched);
            if (matched.decision) {
              setDecision(matched.decision);
              setRemarks(matched.remarks || "");
              setPermitReference(matched.permit_reference || "");
            }
          }
        }

        if (sceneRes.status === "fulfilled") {
          setScenes(Array.isArray(sceneRes.value.data) ? sceneRes.value.data : []);
        }
      })
      .finally(() => setLoading(false));
  }, [id]);

  const handleSubmitDecision = async () => {
    if (!remarks.trim()) {
      setError("Please add an officer verification remark before submitting.");
      return;
    }
    if (!officerCase?.case_id) {
      setError("Associated case identifier missing.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      await api.patch(`/api/officer/cases/${officerCase.case_id}/decision`, {
        decision,
        remarks: remarks.trim(),
        permit_reference: permitReference.trim(),
      });

      if (fieldPhoto) {
        try {
          const fd = new FormData();
          fd.append("f", fieldPhoto);
          await api.post(`/api/officer/cases/${officerCase.case_id}/field-report`, fd);
        } catch {
          // non-blocking
        }
      }

      setDecisionSubmitted(true);
      const updated = await api.get(`/api/officer/cases/${officerCase.case_id}`);
      setOfficerCase(updated.data);
    } catch (err: any) {
      setError(err.response?.data?.detail || "Could not record decision. Please retry.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-8">
        <SkeletonLoader />
      </main>
    );
  }

  if (!detection) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-12 text-center">
        <p className="text-base font-bold text-red">Case #{id} could not be located in register.</p>
        <Link to="/officer" className="mt-4 inline-block text-xs font-bold text-g2 underline">
          Return to Officer Cases
        </Link>
      </main>
    );
  }

  const linkedSceneId = detection.satellite_observations?.[view]?.id;
  const scene = scenes.find((item) => item.id === linkedSceneId);
  const petition = officerCase?.petition;

  return (
    <main className="page-enter mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-9 lg:px-8">
      {/* Case identity and official status */}
      <header className="mb-7 border-b border-[#D7DED2] pb-6 sm:mb-9 sm:pb-7">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <Link
              to={currentRole === "officer" || currentRole === "admin" ? "/officer" : "/map"}
              className="font-semibold text-[#526B4E] underline-offset-4 hover:underline"
            >
              ← {currentRole === "officer" || currentRole === "admin" ? "Officer queue" : "Observation map"}
            </Link>
            <span className="text-[#A0A99A]">/</span>
            <span className="font-mono text-sm font-bold tracking-wide text-[#263B2A]">
              CASE-{officerCase?.case_id || detection.id}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <AttentionBadge level={detection.risk_level} />
            <StatusBadge status={officerCase?.case_status || detection.status} />
            {officerCase?.case_id && (
              <Button
                v="ghost"
                className="!min-h-[42px] gap-2 rounded-lg border border-[#CCD7C8] bg-white !px-4 text-sm font-semibold text-[#263B2A]"
                onClick={() =>
                  download(`/api/reports/${officerCase.case_id}/pdf`, `case_${officerCase.case_id}.pdf`)
                }
              >
                <IconFileDoc size={16} />
                Audit PDF
              </Button>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-[#71806B]">
              <IconGovPillar size={16} />
              Official case record
            </p>
            <h1 className="font-['Oswald',sans-serif] text-3xl font-semibold uppercase leading-tight tracking-wide text-[#1D2A20] sm:text-4xl lg:text-5xl">
              Case review & determination
            </h1>
            <p className="mt-2 max-w-3xl text-base leading-7 text-[#657064]">
              Review satellite evidence, examine the citizen submission and record an authorised field determination.
            </p>
          </div>
          <div className="hidden shrink-0 border-l-2 border-[#D4F77A] pl-4 text-right lg:block">
            <p className="text-xs font-bold uppercase tracking-wider text-[#7B8676]">Record reference</p>
            <p className="mt-1 font-mono text-lg font-bold text-[#263B2A]">BR / {officerCase?.case_id || detection.id}</p>
          </div>
        </div>
      </header>

      {error && (
        <div role="alert" className="mb-5 rounded-lg border border-[#D8B7A9] bg-[#FBF3EF] px-5 py-4 text-sm font-medium leading-6 text-[#8A3F2E]">
          {error}
        </div>
      )}

      {decisionSubmitted && (
        <div className="mb-6 flex flex-col justify-between gap-3 rounded-lg border border-[#B8CCB1] bg-[#F0F5ED] px-5 py-4 text-[#29452D] sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <span className="mt-0.5"><IconShieldCheck size={20} /></span>
            <div>
              <p className="text-base font-bold">Official determination recorded</p>
              <p className="mt-1 text-sm leading-6">
                Outcome: <b>{decision}</b>. Citizen tracking status has been updated in the register.
              </p>
            </div>
          </div>
          <Button
            v="ghost"
            className="!min-h-[40px] self-start rounded-lg border border-[#B8CCB1] !px-4 text-sm font-semibold sm:self-auto"
            onClick={() => setDecisionSubmitted(false)}
          >
            Close
          </Button>
        </div>
      )}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(360px,0.8fr)]">
        {/* Evidence and AI assessment */}
        <section className="min-w-0 space-y-6">
          <div className="overflow-hidden rounded-xl border border-[#D4DDD0] bg-white shadow-[0_3px_12px_rgba(29,42,32,0.045)]">
            <div className="flex flex-col gap-3 border-b border-[#E0E5DC] bg-[#F5F6F1] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E7EDE2] text-[#405B3D]">
                  <IconSatellite size={19} />
                </span>
                <div>
                  <h2 className="text-base font-bold text-[#263B2A] sm:text-lg">Satellite observation</h2>
                  <p className="text-sm text-[#778273]">Remote sensing image comparison</p>
                </div>
              </div>
              <div className="flex w-full gap-1 rounded-lg border border-[#D5DDD0] bg-white p-1 sm:w-auto">
                <Button
                  v={view === "before" ? "primary" : "ghost"}
                  className="min-h-[40px] flex-1 rounded-md !px-4 text-sm font-semibold sm:flex-none"
                  aria-pressed={view === "before"}
                  onClick={() => setView("before")}
                >
                  Baseline
                </Button>
                <Button
                  v={view === "after" ? "primary" : "ghost"}
                  className="min-h-[40px] flex-1 rounded-md !px-4 text-sm font-semibold sm:flex-none"
                  aria-pressed={view === "after"}
                  onClick={() => setView("after")}
                >
                  Recent pass
                </Button>
              </div>
            </div>

            <div className="relative h-[320px] bg-[#E8ECE4] sm:h-[430px]">
              <MapView
                dets={[detection]}
                selected={detection.id}
                overlay={scene ? { url: API + scene.preview, bounds: scene.bounds } : undefined}
              />
              <div className="absolute bottom-3 left-3 z-[500] rounded-md border border-[#D6DED2] bg-white/95 px-3 py-2 text-sm font-semibold text-[#344A35] shadow-sm">
                Optical frame: <span className="capitalize">{view}</span> · Detection boundary highlighted
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E0E5DC] bg-[#F8F9F6] px-5 py-3">
              <Legend />
              {!scene && <span className="text-xs font-medium text-[#7A6854]" role="status">No scene preview is linked to this record.</span>}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E0E5DC] bg-white px-5 py-3 text-sm text-[#788274]">
              <span>{scene ? `Scene: ${scene.scene_date} · ${scene.source || scene.sensor || "Satellite observation"}` : "No linked satellite scene preview is available for this case."}</span>
              <span className="font-mono text-xs font-semibold uppercase tracking-wide">Geospatial review</span>
            </div>
          </div>

          <div className="rounded-xl border border-[#D4DDD0] bg-white p-5 shadow-[0_3px_12px_rgba(29,42,32,0.04)] sm:p-6">
            <div className="mb-4 flex items-center gap-3 border-b border-[#E3E8DF] pb-4">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EEF2E9] text-[#526B4E]">
                <IconShieldCheck size={18} />
              </span>
              <div>
                <h2 className="text-base font-bold text-[#263B2A] sm:text-lg">Automated assessment</h2>
                <p className="text-sm text-[#788274]">AI-generated observation summary</p>
              </div>
            </div>
            <PlainLanguageAiCard detection={detection} />
          </div>
        </section>

        {/* Citizen evidence and official determination */}
        <aside className="min-w-0 space-y-6">
          <section className="rounded-xl border border-[#D4DDD0] bg-white p-5 shadow-[0_3px_12px_rgba(29,42,32,0.04)] sm:p-6">
            <div className="mb-5 flex items-center justify-between gap-3 border-b border-[#E3E8DF] pb-4">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EEF2E9] text-[#526B4E]">
                  <IconPin size={18} />
                </span>
                <div>
                  <h2 className="text-base font-bold text-[#263B2A] sm:text-lg">Citizen observation</h2>
                  <p className="text-sm text-[#788274]">Submitted ground information</p>
                </div>
              </div>
              {petition?.code && (
                <span className="rounded-md border border-[#DCE3D8] bg-[#F7F8F4] px-2.5 py-1.5 font-mono text-xs font-bold text-[#657064]">
                  {petition.code}
                </span>
              )}
            </div>

            {petition ? (
              <div className="space-y-5">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#7A8676]">Reported disturbance</p>
                  <p className="mt-1 text-base font-semibold text-[#263B2A]">{petition.category}</p>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#7A8676]">Citizen description</p>
                  <p className="mt-2 rounded-lg border-l-4 border-[#A7B69A] bg-[#F6F7F3] px-4 py-3 text-sm leading-7 text-[#39483A]">
                    {petition.description}
                  </p>
                </div>
                {petition.village_city && (
                  <div className="border-t border-[#E3E8DF] pt-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#7A8676]">Location</p>
                    <p className="mt-1 text-sm font-semibold text-[#344A35]">{petition.village_city}, {petition.district}</p>
                  </div>
                )}
                {petition.photo_url && (
                  <div className="border-t border-[#E3E8DF] pt-4">
                    <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#7A8676]">Citizen field photograph</p>
                    <a
                      href={petition.photo_url}
                      target="_blank"
                      rel="noreferrer"
                      className="group relative block overflow-hidden rounded-lg border border-[#D8E0D4]"
                    >
                      <img
                        src={petition.photo_url}
                        alt="Citizen ground evidence"
                        className="h-48 w-full object-cover transition duration-200 group-hover:brightness-95"
                      />
                      <span className="absolute bottom-2 right-2 rounded bg-[#1D2A20]/90 px-3 py-1.5 text-xs font-semibold text-white">
                        Open photograph ↗
                      </span>
                    </a>
                  </div>
                )}
              </div>
            ) : (
              <p className="rounded-lg bg-[#F6F7F3] px-4 py-4 text-sm leading-6 text-[#697568]">
                Automated detection record. No citizen complaint is directly attached to this boundary.
              </p>
            )}
          </section>

          <section className="overflow-hidden rounded-xl border border-[#C9D5C6] bg-white shadow-[0_4px_16px_rgba(29,42,32,0.055)]">
            <div className="border-b border-[#DCE4D8] border-t-4 border-t-[#405B3D] bg-[#F5F7F2] px-5 py-5 sm:px-6">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#E5ECE0] text-[#405B3D]">
                  <IconShieldCheck size={20} />
                </span>
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#61765B]">Authorised officer action</p>
                  <h2 className="mt-1 text-xl font-bold text-[#1D2A20]">Record determination</h2>
                </div>
              </div>
            </div>

            <div className="space-y-5 p-5 sm:p-6">
              <div>
                <label className="mb-3 block text-sm font-bold text-[#263B2A]">
                  Official case outcome
                </label>
                <div role="group" aria-label="Official case outcome" className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {OFFICER_DECISIONS.map((d) => {
                    const isSelected = decision === d;
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setDecision(d)}
                        aria-pressed={isSelected}
                        className={`flex min-h-[48px] items-center justify-between gap-2 rounded-lg border px-3 py-3 text-left text-sm font-semibold transition ${
                          isSelected
                            ? "border-[#526B4E] bg-[#EEF3E9] text-[#29452D] ring-1 ring-[#526B4E]/30"
                            : "border-[#D9E1D5] bg-white text-[#657064] hover:border-[#9EAF96] hover:bg-[#F8F9F6]"
                        }`}
                      >
                        <span>{d}</span>
                        {isSelected && <IconShieldCheck size={17} />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {decision === "Legal / Permitted" && (
                <FormField label="Permit or record reference (mandatory)" hint="Enter the permit number or official record used to support this decision.">
                  <input
                    required
                    value={permitReference}
                    onChange={(event) => setPermitReference(event.target.value)}
                    placeholder="e.g. Permit number or file reference"
                    className="w-full rounded-lg border border-[#CDD8C9] bg-white px-3 py-3 text-sm text-[#263B2A] placeholder:text-[#9AA397] focus:border-[#718A68] focus:outline-none focus:ring-2 focus:ring-[#D4F77A]/40"
                  />
                </FormField>
              )}

              <FormField
                label="Officer inspection remark (mandatory)"
                hint="Record ground findings, permit status or recommended next steps. This remark is published on the citizen dossier."
              >
                <textarea
                  rows={5}
                  required
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Enter the site inspection findings, relevant permit details and recommended action..."
                  className="w-full rounded-lg border border-[#CDD8C9] bg-white px-3 py-3 text-sm leading-6 text-[#263B2A] placeholder:text-[#9AA397] focus:border-[#718A68] focus:outline-none focus:ring-2 focus:ring-[#D4F77A]/40"
                />
              </FormField>

              <div className="border-t border-[#E3E8DF] pt-5">
                <FileUploader
                  onFile={setFieldPhoto}
                  label="Field inspection photograph (optional)"
                  hint="Attach a photograph captured during the officer's site inspection."
                />
                {fieldPhoto && (
                  <p className="mt-3 rounded-md bg-[#F0F5ED] px-3 py-2 text-sm font-semibold text-[#405B3D]">
                    Selected file: {fieldPhoto.name}
                  </p>
                )}
              </div>

              <div className="border-t border-[#E3E8DF] pt-5">
                <Button
                  v="primary"
                  className="w-full !min-h-[50px] rounded-lg text-base font-bold"
                  disabled={saving || !remarks.trim() || (decision === "Legal / Permitted" && !permitReference.trim())}
                  onClick={handleSubmitDecision}
                >
                  {saving ? "Recording determination…" : "Submit official decision"}
                </Button>
                <p className="mt-3 text-center text-xs leading-5 text-[#7B8676]">
                  Please verify the evidence and remarks before submitting this official record.
                </p>
              </div>
            </div>
          </section>
        </aside>
      </div>
    </main>
  );
}
