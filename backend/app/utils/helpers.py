import json
import os
from fastapi import HTTPException
from ..models import Case, Detection, Gis, Petition, Scene
from ..config import DISCLAIMER
from ..security import make_photo_token
from .. import services as sv
BASE=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DECISIONS = {
    "Legal / Permitted": "Legal / Permitted",
    "Legal / Permitted Change": "Legal / Permitted",
    "Potential Violation": "Potential Violation",
    "False Alarm": "False Alarm",
    "False Positive": "False Alarm",
    "Need More Checking": "Under Field Verification",
    "Needs More Evidence": "Under Field Verification",
    "Closed": "Closed",
}
CAT2PORTAL = {
    "Tree Cutting": "forest_loss",
    "Tree cutting or vegetation loss": "forest_loss",
    "Quarrying / Excavation": "mining",
    "Quarrying or excavation suspicion": "mining",
    "Encroachment": "construction",
    "Encroachment suspicion": "construction",
    "New Construction": "construction",
    "Illegal construction suspicion": "construction",
    "Water Body Issue": "water_encroachment",
    "River, lake, or water-body encroachment": "water_encroachment",
    "Sand mining suspicion": "mining",
    "Waste dumping": "general",
    "Other": "general",
    "Other environmental issue": "general",
}
ACTIVITY_LABELS = {
    "Possible vegetation loss": "Deforestation / tree-cover loss",
    "Possible bare soil / excavation": "Illegal mining / excavation",
    "Possible built-up expansion": "Unpermitted construction",
    "Possible water-body change": "Water-body alteration",
}
def D(d,g=None):
    o={"id":d.id,"change_type":d.change_type,"area_hectares":d.area_hectares,"confidence":d.confidence,"risk_score":d.risk_score,"risk_level":d.risk_level,
       "polygon":json.loads(d.polygon_geojson),"status":d.status,"ndvi_difference":d.ndvi_difference,"ndwi_difference":d.ndwi_difference,
       "ndbi_difference":d.ndbi_difference,"bsi_difference":d.bsi_difference,"why_flagged":d.evidence,"disclaimer":DISCLAIMER}
    try:
        o["evidence_calculations"] = json.loads(d.evidence) if d.evidence and d.evidence.startswith("{") else None
        if o["evidence_calculations"]:
            o["why_flagged"] = o["evidence_calculations"].get("summary", d.evidence)
    except json.JSONDecodeError:
        o["evidence_calculations"] = None
    o["activity_type"] = ACTIVITY_LABELS.get(d.change_type, d.change_type)
    if g:o["gis"]={k:getattr(g,k) for k in("distance_to_water_m","distance_to_road_m","distance_to_forest_m","near_protected_area","existing_lulc_class","explanation")}
    return o
def case_out(c,s):
    d=s.get(Detection,c.change_detection_id);o=D(d,s.query(Gis).filter_by(change_detection_id=d.id).first())
    pe=s.get(Petition,c.petition_id) if c.petition_id else None
    return o|{"case_id":c.id,"case_status":c.status,"decision":c.officer_decision,"remarks":c.officer_remarks,"permit_reference":c.permit_reference,
              "field_photo_url":f"/api/officer/cases/{c.id}/field-photo" if c.field_photo_url and os.path.exists(c.field_photo_url) else None,
              "petition":{"code":pe.petition_code,"category":pe.category,"description":pe.description,"photo_url":f"/api/petitions/{pe.petition_code}/photo?access_token={make_photo_token(pe.petition_code, pe.mobile)}" if pe.photo_url and os.path.exists(pe.photo_url) else None,"village_city":pe.village_city,"district":pe.district,"created_at":pe.created_at.isoformat() if pe and pe.created_at else None} if pe else None}
def rows_for(i,s):
    c=s.get(Case,i)
    if not c:raise HTTPException(404)
    o=case_out(c,s);g=o["gis"];pe=o["petition"] or {}
    return [("Case ID",c.id),("Petition ID",pe.get("code","-")),("Centroid (lon,lat)",[round(v,5) for v in sv.centroid(o["polygon"])]),("Imagery (before -> after)",scene_info(s,c)),("Change type",o["change_type"]),
     ("Area (ha)",o["area_hectares"]),("Confidence %",o["confidence"]),("Risk",f'{o["risk_level"]} ({o["risk_score"]})'),
     ("dNDVI / dNDWI",f'{o["ndvi_difference"]:.2f} / {o["ndwi_difference"]:.2f}'),("dNDBI / dBSI",f'{o["ndbi_difference"]:.2f} / {o["bsi_difference"]:.2f}'),
     ("GIS context",g["explanation"]),("Citizen complaint",pe.get("description","-")),("Officer decision",c.officer_decision or "Pending"),
     ("Remarks",c.officer_remarks or "-"),("Final status",c.status),("Why flagged",o["why_flagged"])]
def scene_info(s,c):
    d=s.get(Detection,c.change_detection_id);b,a=s.get(Scene,d.before_scene_id),s.get(Scene,d.after_scene_id)
    return f"{b.scene_date} -> {a.scene_date}; {a.source}; {a.sensor}" if b and a else "-"
