import hashlib,hmac,base64,json,time
from fastapi import Header,HTTPException,Depends
from .config import SECRET
from .database import S
from .models import User
def hp(p):return hashlib.pbkdf2_hmac("sha256",p.encode(),SECRET.encode(),100000).hex()
def _b(x):return base64.urlsafe_b64encode(x).rstrip(b"=").decode()
def _sig(p):return _b(hmac.new(SECRET.encode(),p.encode(),"sha256").digest())
def make_token(uid,role):
    p=_b(json.dumps({"sub":uid,"role":role,"exp":time.time()+86400}).encode());return p+"."+_sig(p)
def make_photo_token(code,mobile):
    payload=_b(json.dumps({"code":code,"mobile":mobile,"exp":time.time()+86400}).encode())
    return payload+"."+_sig(payload)
def photo_token_mobile(code,token):
    try:
        payload,signature=token.split(".",1)
        if not hmac.compare_digest(signature,_sig(payload)):
            return None
        data=json.loads(base64.urlsafe_b64decode(payload+"="*(-len(payload)%4)))
        if data.get("code") != code or data.get("exp",0) <= time.time():
            return None
        return data.get("mobile")
    except (AttributeError, TypeError, ValueError, json.JSONDecodeError):
        return None
def db():
    s=S()
    try:yield s
    finally:s.close()
def user(authorization:str=Header(None),s=Depends(db)):
    try:
        scheme, token = authorization.split(" ", 1)
        if scheme.lower() != "bearer":
            raise ValueError("Unsupported authorization scheme")
        p,g=token.split(".", 1)
        if not hmac.compare_digest(g,_sig(p)):
            raise ValueError("Invalid token signature")
        d=json.loads(base64.urlsafe_b64decode(p+"="*(-len(p)%4)))
        if d.get("exp", 0) <= time.time():
            raise ValueError("Expired token")
        return s.get(User,d["sub"])
    except (AttributeError, IndexError, KeyError, TypeError, ValueError, json.JSONDecodeError):
        raise HTTPException(401,"Invalid or missing token") from None
def need(*roles):
    def f(u=Depends(user)):
        if not u or u.role not in roles:raise HTTPException(403,"Forbidden")
        return u
    return f
