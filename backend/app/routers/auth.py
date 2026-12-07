import hmac
from fastapi import APIRouter, Depends, HTTPException
from ..models import User
from ..schemas import Login, Reg
from ..security import db, hp, make_token, user
router=APIRouter()
@router.post("/api/auth/register")
def register(r:Reg,s=Depends(db)):
    if s.query(User).filter_by(email=r.email).first():raise HTTPException(400,"Email already registered")
    u=User(name=r.name,mobile=r.mobile,email=r.email,password_hash=hp(r.password),role="citizen");s.add(u);s.commit();return {"token":make_token(u.id,u.role)}
@router.post("/api/auth/login")
def login(r:Login,s=Depends(db)):
    u=s.query(User).filter_by(email=r.email).first()
    if not u or not hmac.compare_digest(u.password_hash, hp(r.password)):raise HTTPException(401,"Invalid credentials")
    return {"token":make_token(u.id,u.role),"role":u.role,"name":u.name}
@router.get("/api/auth/me")
def me(u=Depends(user)):return {"id":u.id,"name":u.name,"email":u.email,"mobile":u.mobile,"role":u.role}
