import { useEffect, useState, useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api, API, ACTIVITY_TYPES } from "../api";
import MapView, { Legend } from "../MapView";
import { Button, PlainLanguageAiCard } from "../ui";
import {
  IconMapSheet,
  IconSatellite,
  IconPin,
  IconCanopy,
} from "../icons";

export default function MapDash() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [detections, setDetections] = useState<any[]>([]);
  const [scenes, setScenes] = useState<any[]>([]);
  const [selected, setSelected] = useState<number | undefined>();
  const [view, setView] = useState("none"); // 'none' | 'before' | 'after'
  const [filter, setFilter] = useState("All");
  const [activityFilter, setActivityFilter] = useState("All activities");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.allSettled([
      api.get("/api/change-detections"),
      api.get("/api/scenes"),
    ]).then(([detRes, sceneRes]) => {
      if (detRes.status === "fulfilled") {
        const list = Array.isArray(detRes.value.data) ? detRes.value.data : [];
        setDetections(list);
        if (list.length > 0) setSelected(list[0].id);
      }
      if (sceneRes.status === "fulfilled") {
        setScenes(Array.isArray(sceneRes.value.data) ? sceneRes.value.data : []);
      }
      setLoading(false);
    });
  }, []);

  const visibleDetections = useMemo(() => {
    return detections.filter(
      (d) =>
        (filter === "All" || d.risk_level === filter) &&
        (activityFilter === "All activities" || d.activity_type === activityFilter)
    );
  }, [detections, filter, activityFilter]);

  const selectedCase = detections.find((d) => d.id === selected);
  const scene = scenes.find((s) => s.image_type === view);

  return (
    <main className="page-enter mx-auto max-w-[1600px] px-4 py-6 sm:px-6 sm:py-8">
      {/* Page heading */}
      <header className="mb-6 flex flex-col gap-5 border-b border-[#D8DFD3] pb-6 xl:flex-row xl:items-end xl:justify-between">
        <div className="max-w-3xl">
          <div className="mb-3 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.15em] text-[#526B4E]">
            <IconMapSheet size={17} />
            Public cadastral & satellite observation map
          </div>
          <h1 className="font-['Oswald',sans-serif] text-3xl font-semibold uppercase tracking-wide text-[#1D2A20] sm:text-4xl lg:text-5xl">
            Land Monitoring Map
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-[#687465] sm:text-base sm:leading-7">
            Review satellite-monitored changes, land-cover observations and citizen reports across the jurisdiction.
          </p>
        </div>

        {/* Satellite layer selector */}
        <div className="flex flex-col gap-2 rounded-xl border border-[#D8DFD3] bg-[#F7F8F4] p-3 sm:flex-row sm:items-center sm:gap-3">
          <span className="flex items-center gap-2 px-1 text-xs font-bold uppercase tracking-wide text-[#657360]">
            <IconSatellite size={16} />
            Map layer
          </span>
          <div className="flex flex-wrap gap-1.5">
            {[
              ["none", "Street map"],
              ["before", "Baseline satellite"],
              ["after", "Latest pass"],
            ].map(([val, label]) => (
              <Button
                key={val}
                v={view === val ? "primary" : "ghost"}
                aria-pressed={view === val}
                className={`!min-h-[40px] rounded-lg !px-3 text-xs font-bold sm:text-sm ${view === val ? "" : "border border-[#D8DFD3] bg-white text-[#52614F]"}`}
                onClick={() => setView(val)}
              >
                {label}
              </Button>
            ))}
          </div>
        </div>
      </header>

      {/* Filters */}
      <section className="mb-5 rounded-xl border border-[#D8DFD3] bg-white p-4 shadow-[0_4px_16px_rgba(29,42,32,0.035)] sm:p-5">
        <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#829078]">Observation controls</p>
            <h2 className="mt-1 font-['Oswald',sans-serif] text-xl font-semibold uppercase tracking-wide text-[#1D2A20] sm:text-2xl">Filter observations</h2>
          </div>
          <p className="text-sm text-[#74806F]">
            Showing <strong className="text-[#263B2A]">{visibleDetections.length}</strong> of {detections.length} observations
          </p>
        </div>

        <div className="flex flex-col gap-4">
          <div>
            <p className="mb-2 text-xs font-semibold text-[#657360]">Attention level</p>
            <div className="flex flex-wrap gap-2">
              {["All", "Critical", "High", "Moderate", "Low"].map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  aria-pressed={filter === lvl}
                  onClick={() => setFilter(lvl)}
                  className={`min-h-[40px] rounded-lg border px-4 text-sm font-semibold transition-colors ${
                    filter === lvl
                      ? "border-[#263B2A] bg-[#263B2A] text-white"
                      : "border-[#D8DFD3] bg-[#FAFBF8] text-[#657360] hover:border-[#87936F] hover:bg-[#F1F4ED] hover:text-[#263B2A]"
                  }`}
                >
                  {lvl === "Moderate" ? "Needs checking" : lvl === "Low" ? "Normal" : lvl}
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-[#E6EAE2] pt-4">
            <p className="mb-2 text-xs font-semibold text-[#657360]">Activity type</p>
            <div className="flex flex-wrap gap-2">
              {ACTIVITY_TYPES.map((activity) => (
                <button
                  key={activity}
                  type="button"
                  aria-pressed={activityFilter === activity}
                  onClick={() => setActivityFilter(activity)}
                  className={`min-h-[38px] rounded-lg border px-3.5 text-sm font-medium transition-colors ${
                    activityFilter === activity
                      ? "border-[#526B4E] bg-[#EAF0E6] text-[#314A30]"
                      : "border-[#D8DFD3] bg-white text-[#687465] hover:bg-[#F5F7F2]"
                  }`}
                >
                  {activity}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Map and selected observation */}
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_390px]">
        <section className="overflow-hidden rounded-xl border border-[#D5DDD1] bg-white shadow-[0_6px_22px_rgba(29,42,32,0.05)]">
          <div className="flex flex-col gap-1 border-b border-[#E1E6DD] bg-[#F7F8F4] px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div>
              <h2 className="text-sm font-bold text-[#263B2A] sm:text-base">Geospatial observation layer</h2>
              <p className="mt-0.5 text-xs text-[#788474]">Select a mapped observation to inspect its details</p>
            </div>
            <span className="text-xs font-medium text-[#74806F]">
              {loading ? "Loading map data…" : `${visibleDetections.length} mapped records`}
            </span>
          </div>

          <div className="relative h-[480px] min-h-[480px] sm:h-[620px]">
            <MapView
              dets={visibleDetections}
              selected={selected}
              onSelect={(id: number) => setSelected(id)}
              overlay={scene ? { url: API + scene.preview, bounds: scene.bounds } : undefined}
            />

            {!loading && visibleDetections.length === 0 && (
              <div role="status" className="pointer-events-none absolute left-1/2 top-1/2 z-[450] w-[min(90%,360px)] -translate-x-1/2 -translate-y-1/2 rounded-xl border border-[#D5DDD1] bg-white/95 p-4 text-center shadow-md backdrop-blur-sm">
                <p className="text-sm font-semibold text-[#344A35]">No observations match these filters</p>
                <p className="mt-1 text-xs leading-5 text-[#74806F]">Change the attention or activity filters to see other mapped records.</p>
              </div>
            )}

            {/* Map legend */}
            <div className="absolute bottom-3 left-3 z-[500] max-w-[calc(100%-1.5rem)] rounded-lg border border-[#D5DDD1] bg-white/95 p-3 shadow-md backdrop-blur-sm sm:bottom-4 sm:left-4 sm:p-4">
              <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.12em] text-[#405B3D]">
                Map legend
              </p>
              <Legend />
              <p className="mt-2 border-t border-[#E1E6DD] pt-2 text-[11px] leading-5 text-[#74806F]">
                Green: Low · Amber: Moderate · Orange: High · Red: Critical
              </p>
            </div>
          </div>
        </section>

        {/* Observation details */}
        <aside className="space-y-5">
          {selectedCase ? (
            <section className="overflow-hidden rounded-xl border border-[#D8DFD3] bg-white shadow-[0_4px_16px_rgba(29,42,32,0.04)]">
              <div className="border-b border-[#E1E6DD] bg-[#F7F8F4] px-4 py-3">
                <p className="text-[11px] font-bold uppercase tracking-[0.15em] text-[#829078]">Selected record</p>
                <h2 className="mt-1 text-base font-bold text-[#263B2A]">Observation details</h2>
              </div>
              <div className="p-4">
                <PlainLanguageAiCard detection={selectedCase} />
                <Link
                  to={`/case/${selectedCase.id}`}
                  className="mt-4 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-[#263B2A] px-4 text-sm font-bold text-white transition-colors hover:bg-[#405B3D]"
                >
                  <span>Open verification dossier</span>
                  <span aria-hidden="true">→</span>
                </Link>
              </div>
            </section>
          ) : (
            <section className="rounded-xl border border-[#D8DFD3] bg-white p-6 text-center shadow-sm">
              <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-lg border border-[#D8DFD3] bg-[#F3F6F0] text-[#687765]">
                <IconPin size={20} />
              </div>
              <h2 className="text-base font-bold text-[#263B2A]">Select an observation area</h2>
              <p className="mt-2 text-sm leading-6 text-[#74806F]">
                Select a coloured polygon on the map to review the corresponding satellite observation.
              </p>
            </section>
          )}

          {/* Citizen reporting information */}
          <section className="rounded-xl border border-[#D8DFD3] bg-[#F7F8F4] p-5">
            <div className="flex items-center gap-2 text-[#526B4E]">
              <IconCanopy size={17} />
              <p className="text-xs font-bold uppercase tracking-[0.12em]">Citizen reporting</p>
            </div>
            <h3 className="mt-3 text-lg font-bold text-[#263B2A]">Report a suspected land change</h3>
            <p className="mt-2 text-sm leading-6 text-[#687465]">
              Submit a location and supporting details. Reports can be reviewed alongside satellite observations by verification officers.
            </p>
            <Link
              to="/report"
              className="mt-4 inline-flex min-h-[44px] w-full items-center justify-center rounded-lg border border-[#526B4E] bg-white px-4 text-sm font-bold text-[#405B3D] transition-colors hover:bg-[#EEF3EA]"
            >
              Submit a land report <span className="ml-2" aria-hidden="true">→</span>
            </Link>
          </section>
        </aside>
      </div>
    </main>
  );
}
