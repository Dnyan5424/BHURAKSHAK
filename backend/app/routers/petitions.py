import os,json
from datetime import datetime
from typing import Optional
from fastapi import APIRouter,Depends,HTTPException,UploadFile,File
from fastapi.responses import FileResponse
from ..models import Petition, Detection, Case, Notification
from ..schemas import Pet
from ..security import db, make_photo_token, need, photo_token_mobile
from ..utils.helpers import BASE, CAT2PORTAL
from .. import services as sv
from ..utils.uploads import save_photo
router=APIRouter()
@router.post("/api/petitions")
def petition(p:Pet,s=Depends(db)):
    if not p.consent_given:raise HTTPException(400,"Consent is required")
    code=f"PET-{datetime.utcnow().year}-{s.query(Petition).count()+1:05d}"
    near=next((d.id for d in s.query(Detection).all() if sv.hav([p.longitude,p.latitude],sv.centroid(json.loads(d.polygon_geojson)))<=500),None)
    pe=Petition(petition_code=code,detection_id=near,status="Under AI Review" if near else "Submitted",**p.model_dump());s.add(pe);s.flush()
    c=s.query(Case).filter_by(change_detection_id=near).first() if near else None
    if c and not c.petition_id:c.petition_id=pe.id
    s.add(Notification(mobile=p.mobile,message=f"Petition {code} received. Status: {pe.status}."))
    s.commit();return {"petition_code":code,"status":pe.status,"linked_to_detected_change":bool(near)}
@router.get("/api/petitions/track/{code}")
def track(code:str,mobile:str,s=Depends(db)):
    p=s.query(Petition).filter_by(petition_code=code,mobile=mobile).first()
    if not p:raise HTTPException(404,"No petition found for this ID and mobile number")
    c=s.query(Case).filter_by(petition_id=p.id).first()
    if not c and p.detection_id:c=s.query(Case).filter_by(change_detection_id=p.detection_id).first()
    resp = (c.officer_remarks if c and c.officer_remarks else "Evidence under review. Official verification is required.")
    dec = (c.officer_decision if c and c.officer_decision else None)
    case_id = (c.id if c else None)
    return {
        "petition_id":p.petition_code,
        "petition_code":p.petition_code,
        "status":p.status,
        "updated":p.updated_at,
        "created_at":p.created_at,
        "category":p.category,
        "description":p.description,
        "village_city":p.village_city,
        "district":p.district,
        "photo_url":f"/api/petitions/{p.petition_code}/photo?access_token={make_photo_token(p.petition_code, p.mobile)}" if p.photo_url and os.path.exists(p.photo_url) else None,
        "department":"Concerned Department",
        "response":resp,
        "officer_decision":dec,
        "case_id":case_id,
        "next_step":"Decision recorded by officer." if dec else "Wait for field verification update, or use the official portal.",
        "portal_category":CAT2PORTAL.get(p.category,"general")
    }
@router.get("/api/petitions/{code}/photo")
def pet_photo(code:str,access_token:str,s=Depends(db)):
    mobile=photo_token_mobile(code,access_token)
    if not mobile:raise HTTPException(403,"Photo access link is invalid or expired")
    p=s.query(Petition).filter_by(petition_code=code,mobile=mobile).first()
    if not p or not p.photo_url or not os.path.exists(p.photo_url):raise HTTPException(404,"Photo not found")
    return FileResponse(p.photo_url, headers={"Cache-Control": "private, no-store"})
@router.post("/api/petitions/{code}/documents")
async def pet_doc(code:str,mobile:str,f:UploadFile=File(...),s=Depends(db)):
    p=s.query(Petition).filter_by(petition_code=code,mobile=mobile).first()
    if not p:raise HTTPException(404)
    path, _ = await save_photo(f, os.path.join(BASE,"data","uploads"), code)
    p.photo_url=path;s.commit();return {"ok":True}
@router.get("/api/notifications")
def notifications(mobile:Optional[str]=None,u=Depends(need("citizen", "officer", "admin")),s=Depends(db)):
    if mobile and mobile.strip() != (u.mobile or ""):
        raise HTTPException(403,"You can only view notifications for your account")
    items = s.query(Notification).filter_by(mobile=u.mobile).order_by(Notification.id.desc()).limit(30).all()
    return [{"id":n.id,"mobile":n.mobile,"message":n.message,"created_at":n.created_at} for n in items]
