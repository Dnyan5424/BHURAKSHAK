import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { RISK } from "./ui";

export default function MapView({ dets = [], selected, onSelect, overlay, onPick, pin, drawPolygon = [], height = "100%" }: any) {
  const overlayBoundsKey = JSON.stringify(overlay?.bounds ?? null);
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map>();
  const detectionsLayer = useRef<L.LayerGroup>();
  const layersControl = useRef<L.Control.Layers>();
  const imageLayer = useRef<L.ImageOverlay>();
  const marker = useRef<L.CircleMarker>();
  const sketchLayer = useRef<L.LayerGroup>();
  const pickRef = useRef(onPick);
  const selectRef = useRef(onSelect);
  pickRef.current = onPick;
  selectRef.current = onSelect;

  useEffect(() => {
    if (!el.current) return;
    const instance = L.map(el.current).setView([18.5525, 73.855], 15);
    const streets = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "Map data © OpenStreetMap contributors, ODbL",
    }).addTo(instance);
    const detections = L.layerGroup().addTo(instance);
    detectionsLayer.current = detections;
    layersControl.current = L.control.layers({ "Street map": streets }, { "Change boundaries": detections }).addTo(instance);
    sketchLayer.current = L.layerGroup().addTo(instance);
    map.current = instance;
    instance.on("click", (event: L.LeafletMouseEvent) => pickRef.current?.(event.latlng));
    return () => {
      instance.remove();
      map.current = undefined;
      layersControl.current = undefined;
      imageLayer.current = undefined;
    };
  }, []);

  useEffect(() => {
    if (!detectionsLayer.current) return;
    detectionsLayer.current.clearLayers();
    dets.forEach((detection: any) => {
      L.geoJSON(detection.polygon, {
        style: {
          color: RISK[detection.risk_level] || RISK.Moderate,
          weight: detection.id === selected ? 4 : 2,
          fillOpacity: detection.id === selected ? 0.42 : 0.25,
        },
      }).on("click", () => selectRef.current?.(detection.id)).addTo(detectionsLayer.current!);
    });
  }, [dets, selected]);

  useEffect(() => {
    if (!map.current || !layersControl.current) return;
    if (imageLayer.current) {
      layersControl.current.removeLayer(imageLayer.current);
      imageLayer.current.remove();
      imageLayer.current = undefined;
    }
    if (overlay?.url && overlay?.bounds) {
      const image = L.imageOverlay(overlay.url, overlay.bounds, { opacity: 0.9 }).addTo(map.current);
      imageLayer.current = image;
      image.bringToBack();
      layersControl.current.addOverlay(image, "Satellite image");
    }
  }, [overlay?.url, overlayBoundsKey]);

  useEffect(() => {
    marker.current?.remove();
    if (pin && map.current) marker.current = L.circleMarker(pin, { radius: 9, color: "#1D3557", fillOpacity: 0.85 }).addTo(map.current);
  }, [pin]);

  useEffect(() => {
    if (!sketchLayer.current) return;
    sketchLayer.current.clearLayers();
    if (drawPolygon.length < 2) return;
    const points = drawPolygon.map((point: any) => [point.lat, point.lng] as L.LatLngTuple);
    if (points.length > 2) {
      L.polygon(points, { color: "#1D3557", weight: 3, fillColor: "#74C69D", fillOpacity: 0.18, dashArray: "6 5", interactive: false }).addTo(sketchLayer.current);
    } else {
      L.polyline(points, { color: "#1D3557", weight: 3, dashArray: "6 5", interactive: false }).addTo(sketchLayer.current);
    }
    drawPolygon.forEach((point: any) => L.circleMarker(point, { radius: 4, color: "#1D3557", fillColor: "#fff", fillOpacity: 1, weight: 2, interactive: false }).addTo(sketchLayer.current!));
  }, [drawPolygon]);

  useEffect(() => {
    const detection = dets.find((item: any) => item.id === selected);
    if (detection?.polygon && map.current) map.current.fitBounds(L.geoJSON(detection.polygon).getBounds().pad(0.15));
  }, [dets, selected]);

  return <div ref={el} style={{ height }} className="w-full" role="region" aria-label="Interactive map" />;
}

export const Legend = () => (
  <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-[#425143]" aria-label="Change risk legend">
    {[["Low", "#2D6A4F"], ["Moderate", "#C07D2B"], ["High", "#D9532F"], ["Critical", "#9B2226"]].map(([label, color]) => (
      <span key={label} className="inline-flex items-center gap-1.5"><i className="h-3 w-3 rounded-full" style={{ backgroundColor: color }} />{label}</span>
    ))}
  </div>
);
