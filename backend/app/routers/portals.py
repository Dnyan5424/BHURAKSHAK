from typing import Optional
from fastapi import APIRouter, Depends
from ..models import Portal
from ..security import db
router=APIRouter()
@router.get("/api/portals")
def portals(category:Optional[str]=None,s=Depends(db)):
    q=s.query(Portal);q=q.filter_by(category=category) if category else q
    n="You are being directed to an official government portal. BhuRakshak does not submit complaints on your behalf unless an authorized integration is available."
    return [{c.name:getattr(x,c.name) for c in Portal.__table__.columns}|{"notice":n} for x in q]
