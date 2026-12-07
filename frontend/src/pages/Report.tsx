import { useState, useMemo, useEffect } from "react";

import { Link } from "react-router-dom";

import { api, PROBLEM_CATEGORIES } from "../api";

import MapView from "../MapView";

import { Button, FormField, FileUploader, Timeline } from "../ui";

import {

  IconCanopy,

  IconStrata,

  IconBoundary,

  IconStructure,

  IconRiver,

  IconLeaf,


  IconGps,

  IconShieldCheck,

  IconSearch,


} from "../icons";



// Helper to render correct SVG icon by iconType

function renderCategoryIcon(iconType: string, isSelected: boolean) {

  const props = {

    size: 24,

    className: isSelected ? "text-g1" : "text-[#4A5950]",

  };

  switch (iconType) {

    case "canopy":

      return <IconCanopy {...props} />;

    case "strata":

      return <IconStrata {...props} />;

    case "boundary":

      return <IconBoundary {...props} />;

    case "structure":

      return <IconStructure {...props} />;

    case "river":

      return <IconRiver {...props} />;

    default:

      return <IconLeaf {...props} />;

  }

}



export default function Report() {


  const [step, setStep] = useState(0); // 0: Location, 1: Problem, 2: Submit

  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null);

  const [locText, setLocText] = useState("No location selected yet. Tap map or use GPS.");

  const [locating, setLocating] = useState(false);

  const [villageCity, setVillageCity] = useState("Pune");

  const [district, setDistrict] = useState("Pune");



  const [category, setCategory] = useState(PROBLEM_CATEGORIES[0].id);

  const [description, setDescription] = useState("");

  const [noticedDate, setNoticedDate] = useState("");

  const [photo, setPhoto] = useState<File | null>(null);



  const [mobile, setMobile] = useState("");

  const [isAnonymous, setIsAnonymous] = useState(false);

  const [consentGiven, setConsentGiven] = useState(false);



  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState("");

  const [result, setResult] = useState<{ petition_code: string; status: string } | null>(null);



  const photoPreview = useMemo(() => (photo ? URL.createObjectURL(photo) : ""), [photo]);

  useEffect(() => () => { if (photoPreview) URL.revokeObjectURL(photoPreview); }, [photoPreview]);



  useEffect(() => {

    if (!pin) {

      setPin({ lat: 18.5525, lng: 73.855 });

      setLocText("Location coordinates: 18.5525°N, 73.8550°E (Pune)");

    }

  }, []);



  const handleMapPick = (latlng: { lat: number; lng: number }) => {

    setPin(latlng);

    setLocText(`Pin set: ${latlng.lat.toFixed(4)}°N, ${latlng.lng.toFixed(4)}°E (${villageCity || "Pune"})`);

  };



  const useMyLocation = () => {

    if (!navigator.geolocation) {

      setError("Geolocation is not supported by your browser.");

      return;

    }

    setLocating(true);

    setError("");

    navigator.geolocation.getCurrentPosition(

      (pos) => {

        setLocating(false);

        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };

        setPin(coords);

        setLocText(`GPS lock: ${coords.lat.toFixed(4)}°N, ${coords.lng.toFixed(4)}°E`);

      },

      () => {

        setLocating(false);

        setError("Could not retrieve GPS coordinates. Please tap your location directly on the map.");

      },

      { timeout: 10000 }

    );

  };



  const validMobile = /^[0-9+\\-\s()]{10,15}$/.test(mobile.trim());

  const canContinueStep0 = Boolean(pin);

  const canContinueStep1 = description.trim().length >= 5;

  const canSubmit = validMobile && consentGiven;



  const handleSubmit = async () => {

    if (!pin) {

      setError("Please select a location on the map.");

      return;

    }

    if (!validMobile) {

      setError("Please enter a valid 10-digit mobile number for tracking.");

      return;

    }

    if (!consentGiven) {

      setError("Please confirm your acknowledgment to submit.");

      return;

    }



    setSubmitting(true);

    setError("");

    try {

      const payload = {

        latitude: pin.lat,

        longitude: pin.lng,

        village_city: villageCity.trim() || "Pune",

        district: district.trim() || "Pune",

        category,

        description: description.trim() + (noticedDate ? ` (Date noticed: ${noticedDate})` : ""),

        mobile: mobile.trim(),

        is_anonymous: isAnonymous,

        consent_given: true,

      };



      const res = await api.post("/api/petitions", payload);

      setResult(res.data);



      const savedReports = JSON.parse(localStorage.getItem("my_reports") || "[]");

      savedReports.unshift({

        code: res.data.petition_code,

        category,

        mobile: mobile.trim(),

        date: new Date().toISOString(),

      });

      localStorage.setItem("my_reports", JSON.stringify(savedReports));

      localStorage.setItem("last_mobile", mobile.trim());



      if (photo) {

        try {

          const fd = new FormData();

          fd.append("f", photo);

          await api.post(`/api/petitions/${res.data.petition_code}/documents?mobile=${encodeURIComponent(mobile.trim())}`, fd);

        } catch {

          // non-blocking

        }

      }

    } catch (err: any) {

      setError(err.response?.data?.detail || "Could not submit your report. Please check connection and retry.");

    } finally {

      setSubmitting(false);

    }

  };

