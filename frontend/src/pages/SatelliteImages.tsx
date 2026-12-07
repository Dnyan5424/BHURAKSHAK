import { useState, useEffect, useCallback, useRef } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api, API, role } from "../api";
import { Button, FormField, FileUploader, AttentionBadge, Disclaimer } from "../ui";
import {
  IconSatellite,
  IconPulse,
  IconShieldCheck,
} from "../icons";

export default function SatelliteImages() {
  const [selectedMunicipality, setSelectedMunicipality] = useState("PMC");
  const [selectedArea, setSelectedArea] = useState("");
  const [gridOptions, setGridOptions] = useState<any[]>([]);
  const [selectedGrid, setSelectedGrid] = useState<any>(null);
  const [gridGeometryLoading, setGridGeometryLoading] = useState(false);
  const gridRequest = useRef(0);

  const [beforeFile, setBeforeFile] = useState<File | null>(null);
  const [afterFile, setAfterFile] = useState<File | null>(null);
  const [beforePreview, setBeforePreview] = useState<string>("");
  const [afterPreview, setAfterPreview] = useState<string>("");

  const [checking, setChecking] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<any>(null);
  const [detectedAreas, setDetectedAreas] = useState<any[]>([]);
  const [detectedCaseIds, setDetectedCaseIds] = useState<number[]>([]);

  // Advanced Mode Accordion
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [cloudCover, setCloudCover] = useState("20");
  const [fetchingRemote, setFetchingRemote] = useState(false);
  const [realScenes, setRealScenes] = useState<any[]>([]);
  const [realStart, setRealStart] = useState("2024-01-01");
  const [realEnd, setRealEnd] = useState(new Date().toISOString().slice(0, 10));
  const [realCloud, setRealCloud] = useState("20");
  const [realNotice, setRealNotice] = useState("");
  const [npzDownloadingId, setNpzDownloadingId] = useState<number | null>(null);

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const currentRole = role();
  const baselineReady = Boolean(beforeFile || realScenes.some((scene) => scene.selectedType === "before" && scene.download_status === "complete"));
  const recentReady = Boolean(afterFile || realScenes.some((scene) => scene.selectedType === "after" && scene.download_status === "complete"));
  const workflowSteps = [
    { label: "Choose area", done: Boolean(selectedGrid?.geometry), detail: selectedGrid?.grid_id || "Select a PMC or PCMC grid" },
    { label: "Choose scenes", done: baselineReady && recentReady, detail: baselineReady && recentReady ? "Baseline and recent scenes ready" : "Upload or download both dates" },
    { label: "Compare", done: Boolean(result), detail: result ? "Analysis result available below" : "Run the comparison when ready" },
  ];

  const selectGrid = useCallback(async (summary: any | null) => {
    const requestId = ++gridRequest.current;
    setSelectedGrid(summary);
    setSelectedArea(summary?.grid_id || "");
    if (!summary) {
      setGridGeometryLoading(false);
      return;
    }
    if (summary.geometry) {
      setGridGeometryLoading(false);
      return;
    }
    setGridGeometryLoading(true);
    try {
      const response = await api.get(`/api/admin/monitoring-grids/${encodeURIComponent(summary.grid_id)}`);
      if (gridRequest.current === requestId) setSelectedGrid({ ...summary, ...response.data });
    } catch (err: any) {
      if (gridRequest.current === requestId) setError(err.response?.data?.detail || "Could not load the selected grid geometry.");
    } finally {
      if (gridRequest.current === requestId) setGridGeometryLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    api.get("/api/admin/monitoring-grids")
      .then((response) => {
        if (!active) return;
        const list = Array.isArray(response.data) ? response.data : [];
        setGridOptions(list);
        const fromUrl = searchParams.get("grid_id");
        const initial = list.find((grid) => grid.grid_id === fromUrl) || list[0];
        if (initial) {
          setSelectedMunicipality(initial.municipality || "PMC");
          void selectGrid(initial);
        }
      })
      .catch(() => {});
    return () => { active = false; gridRequest.current += 1; };
  }, [searchParams, selectGrid]);

  const availableGrids = gridOptions.filter((grid) => grid.municipality === selectedMunicipality);

  const searchRealScenes = async () => {
    if (!selectedGrid?.geometry) return;
    setFetchingRemote(true);
    setRealNotice("");
    try {
      const response = await api.post("/api/satellite/search", {
        start_date: realStart,
        end_date: realEnd,
        max_cloud_cover: Math.min(20, Math.max(0, Number(realCloud))),
        limit: 6,
        geometry: selectedGrid?.geometry,
      });
      setRealScenes(response.data.results || []);
      setRealNotice(`Found ${response.data.results?.length || 0} real Sentinel-2 scenes for ${selectedGrid?.grid_id || "the selected area"}.`);
    } catch (err: any) {
      setRealNotice(err.response?.data?.detail || "Could not search the public satellite catalogue.");
    } finally {
      setFetchingRemote(false);
    }
  };

  const downloadRealScene = async (scene: any, imageType: "before" | "after") => {
    setRealNotice(`Downloading ${scene.external_scene_id} and converting its Pune window...`);
    try {
      const response = await api.post(`/api/satellite/scenes/${scene.id}/download`, {
        image_type: imageType,
        mode: currentRole === "officer" ? "manual" : "historical",
      });
      setRealScenes((items) => items.map((item) => item.id === scene.id ? { ...item, ...response.data } : item));
      setRealNotice(`Downloaded real scene ${scene.external_scene_id}. It is ready for comparison.`);
    } catch (err: any) {
      setRealNotice(err.response?.data?.detail || "Real scene download failed.");
    }
  };

  const downloadSceneNpz = async (scene: any) => {
    setNpzDownloadingId(scene.id);
    setRealNotice(`Preparing the clipped NPZ for ${scene.external_scene_id}. Large scenes can take a few minutes; keep this page open.`);
    try {
      let downloadedScene = scene;
      if (scene.download_status !== "complete") {
        const response = await api.post(`/api/satellite/scenes/${scene.id}/download`, {
          image_type: "after",
          mode: currentRole === "officer" ? "manual" : "historical",
        });
        downloadedScene = response.data;
        setRealScenes((items) => items.map((item) => item.id === scene.id ? { ...item, ...downloadedScene } : item));
      }
      const response = await api.get(`/api/satellite/scenes/${scene.id}/npz`, { responseType: "blob" });
      const link = document.createElement("a");
      const objectUrl = URL.createObjectURL(response.data);
      link.href = objectUrl;
      link.download = `${downloadedScene.external_scene_id}.npz`;
      link.style.display = "none";
      document.body.appendChild(link);
      link.click();
      window.setTimeout(() => {
        URL.revokeObjectURL(objectUrl);
        link.remove();
      }, 1000);
      setRealNotice(`Downloaded converted NPZ for ${downloadedScene.external_scene_id}.`);
    } catch (err: any) {
      let detail = err.response?.data?.detail;
      if (!detail && err.response?.data instanceof Blob) {
        try { detail = JSON.parse(await err.response.data.text()).detail; } catch { /* response was not JSON */ }
      }
      setRealNotice(detail || "NPZ download failed. Check that the API is running and the scene has finished processing.");
    } finally {
      setNpzDownloadingId(null);
    }
  };

  const downloadSceneImage = async (scene: any) => {
    try {
      const response = await api.get(`/api/satellite/scenes/${scene.id}/image`, { responseType: "blob" });
      const link = document.createElement("a");
      const objectUrl = URL.createObjectURL(response.data);
      link.href = objectUrl;
      link.download = `${scene.external_scene_id}-visual.tif`;
      link.style.display = "none";
      document.body.appendChild(link);
      link.click();
      window.setTimeout(() => {
        URL.revokeObjectURL(objectUrl);
        link.remove();
      }, 1000);
    } catch (err: any) {
      setRealNotice(err.response?.data?.detail || "Image download failed.");
    }
  };

  useEffect(() => {
    api.get("/api/scenes").then((res) => {
      const list = Array.isArray(res.data) ? res.data : [];
      const bef = list.find((s: any) => s.image_type === "before");
      const aft = list.find((s: any) => s.image_type === "after");
      if (bef) setBeforePreview(`${API}${bef.preview}`);
      if (aft) setAfterPreview(`${API}${aft.preview}`);
    }).catch(() => {});
  }, []);

  const handleBeforeUpload = (file: File) => {
    setBeforeFile(file);
    setBeforePreview(file.type.startsWith("image/") ? URL.createObjectURL(file) : "");
  };

  const handleAfterUpload = (file: File) => {
    setAfterFile(file);
    setAfterPreview(file.type.startsWith("image/") ? URL.createObjectURL(file) : "");
  };

  const fileTypeLabel = (file: File | null) => {
    if (!file) return "";
    const extension = file.name.split(".").pop()?.toLowerCase();
    return extension === "npz" ? "NPZ spectral raster" : extension === "tif" || extension === "tiff" ? "GeoTIFF raster" : "Image";
  };

  // 3-Click Change Detection
  const handleCheckForChange = async () => {
    setChecking(true);
    setError("");
    setResult(null);
    setDetectedAreas([]);
    setDetectedCaseIds([]);

    try {
      let befId: number;
      let aftId: number;

      if (beforeFile) {
        const form = new FormData();
        form.append("study_area_name", selectedArea);
        if (selectedGrid) form.append("grid_id", selectedGrid.grid_id);
        form.append("image_type", "before");
        form.append("scene_date", realStart);
        form.append("sensor", "Sentinel-2");
        form.append("cloud_cover_percent", cloudCover);
        form.append("source", "Sentinel-2 Optical");
        form.append("spatial_resolution", "10 m");
        form.append("file", beforeFile);
        const upRes = await api.post("/api/scenes/upload", form);
        befId = upRes.data.scene_id;
      } else {
        const selected = realScenes.find((scene) => scene.selectedType === "before");
        if (!selected || selected.download_status !== "complete") throw new Error("Select and download a baseline Sentinel-2 scene first.");
        befId = selected.id;
      }

      if (afterFile) {
        const form = new FormData();
        form.append("study_area_name", selectedArea);
        if (selectedGrid) form.append("grid_id", selectedGrid.grid_id);
        form.append("image_type", "after");
        form.append("scene_date", realEnd);
        form.append("sensor", "Sentinel-2");
        form.append("cloud_cover_percent", cloudCover);
        form.append("source", "Sentinel-2 Optical");
        form.append("spatial_resolution", "10 m");
        form.append("file", afterFile);
        const upRes = await api.post("/api/scenes/upload", form);
        aftId = upRes.data.scene_id;
      } else {
        const selected = realScenes.find((scene) => scene.selectedType === "after");
        if (!selected || selected.download_status !== "complete") throw new Error("Select and download a recent Sentinel-2 scene first.");
        aftId = selected.id;
      }

      const beforeScene = realScenes.find((scene) => scene.id === befId);
      const afterScene = realScenes.find((scene) => scene.id === aftId);
      if (Boolean(beforeScene) !== Boolean(afterScene)) throw new Error("Use two downloaded Sentinel-2 scenes or upload both rasters; mixed comparisons are not supported.");
      const runRes = beforeScene && afterScene
        ? await api.post("/api/satellite/process", { before_scene_id: befId, after_scene_id: aftId, max_cloud_cover_percent: Number(realCloud) })
        : await api.post("/api/change-detection/run", {
            before_scene_id: befId,
            after_scene_id: aftId,
            max_cloud_cover_percent: Number(cloudCover) || 50,
            boundary: selectedGrid?.geometry,
            origin_lon: selectedGrid ? Math.min(...selectedGrid.geometry.coordinates[0].map((point: number[]) => point[0])) : 73.85,
            origin_lat: selectedGrid ? Math.max(...selectedGrid.geometry.coordinates[0].map((point: number[]) => point[1])) : 18.55,
          });
      const createdIds = Array.isArray(runRes.data.created) ? runRes.data.created : [];
      setDetectedCaseIds(Array.isArray(runRes.data.case_ids) ? runRes.data.case_ids : []);
      const createdDetections = await Promise.all(
        createdIds.map(async (detectionId: number) => {
          const response = await api.get(`/api/change-detections/${detectionId}`);
          return response.data;
        })
      );
      setDetectedAreas(createdDetections);

      setResult({
        title: createdDetections.length ? `${createdDetections.length} potential change area(s) detected.` : "No change exceeded the configured thresholds.",
        area_affected: createdDetections.length
          ? `${createdDetections.reduce((total, item) => total + (Number(item.area_hectares) || 0), 0).toFixed(2)} ha total`
          : "None detected",
        how_sure: createdDetections.length
          ? `${Math.round(createdDetections.reduce((total, item) => total + (Number(item.confidence) || 0), 0) / createdDetections.length)}% average`
          : "—",
        attention_level: createdDetections.length ? "Review required" : "Routine",
        near_forest: createdDetections.some((item) =>
          item.gis?.near_protected_area || Number(item.gis?.distance_to_forest_m) < 300
        ) ? "Yes — GIS flagged" : "No — outside buffer",
        status: runRes.data.message || "Analysis completed.",
        case_id: runRes.data.case_ids?.[0],
      });
    } catch (err: any) {
      setError(err.response?.data?.detail || err.message || "Could not analyze the selected raster scenes.");
    } finally {
      setChecking(false);
    }
  };

return (
    <main className="page-enter mx-auto w-full max-w-7xl px-4 py-7 sm:px-6 sm:py-10">
      <header className="mb-7 border-b border-[#D8DCCF] pb-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="mb-3 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.17em] text-[#526B50]">
              <IconSatellite size={15} />
              <span>Remote sensing operations</span>
              <span className="text-[#A3AA9A]">/</span>
              <span className="font-mono tracking-wider">CHANGE ANALYSIS</span>
            </div>
            <h1 className="text-3xl font-bold leading-tight tracking-tight text-[#26372C] sm:text-4xl">
              Satellite change detection
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-[#687267]">
              Compare baseline and recent satellite observations for a selected monitoring grid and review potential land-surface changes.
            </p>
          </div>
          <div className="w-fit border border-[#D8DCCF] bg-[#F7F8F4] px-3 py-2">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#75816F]">Analysis workflow</p>
            <p className="mt-0.5 text-sm font-semibold text-[#354638]">3 operational stages</p>
          </div>
        </div>
      </header>

      <nav aria-label="Satellite analysis steps" className="mb-6 grid gap-2 sm:grid-cols-3">
        {workflowSteps.map((item, index) => (
          <div key={item.label} aria-current={!item.done && index === workflowSteps.findIndex((step) => !step.done) ? "step" : undefined} className={`flex items-start gap-3 border px-4 py-3 ${item.done ? "border-[#B8CDAF] bg-[#F1F6EE]" : "border-[#D8DCCF] bg-white"}`}>
            <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold ${item.done ? "bg-[#405B3D] text-white" : "border border-[#CDD4C8] bg-[#F7F8F4] text-[#526B50]"}`}>{item.done ? "✓" : `0${index + 1}`}</span>
            <span><span className="block text-sm font-semibold text-[#354638]">{item.label}</span><span className="mt-0.5 block text-xs leading-5 text-[#737D70]">{item.detail}</span></span>
          </div>
        ))}
      </nav>

      {error && (
        <div role="alert" className="mb-5 border border-[#D9B6AE] bg-[#FBF3F0] px-4 py-3 text-sm text-[#8A4036]">
          {error}
        </div>
      )}

      {(currentRole === "officer" || currentRole === "admin") && (
        <section className="mb-7 border border-[#D8DCCF] bg-white" aria-labelledby="catalog-title">
          <div className="border-b border-[#E3E7DE] px-4 py-4 sm:px-5">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#75816F]">Remote data access</p>
                <h2 id="catalog-title" className="mt-1 text-lg font-semibold text-[#293B2E]">Search Sentinel-2 catalogue</h2>
                <p className="mt-1 text-sm leading-5 text-[#687267]">
                  Search the public Microsoft Planetary Computer catalogue for the selected monitoring grid.
                </p>
                <p className="mt-2 text-xs leading-5 text-[#737D70]">Catalogue scenes are real Sentinel-2 observations. Uploaded rasters are supplied by your team; the app labels their source as uploaded.</p>
              </div>
              <span className="mt-2 w-fit border border-[#D8DCCF] bg-[#F7F8F4] px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-[#687267] sm:mt-0">
                Maximum 6 results
              </span>
            </div>
          </div>

          <div className="grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3 sm:p-5">
            <label className="block text-xs font-semibold text-[#596458]">
              Municipality
              <select
                aria-label="Select monitoring area"
                value={selectedMunicipality}
                onChange={(e) => {
                  const nextMunicipality = e.target.value;
                  const firstGrid = gridOptions.find((grid) => grid.municipality === nextMunicipality);
                  setSelectedMunicipality(nextMunicipality);
                  void selectGrid(firstGrid || null);
                }}
                className="mt-1.5 min-h-[42px] w-full border border-[#CDD4C8] bg-[#FBFCF9] px-3 text-sm text-[#293B2E]"
              >
                <option value="PMC">Pune Municipal Corporation (PMC)</option>
                <option value="PCMC">Pimpri-Chinchwad Municipal Corporation (PCMC)</option>
              </select>
            </label>
            <label className="block text-xs font-semibold text-[#596458]">
              1 km monitoring grid
              <select
                aria-label="Select 1 km monitoring grid"
                value={selectedGrid?.municipality === selectedMunicipality ? selectedGrid?.grid_id || "" : ""}
                onChange={(e) => {
                  const next = availableGrids.find((grid) => grid.grid_id === e.target.value);
                  void selectGrid(next || null);
                }}
                className="mt-1.5 min-h-[42px] w-full border border-[#CDD4C8] bg-[#FBFCF9] px-3 text-sm text-[#293B2E]"
              >
                {availableGrids.length ? availableGrids.map((grid) => (
                  <option key={grid.grid_id} value={grid.grid_id}>{grid.grid_id} · Ward {grid.ward_code}</option>
                )) : <option value="">No grids available</option>}
              </select>
            </label>
            <label className="block text-xs font-semibold text-[#596458]">
              Start date
              <input type="date" value={realStart} onChange={(e) => setRealStart(e.target.value)} className="mt-1.5 min-h-[42px] w-full border border-[#CDD4C8] bg-[#FBFCF9] px-3 text-sm" />
            </label>
            <label className="block text-xs font-semibold text-[#596458]">
              End date
              <input type="date" value={realEnd} onChange={(e) => setRealEnd(e.target.value)} className="mt-1.5 min-h-[42px] w-full border border-[#CDD4C8] bg-[#FBFCF9] px-3 text-sm" />
            </label>
            <label className="block text-xs font-semibold text-[#596458]">
              Maximum cloud cover (%)
              <input type="number" min="0" max="20" value={realCloud} onChange={(e) => setRealCloud(e.target.value)} className="mt-1.5 min-h-[42px] w-full border border-[#CDD4C8] bg-[#FBFCF9] px-3 text-sm" />
            </label>
            <div className="flex items-end">
              <Button
                disabled={fetchingRemote || gridGeometryLoading || !selectedGrid?.geometry}
                onClick={searchRealScenes}
                className="min-h-[42px] w-full"
              >
                {gridGeometryLoading ? "Loading grid…" : fetchingRemote ? "Searching catalogue…" : "Search satellite catalogue"}
              </Button>
            </div>
          </div>

          {realNotice && (
            <div className="mx-4 mb-4 border-l-2 border-[#758B70] bg-[#F5F7F2] px-3 py-2 text-sm text-[#526153] sm:mx-5">
              {realNotice}
            </div>
          )}

          {realScenes.length > 0 && (
            <div className="border-t border-[#E3E7DE]">
              <div className="flex items-center justify-between px-4 py-3 sm:px-5">
                <h3 className="text-sm font-semibold text-[#354638]">Catalogue results</h3>
                <span className="font-mono text-xs text-[#75816F]">{realScenes.length} scenes</span>
              </div>
              <div className="divide-y divide-[#E8EBE4]">
                {realScenes.map((scene) => (
                  <article key={scene.id} className="px-4 py-4 sm:px-5">
                    <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
                      <div className="min-w-0">
                        <p className="break-all font-mono text-xs font-semibold text-[#354638]">{scene.external_scene_id}</p>
                        <p className="mt-1 text-xs leading-5 text-[#737D70]">
                          {scene.scene_date} · Tile {scene.tile_id} · {scene.cloud_cover_percent.toFixed(2)}% cloud · {scene.download_status}
                        </p>
                        {scene.selectedType && (
                          <span className="mt-2 inline-flex border border-[#C9D6C4] bg-[#F1F5EF] px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#526B50]">
                            Selected as {scene.selectedType === "before" ? "baseline" : "recent"}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <a href={`${API}/api/satellite/scenes/${scene.id}/preview`} target="_blank" rel="noreferrer" className="inline-flex min-h-[36px] items-center border border-[#CDD4C8] px-3 text-xs font-semibold text-[#465747] hover:bg-[#F5F7F2]">
                          Preview image ↗
                        </a>
                        <Button v="ghost" className="!min-h-[36px] text-xs" onClick={() => downloadSceneImage(scene)}>Download image</Button>
                        <Button v="ghost" aria-pressed={scene.selectedType === "before"} className="!min-h-[36px] text-xs" onClick={() => setRealScenes((items) => items.map((item) => item.id === scene.id ? { ...item, selectedType: "before" } : item))}>
                          {scene.selectedType === "before" ? "Baseline selected" : "Use as baseline"}
                        </Button>
                        <Button v="ghost" aria-pressed={scene.selectedType === "after"} className="!min-h-[36px] text-xs" onClick={() => setRealScenes((items) => items.map((item) => item.id === scene.id ? { ...item, selectedType: "after" } : item))}>
                          {scene.selectedType === "after" ? "Recent selected" : "Use as recent"}
                        </Button>
                        <Button v="ghost" className="!min-h-[36px] text-xs" disabled={!scene.selectedType} onClick={() => scene.selectedType && downloadRealScene(scene, scene.selectedType)}>
                          {scene.download_status === "complete" ? (scene.selectedType ? `Set as ${scene.selectedType}` : "Downloaded") : scene.selectedType ? `Download ${scene.selectedType}` : "Select before download"}
                        </Button>
                        <Button v="ghost" className="!min-h-[36px] text-xs" disabled={npzDownloadingId !== null} onClick={() => downloadSceneNpz(scene)}>
                          {npzDownloadingId === scene.id ? "Preparing NPZ…" : "Download NPZ"}
                        </Button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      <section className="mb-7 border border-[#D8DCCF] bg-white" aria-labelledby="workflow-title">
        <div className="border-b border-[#E3E7DE] px-4 py-4 sm:px-5">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#75816F]">Change detection workflow</p>
          <h2 id="workflow-title" className="mt-1 text-xl font-semibold text-[#293B2E]">Three-stage comparison</h2>
          <p className="mt-1 text-sm text-[#687267]">Select the grid, provide two observation dates, then execute the comparison.</p>
        </div>

        <div className="border-b border-[#E3E7DE] p-4 sm:p-5">
          <div className="mb-3 flex items-center gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center border border-[#B9C8B4] bg-[#F1F5EF] font-mono text-xs font-bold text-[#526B50]">01</span>
            <div>
              <h3 className="text-sm font-semibold text-[#354638]">Select observation boundary</h3>
              <p className="text-xs text-[#737D70]">Choose a municipality and its monitoring grid above when catalogue access is available.</p>
            </div>
          </div>
          <div className="grid gap-2 border border-[#E1E6DC] bg-[#F7F8F4] px-3 py-3 sm:grid-cols-2">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#75816F]">Municipality</p>
              <p className="mt-1 text-sm font-semibold text-[#354638]">{selectedMunicipality}</p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#75816F]">Selected grid</p>
              <p className="mt-1 font-mono text-sm font-semibold text-[#354638]">{selectedGrid?.grid_id || "No grid selected"}</p>
            </div>
          </div>
        </div>

        <div className="p-4 sm:p-5">
          <div className="mb-4 flex items-center gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center border border-[#B9C8B4] bg-[#F1F5EF] font-mono text-xs font-bold text-[#526B50]">02</span>
            <div>
              <h3 className="text-sm font-semibold text-[#354638]">Provide baseline and recent rasters</h3>
              <p className="text-xs text-[#737D70]">Upload both scenes, or select and download both from the satellite catalogue.</p>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="border border-[#D8DCCF] bg-[#F8F9F6]">
              <div className="border-b border-[#E3E7DE] px-4 py-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#75816F]">Baseline · Before</p>
                <h4 className="mt-1 text-sm font-semibold text-[#354638]">Pre-disturbance raster</h4>
              </div>
              <div className="p-4">
                {beforePreview ? (
                  <div className="relative mb-3">
                    <img src={beforePreview} alt="Baseline satellite scene" className="h-44 w-full border border-[#D8DCCF] object-cover" />
                    <span className="absolute bottom-2 left-2 border border-white/40 bg-[#26372C]/90 px-2 py-1 font-mono text-[10px] text-white">Baseline loaded</span>
                  </div>
                ) : (
                  <div className="mb-3 flex h-44 flex-col items-center justify-center border border-dashed border-[#C9D3C5] bg-white px-3 text-center">
                    {beforeFile ? (
                      <>
                        <span className="text-sm font-semibold text-[#526B50]">{fileTypeLabel(beforeFile)}</span>
                        <span className="mt-1 max-w-full truncate text-xs text-[#737D70]" title={beforeFile.name}>{beforeFile.name}</span>
                      </>
                    ) : <span className="text-sm text-[#899287]">No baseline scene loaded</span>}
                  </div>
                )}
                <label className="flex min-h-[40px] cursor-pointer items-center justify-center border border-[#CDD4C8] bg-white px-3 text-xs font-semibold text-[#465747] hover:bg-[#F1F5EF]">
                  Upload baseline raster
                  <input type="file" accept=".npz,.tif,.tiff" onChange={(e) => e.target.files?.[0] && handleBeforeUpload(e.target.files[0])} className="hidden" />
                </label>
                <p className="mt-2 text-[11px] text-[#7A8377]">Accepted formats: NPZ spectral raster, GeoTIFF (.tif / .tiff)</p>
              </div>
            </div>

            <div className="border border-[#D8DCCF] bg-[#F8F9F6]">
              <div className="border-b border-[#E3E7DE] px-4 py-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#75816F]">Recent · After</p>
                <h4 className="mt-1 text-sm font-semibold text-[#354638]">Current observation raster</h4>
              </div>
              <div className="p-4">
                {afterPreview ? (
                  <div className="relative mb-3">
                    <img src={afterPreview} alt="Recent satellite scene" className="h-44 w-full border border-[#D8DCCF] object-cover" />
                    <span className="absolute bottom-2 left-2 border border-white/40 bg-[#26372C]/90 px-2 py-1 font-mono text-[10px] text-white">Recent loaded</span>
                  </div>
                ) : (
                  <div className="mb-3 flex h-44 flex-col items-center justify-center border border-dashed border-[#C9D3C5] bg-white px-3 text-center">
                    {afterFile ? (
                      <>
                        <span className="text-sm font-semibold text-[#526B50]">{fileTypeLabel(afterFile)}</span>
                        <span className="mt-1 max-w-full truncate text-xs text-[#737D70]" title={afterFile.name}>{afterFile.name}</span>
                      </>
                    ) : <span className="text-sm text-[#899287]">No recent pass loaded</span>}
                  </div>
                )}
                <label className="flex min-h-[40px] cursor-pointer items-center justify-center border border-[#CDD4C8] bg-white px-3 text-xs font-semibold text-[#465747] hover:bg-[#F1F5EF]">
                  Upload recent raster
                  <input type="file" accept=".npz,.tif,.tiff" onChange={(e) => e.target.files?.[0] && handleAfterUpload(e.target.files[0])} className="hidden" />
                </label>
                <p className="mt-2 text-[11px] text-[#7A8377]">Accepted formats: NPZ spectral raster, GeoTIFF (.tif / .tiff)</p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-4 border-t border-[#E3E7DE] bg-[#F7F8F4] p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex items-start gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center border border-[#B9C8B4] bg-white font-mono text-xs font-bold text-[#526B50]">03</span>
            <div>
              <h3 className="text-sm font-semibold text-[#354638]">Execute spectral comparison</h3>
              <p className="mt-1 max-w-xl text-xs leading-5 text-[#737D70]">Compare vegetation and soil-related spectral signals across the selected scenes.</p>
            </div>
          </div>
          <Button v="primary" className="!min-h-[46px] w-full gap-2 px-6 text-sm font-semibold sm:w-auto" disabled={checking} onClick={handleCheckForChange}>
            <IconPulse size={16} />
            {checking ? "Analyzing spectral bands…" : "Run change detection"}
          </Button>
        </div>
      </section>

      {result && (
        <section className="mb-7 border border-[#D8DCCF] bg-white" aria-labelledby="results-title">
          <div className="border-b border-[#E3E7DE] px-4 py-4 sm:px-5">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#75816F]">Analysis output</p>
            <div className="mt-1 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <h2 id="results-title" className="text-xl font-semibold text-[#293B2E]">{result.title}</h2>
              <AttentionBadge level={result.attention_level} />
            </div>
          </div>

          <div className="grid grid-cols-2 divide-x divide-y divide-[#E3E7DE] sm:grid-cols-4 sm:divide-y-0">
            <div className="p-4">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#75816F]">Changed area</p>
              <p className="mt-1 font-mono text-lg font-semibold text-[#354638]">{result.area_affected}</p>
            </div>
            <div className="p-4">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#75816F]">Average confidence</p>
              <p className="mt-1 font-mono text-lg font-semibold text-[#526B50]">{result.how_sure}</p>
            </div>
            <div className="p-4">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#75816F]">Attention level</p>
              <p className="mt-1 text-sm font-semibold text-[#354638]">{result.attention_level}</p>
            </div>
            <div className="p-4">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#75816F]">Near forest area</p>
              <p className="mt-1 text-sm font-semibold text-[#354638]">{result.near_forest}</p>
            </div>
          </div>

          {detectedAreas.length > 0 && (
            <div className="border-t border-[#E3E7DE] px-4 py-4 sm:px-5">
              <div className="mb-3 flex items-end justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-[#354638]">Detected change areas</h3>
                  <p className="mt-1 text-xs text-[#737D70]">Each record is a preliminary signal requiring officer verification.</p>
                </div>
                <span className="font-mono text-xs font-semibold text-[#526B50]">{detectedAreas.length} records</span>
              </div>
              <div className="grid gap-3 lg:grid-cols-2">
                {detectedAreas.map((area, index) => {
                  const nearForest = area.gis?.near_protected_area || Number(area.gis?.distance_to_forest_m) < 300;
                  const caseId = detectedCaseIds[index];
                  return (
                    <article key={area.id} className="border border-[#D8DCCF] bg-[#FAFBF8] p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#75816F]">Detection #{area.id}</p>
                          <h4 className="mt-1 text-sm font-semibold text-[#354638]">{area.change_type}</h4>
                        </div>
                        <AttentionBadge level={area.risk_level} />
                      </div>
                      <div className="mt-4 grid grid-cols-2 gap-3 border-y border-[#E3E7DE] py-3">
                        <div><p className="text-[10px] uppercase tracking-wider text-[#75816F]">Changed area</p><p className="mt-1 font-mono text-sm font-semibold text-[#354638]">{Number(area.area_hectares || 0).toFixed(2)} ha</p></div>
                        <div><p className="text-[10px] uppercase tracking-wider text-[#75816F]">Confidence</p><p className="mt-1 font-mono text-sm font-semibold text-[#526B50]">{area.confidence ?? "—"}%</p></div>
                        <div><p className="text-[10px] uppercase tracking-wider text-[#75816F]">Near forest area</p><p className="mt-1 text-sm font-semibold text-[#354638]">{nearForest ? "Yes" : "No"}</p></div>
                        <div><p className="text-[10px] uppercase tracking-wider text-[#75816F]">GIS distance</p><p className="mt-1 font-mono text-sm font-semibold text-[#354638]">{area.gis?.distance_to_forest_m != null ? `${Math.round(area.gis.distance_to_forest_m)} m` : "Unavailable"}</p></div>
                      </div>
                      <p className="mt-3 text-xs leading-5 text-[#586457]">{area.gis?.explanation || area.why_flagged || "Preliminary spectral change signal requires field verification."}</p>
                      {area.evidence_calculations && (
                        <div className="mt-3 border border-[#E0E5DA] bg-white p-3 text-[11px] text-[#687267]">
                          <p className="font-semibold uppercase tracking-wider text-[#526B50]">Evidence calculations</p>
                          <p className="mt-1 leading-5">
                            Changed pixels: <strong>{area.evidence_calculations.changed_pixels}</strong> · Valid coverage: <strong>{area.evidence_calculations.valid_pixel_coverage_percent}%</strong> · Cloud estimate: <strong>{area.evidence_calculations.cloud_fraction_percent}%</strong>
                          </p>
                        </div>
                      )}
                      {caseId && (
                        <Link to={`/case/${caseId}`} className="mt-3 inline-flex min-h-[36px] items-center border border-[#425D45] bg-[#425D45] px-3 text-xs font-semibold text-white hover:bg-[#304735]">
                          Review detection →
                        </Link>
                      )}
                    </article>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex flex-col gap-3 border-t border-[#E3E7DE] bg-[#F5F7F2] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div>
              <p className="text-sm font-semibold text-[#354638]">Status: {result.status}</p>
              <p className="mt-1 text-xs text-[#687267]">Observation indexed and made available in the officer inspection queue.</p>
            </div>
            {result.case_id && (
              <Link to={`/case/${result.case_id}`} className="inline-flex min-h-[40px] items-center justify-center border border-[#425D45] bg-[#425D45] px-4 text-xs font-semibold text-white hover:bg-[#304735]">
                Open officer review →
              </Link>
            )}
          </div>
        </section>
      )}

      <section className="mb-7 border border-[#D8DCCF] bg-white" aria-labelledby="advanced-title">
        <button type="button" onClick={() => setShowAdvanced(!showAdvanced)} aria-expanded={showAdvanced} className="flex min-h-[58px] w-full items-center justify-between gap-3 px-4 text-left hover:bg-[#FAFBF8] sm:px-5">
          <span>
            <span className="block text-sm font-semibold text-[#354638]">{showAdvanced ? "Hide advanced parameters" : "Advanced remote-sensing parameters"}</span>
            <span className="mt-0.5 block text-xs text-[#7A8377]">Cloud-cover threshold and catalogue query controls</span>
          </span>
          <span className="border border-[#D8DCCF] px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-[#687267]">{showAdvanced ? "− Close" : "+ Optional"}</span>
        </button>

        {showAdvanced && (
          <div className="grid gap-4 border-t border-[#E3E7DE] p-4 sm:grid-cols-2 sm:p-5">
            <FormField label="Maximum cloud cover threshold (%)" hint="Filter out passes where cloud obscuration exceeds the selected threshold.">
              <input type="number" min="0" max="100" value={cloudCover} onChange={(e) => setCloudCover(e.target.value)} className="w-full text-sm" />
            </FormField>
            <div>
              <p className="mb-1 text-xs font-semibold text-[#596458]">Catalogue query</p>
              <Button
                v="ghost"
                className="!min-h-[40px] w-full border border-[#CDD4C8] text-xs font-semibold"
                disabled={fetchingRemote}
                onClick={() => {
                  setFetchingRemote(true);
                  setTimeout(() => {
                    setFetchingRemote(false);
                    alert("Simulated Sentinel-2 pass verified and synchronized.");
                  }, 1200);
                }}
              >
                <IconSatellite size={14} />
                {fetchingRemote ? "Connecting to repository…" : "Fetch latest pass"}
              </Button>
              <p className="mt-2 text-[11px] leading-5 text-[#7A8377]">Queries simulated repository for latest clear multispectral pass.</p>
            </div>
          </div>
        )}
      </section>

      <div className="border-t border-[#D8DCCF] pt-5">
        <Disclaimer />
      </div>
    </main>
  );
}
