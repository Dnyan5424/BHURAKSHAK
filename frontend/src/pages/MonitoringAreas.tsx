import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import MapView, { Legend } from "../MapView";
import { Button, EmptyState } from "../ui";
import { IconPin, IconPulse, IconSatellite } from "../icons";

const statuses = ["All statuses", "Not Started", "Processing", "Completed", "Failed"];

export default function MonitoringAreas() {
  const [municipality, setMunicipality] = useState("PMC");
  const [ward, setWard] = useState("");
  const [status, setStatus] = useState("All statuses");
  const [wards, setWards] = useState<any[]>([]);
  const [grids, setGrids] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);
  const [selectedGeometry, setSelectedGeometry] = useState<any>(null);
  const [jobId, setJobId] = useState<number | null>(null);
  const [jobState, setJobState] = useState<{ status: string; message: string } | null>(null);
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [catalogStart, setCatalogStart] = useState("2024-01-01");
  const [catalogEnd, setCatalogEnd] = useState(new Date().toISOString().slice(0, 10));
  const [catalogCloud, setCatalogCloud] = useState("20");
  const [catalogResults, setCatalogResults] = useState<any[]>([]);
  const [catalogSearching, setCatalogSearching] = useState(false);
  const [beforeSceneId, setBeforeSceneId] = useState<number | "">("");
  const [afterSceneId, setAfterSceneId] = useState<number | "">("");
  const [downloadingSceneId, setDownloadingSceneId] = useState<number | null>(null);

  const loadWards = async (value: string) => {
    try {
      const response = await api.get(`/api/admin/municipalities/${value}/wards`);
      setWards(Array.isArray(response.data) ? response.data : []);
    } catch (error: any) {
      setNotice(error.response?.data?.detail || "Could not load ward boundaries.");
    }
  };

  const loadGrids = async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = { municipality };
      if (ward) params.ward_no = ward;
      if (status !== "All statuses") params.status = status;
      const response = await api.get("/api/admin/monitoring-grids", { params });
      const list = Array.isArray(response.data) ? response.data : [];
      setGrids(list);
      setSelected((current: any) => list.find((grid) => grid.grid_id === current?.grid_id) || list[0] || null);
    } catch (error: any) {
      setNotice(error.response?.data?.detail || "Could not load imported 1 km grids.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setWard("");
    loadWards(municipality);
  }, [municipality]);

  useEffect(() => {
    loadGrids();
  }, [municipality, ward, status]);

  useEffect(() => {
    setCatalogResults([]);
    setBeforeSceneId("");
    setAfterSceneId("");
    setJobId(null);
    setJobState(null);
  }, [selected?.grid_id]);

  useEffect(() => {
    let active = true;
    if (!selected?.grid_id) {
      setSelectedGeometry(null);
      return () => { active = false; };
    }
    setSelectedGeometry(null);
    api.get(`/api/admin/monitoring-grids/${encodeURIComponent(selected.grid_id)}`)
      .then((response) => { if (active) setSelectedGeometry(response.data.geometry); })
      .catch((error: any) => { if (active) setNotice(error.response?.data?.detail || "Could not load the selected grid geometry."); });
    return () => { active = false; };
  }, [selected?.grid_id]);

  useEffect(() => {
    if (!jobId) return;
    const timer = window.setInterval(async () => {
      try {
        const response = await api.get(`/api/admin/monitoring-jobs/${jobId}`);
        setJobState({ status: response.data.status, message: response.data.message || "Grid analysis is running." });
        if (["completed", "no_change", "insufficient_data", "failed"].includes(response.data.status)) {
          window.clearInterval(timer);
          setNotice(response.data.message || `Grid job finished with status ${response.data.status}.`);
          await loadGrids();
        }
      } catch (error: any) {
        setJobState((current) => current ? { ...current, message: error.response?.data?.detail || "Could not refresh job status. Retrying…" } : current);
      }
    }, 2500);
    return () => window.clearInterval(timer);
  }, [jobId]);

  const startGrid = async () => {
    if (!selected) return;
    setNotice("");
    try {
      const response = await api.post(`/api/admin/monitoring-grids/${encodeURIComponent(selected.grid_id)}/run`);
      setJobId(response.data.job_id);
      setJobState({ status: response.data.status || "queued", message: "Queued. Waiting for analysis to start." });
      setNotice(`Grid ${selected.grid_id} queued independently. Only this 1 km tile will be analysed.`);
      await loadGrids();
    } catch (error: any) {
      setNotice(error.response?.data?.detail || "Could not queue this grid.");
    }
  };

  const downloadCatalog = async (format: "csv" | "geojson") => {
    if (!selected) return;
    try {
      const response = await api.get(`/api/monitoring-grids/${encodeURIComponent(selected.grid_id)}/catalog`, { params: { format }, responseType: "blob" });
      const url = URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${selected.grid_id}-catalog.${format === "csv" ? "csv" : "geojson"}`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (error: any) {
      setNotice(error.response?.data?.detail || "Could not download the grid catalogue.");
    }
  };

  const searchCatalog = async () => {
    if (!selected) return;
    setCatalogSearching(true);
    setNotice("");
    try {
      const response = await api.post(`/api/monitoring-grids/${encodeURIComponent(selected.grid_id)}/catalog`, {
        start_date: catalogStart, end_date: catalogEnd, max_cloud_cover: Number(catalogCloud), limit: 6,
      });
      const results = Array.isArray(response.data.results) ? response.data.results : [];
      setCatalogResults(results);
      setBeforeSceneId("");
      setAfterSceneId("");
      setNotice(`Found ${results.length} Sentinel-2 scenes for ${selected.grid_id}.`);
    } catch (error: any) {
      setNotice(error.response?.data?.detail || "Could not search the Sentinel-2 catalogue.");
    } finally {
      setCatalogSearching(false);
    }
  };

  const downloadSceneImage = async (scene: any) => {
    setDownloadingSceneId(scene.id);
    try {
      const response = await api.get(`/api/satellite/scenes/${scene.id}/image`, { responseType: "blob" });
      const url = URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${scene.external_scene_id}-visual.tif`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error: any) {
      setNotice(error.response?.data?.detail || "Could not download this scene image.");
    } finally {
      setDownloadingSceneId(null);
    }
  };

  const detectSelectedPair = async () => {
    if (!selected || !beforeSceneId || !afterSceneId) return;
    try {
      const response = await api.post(`/api/monitoring-grids/${encodeURIComponent(selected.grid_id)}/detect`, {
        before_scene_id: beforeSceneId, after_scene_id: afterSceneId,
        max_cloud_cover_percent: Number(catalogCloud),
      });
      setJobId(response.data.job_id);
      setJobState({ status: response.data.status || "queued", message: "Queued. Preparing the selected scene pair." });
      setNotice("Scene pair queued. Downloads and detection continue in the background; this may take several minutes.");
      await loadGrids();
    } catch (error: any) {
      setNotice(error.response?.data?.detail || "Could not queue change detection.");
    }
  };

  const mapDetections = useMemo(() => selected && selectedGeometry ? [{ ...selected, id: selected.id, polygon: selectedGeometry }] : [], [selected, selectedGeometry]);

  return (
    <main className="page-enter mx-auto max-w-[1440px] px-4 py-7 sm:px-6 sm:py-9 lg:px-8">
      <header className="mb-7 flex flex-col gap-5 border-b border-[#D8DED3] pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl">
          <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#65765F]">
            <IconPin size={16} />
            <span>PMC / PCMC · Monitoring administration</span>
          </div>
          <h1 className="font-['Oswald',sans-serif] text-3xl font-semibold uppercase leading-tight tracking-wide text-[#1D2A20] sm:text-4xl lg:text-5xl">
            Individual Grid Monitoring
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-[#667064] sm:text-base">
            Select a municipality, ward and 1 km × 1 km grid to review satellite coverage and initiate a controlled analysis.
            Each grid is processed independently.
          </p>
        </div>
        <Link
          to="/admin/satellite"
          className="inline-flex min-h-[44px] items-center justify-center gap-2 self-start rounded-lg border border-[#344B37] bg-[#263B2A] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1D2A20] focus:outline-none focus:ring-2 focus:ring-[#87936F] focus:ring-offset-2 lg:self-auto"
        >
          <IconSatellite size={17} />
          Manual catalogue / upload
          <span aria-hidden="true">→</span>
        </Link>
      </header>

      {notice && (
        <div role="status" className="mb-6 flex items-start justify-between gap-4 rounded-lg border border-[#C8D7C3] bg-[#F1F5EE] px-4 py-3.5 text-sm leading-6 text-[#29452D]">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice("")} className="shrink-0 font-semibold underline underline-offset-2">Dismiss</button>
        </div>
      )}

      <section aria-label="Monitoring filters" className="mb-6 rounded-xl border border-[#D7DED2] bg-white p-4 shadow-[0_2px_8px_rgba(29,42,32,0.04)] sm:p-5">
        <div className="mb-4 border-b border-[#E5E9E1] pb-3">
          <h2 className="text-base font-semibold text-[#263B2A] sm:text-lg">Monitoring area selection</h2>
          <p className="mt-1 text-sm text-[#778273]">Set the geographic scope and monitoring status.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <label className="block text-sm font-semibold text-[#52604F]">
            Area / municipality
            <select value={municipality} onChange={(event) => setMunicipality(event.target.value)} className="mt-2 min-h-[44px] w-full rounded-lg border border-[#CCD6C8] bg-[#FBFCF9] px-3 text-sm font-normal text-[#263B2A] focus:border-[#87936F] focus:outline-none focus:ring-2 focus:ring-[#D4F77A]/40">
              <option value="PMC">Pune Municipal Corporation (PMC)</option>
              <option value="PCMC">Pimpri-Chinchwad Municipal Corporation (PCMC)</option>
            </select>
          </label>
          <label className="block text-sm font-semibold text-[#52604F]">
            Ward
            <select value={ward} onChange={(event) => setWard(event.target.value)} className="mt-2 min-h-[44px] w-full rounded-lg border border-[#CCD6C8] bg-[#FBFCF9] px-3 text-sm font-normal text-[#263B2A] focus:border-[#87936F] focus:outline-none focus:ring-2 focus:ring-[#D4F77A]/40">
              <option value="">All wards</option>
              {wards.map((item) => <option key={item.ward_no} value={item.ward_no}>{item.corporation} · Ward {item.ward_no} – {item.ward_name}</option>)}
            </select>
          </label>
          <label className="block text-sm font-semibold text-[#52604F]">
            Grid tile
            <select value={selected?.grid_id || ""} onChange={(event) => { const grid = grids.find((item) => item.grid_id === event.target.value) || null; setSelected(grid); if (grid) setWard(grid.ward_no); }} className="mt-2 min-h-[44px] w-full rounded-lg border border-[#CCD6C8] bg-[#FBFCF9] px-3 text-sm font-normal text-[#263B2A] focus:border-[#87936F] focus:outline-none focus:ring-2 focus:ring-[#D4F77A]/40">
              <option value="">Select a grid</option>
              {grids.map((grid) => <option key={grid.grid_id} value={grid.grid_id}>{grid.grid_id}</option>)}
            </select>
          </label>
          <label className="block text-sm font-semibold text-[#52604F]">
            Grid size
            <input value="1 km × 1 km" readOnly className="mt-2 min-h-[44px] w-full rounded-lg border border-[#D7DED2] bg-[#F1F3EE] px-3 text-sm font-medium text-[#52604F]" />
          </label>
          <label className="block text-sm font-semibold text-[#52604F]">
            Monitoring status
            <select value={status} onChange={(event) => setStatus(event.target.value)} className="mt-2 min-h-[44px] w-full rounded-lg border border-[#CCD6C8] bg-[#FBFCF9] px-3 text-sm font-normal text-[#263B2A] focus:border-[#87936F] focus:outline-none focus:ring-2 focus:ring-[#D4F77A]/40">
              {statuses.map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
        </div>
      </section>

      <section aria-label="Grid counts" className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-[#D7DED2] bg-white px-4 py-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#778273]">PMC grids</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-[#263B2A]">{municipality === "PMC" ? grids.length : "—"}</p>
        </div>
        <div className="rounded-lg border border-[#D7DED2] bg-white px-4 py-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#778273]">PCMC grids</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-[#263B2A]">{municipality === "PCMC" ? grids.length : "—"}</p>
        </div>
        <div className="rounded-lg border border-[#D7DED2] bg-white px-4 py-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#778273]">Matching grids</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-[#263B2A]">{grids.length}</p>
        </div>
      </section>

      {loading ? (
        <div className="rounded-xl border border-[#D7DED2] bg-white px-5 py-16 text-center text-sm text-[#778273]">Loading imported grids…</div>
      ) : grids.length === 0 ? (
        <div className="rounded-xl border border-[#D7DED2] bg-white px-5 py-10">
          <EmptyState icon={<IconPin size={28} />}>No imported 1 km grids match these filters. An administrator must import the verified PMC/PCMC ward GeoJSON before monitoring can start.</EmptyState>
        </div>
      ) : (
        <>
          {!ward && (
            <section className="mb-6 rounded-xl border border-[#D7DED2] bg-white p-4 shadow-[0_2px_8px_rgba(29,42,32,0.04)] sm:p-5">
              <div className="mb-4 flex flex-col gap-1 border-b border-[#E5E9E1] pb-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-[#263B2A]">Select a ward</h2>
                  <p className="mt-1 text-sm text-[#778273]">Choose a ward to view its 1 km grid tiles.</p>
                </div>
                <span className="text-sm text-[#778273]">{wards.length} wards available</span>
              </div>
              <div className="grid max-h-96 gap-2 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
                {wards.map((item) => {
                  const tileCount = grids.filter((grid) => grid.ward_no === item.ward_no).length;
                  return (
                    <button key={item.ward_no} type="button" onClick={() => setWard(item.ward_no)} className="flex min-h-[68px] items-center justify-between gap-3 rounded-lg border border-[#D7DED2] bg-[#FBFCF9] px-4 py-3 text-left transition hover:border-[#87936F] hover:bg-[#F3F6F0] focus:outline-none focus:ring-2 focus:ring-[#87936F]">
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold text-[#263B2A]">{item.corporation} · Ward {item.ward_no}</span>
                        <span className="mt-0.5 block truncate text-sm text-[#778273]">{item.ward_name}</span>
                      </span>
                      <span className="shrink-0 rounded-md border border-[#D7DED2] bg-white px-2.5 py-1 text-xs font-semibold text-[#52604F]">{tileCount} tiles</span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {ward && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#D7DED2] bg-[#F6F7F3] px-4 py-3">
              <p className="text-sm font-semibold text-[#263B2A]">Ward {ward} <span className="font-normal text-[#778273]">· {grids.length} grid tiles matching filters</span></p>
              <button type="button" onClick={() => setWard("")} className="text-sm font-semibold text-[#405B3D] underline underline-offset-2">Back to wards</button>
            </div>
          )}

          {!ward ? (
            <div className="rounded-lg border border-dashed border-[#C9D5C6] bg-[#FBFCF9] p-8 text-center text-sm text-[#778273]">Select a ward above to view its grid tiles.</div>
          ) : (
            <div className="grid items-start gap-5 xl:grid-cols-[minmax(300px,0.85fr)_minmax(0,1.5fr)]">
              <section className="rounded-xl border border-[#D7DED2] bg-white p-4 shadow-[0_2px_8px_rgba(29,42,32,0.04)] sm:p-5">
                <div className="mb-4 border-b border-[#E5E9E1] pb-3">
                  <h2 className="text-lg font-semibold text-[#263B2A]">Grid register</h2>
                  <p className="mt-1 text-sm text-[#778273]">Select one grid to inspect its boundary and analysis status.</p>
                </div>
                <div className="grid max-h-[650px] content-start gap-2 overflow-y-auto pr-1">
                  {grids.map((grid) => (
                    <button key={grid.grid_id} type="button" onClick={() => setSelected(grid)} className={`rounded-lg border p-4 text-left transition focus:outline-none focus:ring-2 focus:ring-[#87936F] ${selected?.grid_id === grid.grid_id ? "border-[#647D5C] bg-[#F2F6EF] ring-1 ring-[#87936F]" : "border-[#D7DED2] bg-white hover:border-[#A8B7A0] hover:bg-[#FBFCF9]"}`}>
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-mono text-sm font-semibold text-[#405B3D]">{grid.grid_id}</p>
                          <p className="mt-1 text-sm text-[#263B2A]">{grid.grid_name}</p>
                        </div>
                        <span className="shrink-0 rounded-md border border-[#D7DED2] bg-white px-2 py-1 text-xs font-medium text-[#64715F]">{grid.status}</span>
                      </div>
                      <p className="mt-3 text-xs leading-5 text-[#778273]">{grid.corporation} · Ward {grid.ward_no} – {grid.ward_name} · {Number(grid.area_sq_km || 0).toFixed(3)} km² · Fixed 1,000 m grid</p>
                    </button>
                  ))}
                </div>
              </section>

              <section className="min-w-0 overflow-hidden rounded-xl border border-[#D7DED2] bg-white shadow-[0_2px_8px_rgba(29,42,32,0.04)]">
                <div className="border-b border-[#E5E9E1] px-4 py-4 sm:px-5">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#71816A]">Selected monitoring grid</p>
                  <h2 className="mt-1 font-mono text-xl font-semibold text-[#263B2A]">{selected?.grid_id || "Select a grid"}</h2>
                  <p className="mt-1 text-sm text-[#778273]">Only the selected clipped polygon is submitted to the satellite processing pipeline.</p>
                </div>
                <div className="h-[320px] border-b border-[#E5E9E1] bg-[#F1F3EE] sm:h-[390px]">
                  {selected && selectedGeometry ? (
                    <MapView dets={mapDetections} selected={selected.id} height="390px" />
                  ) : (
                    <div className="grid h-full place-items-center text-sm text-[#778273]">{selected ? "Loading selected grid map…" : "No grid selected."}</div>
                  )}
                </div>
                <div className="border-b border-[#E5E9E1] bg-[#F8F9F6] px-4 py-3 sm:px-5"><Legend /></div>

                {jobState && (
                  <div role="status" aria-live="polite" className={`border-b px-4 py-3 sm:px-5 ${["failed", "insufficient_data"].includes(jobState.status) ? "border-[#E7C5BC] bg-[#FFF5F2]" : ["completed", "no_change"].includes(jobState.status) ? "border-[#C9D9C2] bg-[#F1F6EE]" : "border-[#D7DED2] bg-[#F7F8F4]"}`}>
                    <p className="text-sm font-semibold capitalize text-[#354638]">{jobState.status.replace(/_/g, " ")}</p>
                    <p className="mt-0.5 text-sm leading-5 text-[#687267]">{jobState.message}</p>
                    {jobState.status === "failed" && selected && (
                      <button type="button" onClick={startGrid} className="mt-2 text-sm font-bold text-[#8A4036] underline underline-offset-2">Retry this grid</button>
                    )}
                    {jobState.status === "insufficient_data" && selected && (
                      <Link to={`/admin/satellite?grid_id=${encodeURIComponent(selected.grid_id)}`} className="mt-2 inline-block text-sm font-bold text-[#526B50] underline underline-offset-2">Choose scenes manually</Link>
                    )}
                  </div>
                )}

                {selected && (
                  <div className="p-4 sm:p-5">
                    <div className="mb-5 grid grid-cols-2 gap-3">
                      <div className="rounded-lg border border-[#E0E6DC] bg-[#F8F9F6] px-4 py-3">
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#778273]">Monitoring status</p>
                        <p className="mt-1 text-base font-semibold text-[#263B2A]">{selected.status}</p>
                      </div>
                      <div className="rounded-lg border border-[#E0E6DC] bg-[#F8F9F6] px-4 py-3">
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#778273]">Grid area</p>
                        <p className="mt-1 text-base font-semibold text-[#263B2A]">{Number(selected.area_sq_km || 0).toFixed(3)} km²</p>
                      </div>
                    </div>

                    <section className="rounded-lg border border-[#D7DED2] bg-[#FBFCF9] p-4 sm:p-5">
                      <div className="mb-4">
                        <h3 className="text-base font-semibold text-[#263B2A] sm:text-lg">Sentinel-2 catalogue search</h3>
                        <p className="mt-1 text-sm leading-6 text-[#778273]">Search scenes covering this 1 km grid. Select one baseline scene and one recent scene to queue clipped downloads and change detection.</p>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                        <label className="text-sm font-semibold text-[#52604F]">From date<input type="date" value={catalogStart} onChange={(event) => setCatalogStart(event.target.value)} className="mt-2 min-h-[42px] w-full rounded-lg border border-[#CCD6C8] bg-white px-3 text-sm font-normal text-[#263B2A]" /></label>
                        <label className="text-sm font-semibold text-[#52604F]">To date<input type="date" value={catalogEnd} onChange={(event) => setCatalogEnd(event.target.value)} className="mt-2 min-h-[42px] w-full rounded-lg border border-[#CCD6C8] bg-white px-3 text-sm font-normal text-[#263B2A]" /></label>
                        <label className="text-sm font-semibold text-[#52604F]">Maximum cloud cover (%)<input type="number" min="0" max="20" value={catalogCloud} onChange={(event) => setCatalogCloud(event.target.value)} className="mt-2 min-h-[42px] w-full rounded-lg border border-[#CCD6C8] bg-white px-3 text-sm font-normal text-[#263B2A]" /></label>
                        <Button disabled={catalogSearching} onClick={searchCatalog} className="min-h-[42px] self-end rounded-lg text-sm font-semibold">{catalogSearching ? "Searching…" : "Search catalogue"}</Button>
                      </div>

                      {catalogResults.length > 0 && (
                        <div className="mt-5 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h4 className="text-sm font-semibold text-[#263B2A]">Available satellite scenes</h4>
                            <span className="text-xs text-[#778273]">{catalogResults.length} results · choose baseline and recent</span>
                          </div>
                          {catalogResults.map((scene) => (
                            <div key={scene.id} className="flex flex-col gap-3 rounded-lg border border-[#DCE3D8] bg-white p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">
                              <div className="min-w-0">
                                <p className="break-all text-sm font-semibold text-[#263B2A]">{scene.external_scene_id}</p>
                                <p className="mt-1 text-xs leading-5 text-[#778273]">{scene.scene_date} · {scene.tile_id} · {Number(scene.cloud_cover_percent).toFixed(1)}% cloud cover</p>
                              </div>
                              <div className="flex flex-wrap items-center gap-2">
                                <select aria-label={`Choose role for ${scene.external_scene_id}`} value={beforeSceneId === scene.id ? "before" : afterSceneId === scene.id ? "after" : ""} onChange={(event) => { if (event.target.value === "before") { setBeforeSceneId(scene.id); if (afterSceneId === scene.id) setAfterSceneId(""); } else if (event.target.value === "after") { setAfterSceneId(scene.id); if (beforeSceneId === scene.id) setBeforeSceneId(""); } else { if (beforeSceneId === scene.id) setBeforeSceneId(""); if (afterSceneId === scene.id) setAfterSceneId(""); } }} className="min-h-[38px] rounded-md border border-[#CCD6C8] bg-[#FBFCF9] px-2 text-sm text-[#263B2A]">
                                  <option value="">Select role</option>
                                  <option value="before">Baseline</option>
                                  <option value="after">Recent</option>
                                </select>
                                <button type="button" onClick={() => downloadSceneImage(scene)} disabled={downloadingSceneId === scene.id} className="min-h-[38px] rounded-md border border-[#C9D5C6] px-3 text-sm font-semibold text-[#405B3D] hover:bg-[#F3F6F0] disabled:opacity-50">{downloadingSceneId === scene.id ? "Downloading…" : "Download image"}</button>
                              </div>
                            </div>
                          ))}
                          <Button disabled={!beforeSceneId || !afterSceneId || selected.status === "Processing"} onClick={detectSelectedPair} className="min-h-[44px] w-full rounded-lg text-sm font-semibold">
                            <IconPulse size={16} />
                            {selected.status === "Processing" ? "Grid job running…" : "Run change detection on selected pair"}
                          </Button>
                        </div>
                      )}
                    </section>

                    <div className="mt-4">
                      <Button disabled={selected.status === "Processing"} onClick={startGrid} className="min-h-[46px] w-full rounded-lg text-sm font-semibold">
                        <IconPulse size={16} />
                        {selected.status === "Processing" ? "Grid analysis processing…" : "Start automatic analysis for this grid"}
                      </Button>
                    </div>
                    <div className="mt-3 grid gap-2 sm:grid-cols-3">
                      <button type="button" className="min-h-[42px] rounded-lg border border-[#C9D5C6] px-3 text-sm font-semibold text-[#405B3D] hover:bg-[#F3F6F0]" onClick={() => downloadCatalog("csv")}>Download catalogue CSV</button>
                      <button type="button" className="min-h-[42px] rounded-lg border border-[#C9D5C6] px-3 text-sm font-semibold text-[#405B3D] hover:bg-[#F3F6F0]" onClick={() => downloadCatalog("geojson")}>Download grid GeoJSON</button>
                      <Link className="inline-flex min-h-[42px] items-center justify-center rounded-lg border border-[#C9D5C6] px-3 text-sm font-semibold text-[#405B3D] hover:bg-[#F3F6F0]" to={`/admin/satellite?grid_id=${encodeURIComponent(selected.grid_id)}`}>Open manual mode</Link>
                    </div>
                  </div>
                )}
              </section>
            </div>
          )}
        </>
      )}
    </main>
  );
}