// SUCCESS / RECEIPT SCREEN
  if (result) {
    return (
      <main className="page-enter mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="border border-[#D8DCCF] bg-white">
          <div className="border-b border-[#D8DCCF] bg-[#F5F7F2] px-5 py-6 text-center sm:px-8">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center border border-[#B8CBB4] bg-white text-[#526B50]">
              <IconShieldCheck size={27} />
            </div>
            <p className="text-[10px] font-bold uppercase tracking-[0.19em] text-[#526B50]">
              Official submission receipt
            </p>
            <h1 className="mt-2 text-2xl font-bold leading-tight text-[#26372C] sm:text-3xl">
              Report registered
            </h1>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-[#687267]">
              Your observation has been recorded. The system will correlate this zone with recent satellite passes for field officer review.
            </p>
          </div>

          <div className="px-5 py-6 sm:px-8">
            <div className="border border-[#D8DCCF] bg-[#FAFBF8] p-5 text-center">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#75816F]">
                Petition reference code
              </p>
              <p className="mt-2 break-all font-mono text-2xl font-semibold tracking-wide text-[#293B2E] sm:text-3xl">
                {result.petition_code}
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-[#E3E7DE] pt-3 text-xs text-[#687267]">
                <span>Contact: <strong className="font-mono text-[#3E4D40]">{mobile}</strong></span>
                <span>Status: <strong className="text-[#526B50]">{result.status || "Submitted"}</strong></span>
              </div>
            </div>

            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
              <Link
                to={`/track?code=${result.petition_code}&mobile=${encodeURIComponent(mobile)}`}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 border border-[#425D45] bg-[#425D45] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#304735]"
              >
                <IconSearch size={16} />
                Track report status
              </Link>
              <Link
                to="/"
                className="inline-flex min-h-[46px] items-center justify-center border border-[#CDD4C8] bg-white px-6 text-sm font-semibold text-[#354638] transition-colors hover:bg-[#F5F7F2]"
              >
                Return to home
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="page-enter mx-auto w-full max-w-6xl px-4 py-7 sm:px-6 sm:py-10">
      <header className="mb-6 border-b border-[#D8DCCF] pb-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-3 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.17em] text-[#526B50]">
              <IconShieldCheck size={15} />
              <span>Citizen observation register</span>
              <span className="text-[#A3AA9A]">/</span>
              <span className="font-mono tracking-wider">PUBLIC REPORTING</span>
            </div>
            <h1 className="text-3xl font-bold leading-tight tracking-tight text-[#26372C] sm:text-4xl">
              Report a land disturbance
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-[#687267]">
              Submit a location-based observation for review by the relevant authorities. No account login is required.
            </p>
          </div>
          <span className="w-fit border border-[#D8DCCF] bg-[#F7F8F4] px-3 py-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#687267]">
            3-step submission
          </span>
        </div>
      </header>

        <div className="mb-6 border border-[#D8DCCF] bg-white px-4 py-3 sm:px-5" aria-label="Report submission progress">
        <Timeline
          steps={["1. Set location", "2. Describe issue", "3. Confirm & submit"]}
          currentStep={step}
        />
      </div>

      {error && (
        <div role="alert" className="mb-5 border border-[#D9B6AE] bg-[#FBF3F0] px-4 py-3 text-sm text-[#8A4036]">
          {error}
        </div>
      )}

      {step === 0 && (
        <section className="border border-[#D8DCCF] bg-white" aria-labelledby="location-step-title">
          <div className="border-b border-[#E3E7DE] px-4 py-4 sm:px-5">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#75816F]">Step 01 · Location</p>
            <h2 id="location-step-title" className="mt-1 text-xl font-semibold text-[#293B2E]">
              Identify the observed location
            </h2>
            <p className="mt-1 text-sm text-[#687267]">
              Select the point on the map or use GPS to acquire your current coordinates.
            </p>
          </div>

          <div className="p-4 sm:p-5">
            <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#687267]">Map location</p>
              <Button
                v="ghost"
                className="!min-h-[40px] w-full gap-2 border border-[#CDD4C8] text-xs font-semibold text-[#354638] hover:bg-[#F5F7F2] sm:w-auto"
                onClick={useMyLocation}
                disabled={locating}
              >
                <IconGps size={16} />
                {locating ? "Acquiring GPS…" : "Use my GPS location"}
              </Button>
            </div>

            <div className="relative h-[340px] overflow-hidden border border-[#CDD4C8] bg-[#F5F7F2] sm:h-[420px]">
              <MapView onPick={handleMapPick} pin={pin} />
              <div className="absolute bottom-3 left-3 right-3 z-[500] border border-[#D8DCCF] bg-white/95 px-3 py-2 shadow-sm sm:right-auto sm:max-w-[75%]">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#75816F]">Selected coordinates</p>
                <p className="mt-0.5 break-words font-mono text-xs font-medium text-[#354638]">{locText}</p>
              </div>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <FormField label="Village / town / landmark">
                <input
                  type="text"
                  value={villageCity}
                  onChange={(e) => setVillageCity(e.target.value)}
                  placeholder="e.g. Mulshi, Lonavala, Hinjawadi"
                  className="w-full text-sm"
                />
              </FormField>
              <FormField label="Administrative district">
                <input
                  type="text"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  placeholder="e.g. Pune"
                  className="w-full text-sm"
                />
              </FormField>
            </div>

            <div className="mt-5 flex justify-end border-t border-[#E3E7DE] pt-4">
              <Button
                v="primary"
                className="w-full sm:w-auto"
                disabled={!canContinueStep0}
                onClick={() => {
                  setError("");
                  setStep(1);
                }}
              >
                Continue to issue details →
              </Button>
            </div>
          </div>
        </section>
      )}

      {step === 1 && (
        <section className="border border-[#D8DCCF] bg-white" aria-labelledby="issue-step-title">
          <div className="border-b border-[#E3E7DE] px-4 py-4 sm:px-5">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#75816F]">Step 02 · Observation</p>
            <h2 id="issue-step-title" className="mt-1 text-xl font-semibold text-[#293B2E]">
              Describe the disturbance
            </h2>
            <p className="mt-1 text-sm text-[#687267]">
              Choose the closest category and provide a brief description of what you observed.
            </p>
          </div>

          <div className="p-4 sm:p-5">
            <div className="mb-5">
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#687267]">Disturbance category</p>
              <div role="group" aria-label="Disturbance category" className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {PROBLEM_CATEGORIES.map((cat) => {
                  const isSelected = category === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategory(cat.id)}
                      aria-pressed={isSelected}
                      className={`flex min-h-[108px] items-start gap-3 border p-3 text-left transition-colors ${
                        isSelected
                          ? "border-[#526B50] bg-[#F1F5EF] ring-1 ring-[#82977C]"
                          : "border-[#D8DCCF] bg-white hover:border-[#91A18B] hover:bg-[#FAFBF8]"
                      }`}
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center border border-[#D8DCCF] bg-white">
                        {renderCategoryIcon(cat.iconType, isSelected)}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold leading-5 text-[#354638]">{cat.title}</span>
                        <span className="mt-1 block text-xs leading-5 text-[#737D70]">{cat.desc}</span>
                        {isSelected && <span className="mt-2 block text-[10px] font-bold uppercase tracking-wider text-[#526B50]">Selected</span>}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <FormField
              label="Visual observation"
              hint="Describe what was observed on the ground, such as a cleared boundary, soil machinery or an unpermitted foundation."
            >
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the visible change or activity..."
                className="w-full text-sm"
              />
            </FormField>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <FormField label="Date noticed (optional)">
                <input
                  type="date"
                  value={noticedDate}
                  onChange={(e) => setNoticedDate(e.target.value)}
                  className="w-full text-sm"
                />
              </FormField>
              <FileUploader
                onFile={setPhoto}
                label="Field photograph (optional)"
                hint="Attach a photo from your camera or gallery."
              />
            </div>

            {photoPreview && (
              <div className="mt-4 flex items-center gap-3 border border-[#D8DCCF] bg-[#F7F8F4] p-3">
                <img src={photoPreview} alt="Selected ground photograph" className="h-16 w-16 border border-[#D8DCCF] object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-[#354638]">{photo?.name}</p>
                  <p className="mt-1 text-xs text-[#737D70]">Photo ready to upload with report</p>
                </div>
                <button
                  type="button"
                  onClick={() => setPhoto(null)}
                  className="min-h-[36px] px-2 text-xs font-semibold text-[#8A4036] hover:underline"
                >
                  Remove
                </button>
              </div>
            )}

            <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#E3E7DE] pt-4">
              <Button v="ghost" onClick={() => setStep(0)}>← Back</Button>
              <Button
                v="primary"
                disabled={!canContinueStep1}
                onClick={() => {
                  setError("");
                  setStep(2);
                }}
              >
                Review report →
              </Button>
            </div>
          </div>
        </section>
      )}

      {step === 2 && (
        <section className="border border-[#D8DCCF] bg-white" aria-labelledby="confirm-step-title">
          <div className="border-b border-[#E3E7DE] px-4 py-4 sm:px-5">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#75816F]">Step 03 · Confirmation</p>
            <h2 id="confirm-step-title" className="mt-1 text-xl font-semibold text-[#293B2E]">
              Review and file your report
            </h2>
            <p className="mt-1 text-sm text-[#687267]">
              Check the observation summary and provide a contact number for tracking updates.
            </p>
          </div>

          <div className="p-4 sm:p-5">
            <div className="mb-5 border border-[#D8DCCF] bg-[#F7F8F4]">
              <div className="border-b border-[#D8DCCF] px-4 py-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#75816F]">Observation summary</p>
              </div>
              <dl className="space-y-3 p-4 text-sm">
                <div className="grid grid-cols-1 gap-1 border-b border-[#E3E7DE] pb-2 sm:grid-cols-[170px_1fr]">
                  <dt className="text-[#737D70]">Disturbance type</dt>
                  <dd className="font-semibold text-[#354638]">{category}</dd>
                </div>
                <div className="grid grid-cols-1 gap-1 border-b border-[#E3E7DE] pb-2 sm:grid-cols-[170px_1fr]">
                  <dt className="text-[#737D70]">Location</dt>
                  <dd className="font-medium text-[#354638]">{villageCity}, {district}</dd>
                </div>
                <div className="grid grid-cols-1 gap-1 border-b border-[#E3E7DE] pb-2 sm:grid-cols-[170px_1fr]">
                  <dt className="text-[#737D70]">Coordinates</dt>
                  <dd className="break-all font-mono text-xs text-[#354638]">{pin?.lat.toFixed(4)}°N, {pin?.lng.toFixed(4)}°E</dd>
                </div>
                {noticedDate && (
                  <div className="grid grid-cols-1 gap-1 border-b border-[#E3E7DE] pb-2 sm:grid-cols-[170px_1fr]">
                    <dt className="text-[#737D70]">Date noticed</dt>
                    <dd className="font-medium text-[#354638]">{noticedDate}</dd>
                  </div>
                )}
                <div>
                  <dt className="mb-1 text-[#737D70]">Observation remarks</dt>
                  <dd className="border border-[#E0E5DA] bg-white p-3 leading-6 text-[#465447]">{description}</dd>
                </div>
                {photo && <div className="text-xs font-semibold text-[#526B50]">Attached file: {photo.name}</div>}
              </dl>
            </div>

            <FormField
              label="Registered contact number"
              hint="Use this number together with your Petition ID to track official action. No password is needed."
            >
              <input
                type="tel"
                inputMode="tel"
                required
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="e.g. 9876543210"
                className="w-full text-base font-mono"
              />
            </FormField>

            <label className="mb-4 mt-4 flex cursor-pointer items-start gap-3 text-sm text-[#465447]">
              <input
                type="checkbox"
                checked={isAnonymous}
                onChange={(e) => setIsAnonymous(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#526B50]"
              />
              <span>Keep identity unlisted on the public observation map.</span>
            </label>

            <label className="mb-5 flex cursor-pointer items-start gap-3 border border-[#D8DCCF] bg-[#F7F8F4] p-3 text-sm leading-6 text-[#465447]">
              <input
                type="checkbox"
                checked={consentGiven}
                onChange={(e) => setConsentGiven(e.target.checked)}
                className="mt-1 h-4 w-4 shrink-0 accent-[#526B50]"
              />
              <span>I certify that this observation is made in good faith for review by authorized public land authorities.</span>
            </label>

            <div className="flex items-center justify-between gap-3 border-t border-[#E3E7DE] pt-4">
              <Button v="ghost" disabled={submitting} onClick={() => setStep(1)}>← Back</Button>
              <Button
                v="primary"
                className="!min-h-[48px] px-5 text-sm font-semibold"
                disabled={!canSubmit || submitting}
                onClick={handleSubmit}
              >
                {submitting ? "Submitting report…" : "File observation report"}
              </Button>
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
