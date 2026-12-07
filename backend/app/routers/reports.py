import csv
import io
import os
from fastapi import APIRouter, Depends
from fastapi.responses import FileResponse, Response
from ..security import db, need
from ..utils.helpers import BASE, rows_for
from .. import services as sv
router=APIRouter()
@router.get("/api/reports/{i}/pdf")
def pdf(i:int,u=Depends(need("officer","admin")),s=Depends(db)):
    p=os.path.join(BASE,"data/reports",f"case_{i}.pdf");sv.make_pdf(p,rows_for(i,s));return FileResponse(p,media_type="application/pdf",filename=f"case_{i}.pdf")
@router.get("/api/reports/{i}/csv")
def csvr(i:int,u=Depends(need("officer","admin")),s=Depends(db)):
    o=io.StringIO();csv.writer(o).writerows(rows_for(i,s));return Response(o.getvalue(),media_type="text/csv")
