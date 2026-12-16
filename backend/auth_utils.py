import os
from datetime import datetime, timedelta
from jose import jwt, JWTError
from passlib.context import CryptContext
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from database import get_db

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

SECRET_KEY = os.getenv("JWT_SECRET_KEY")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7  # 7 days, generous for demo/testing

oauth2_scheme = HTTPBearer()

def hash_pin(pin: str) -> str:
    return pwd_context.hash(pin)

def verify_pin(plain_pin: str, hashed_pin: str) -> bool:
    return pwd_context.verify(plain_pin, hashed_pin)

def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

def decode_access_token(token: str) -> dict:
    return jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])

def get_current_patient(credentials: HTTPAuthorizationCredentials = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    token = credentials.credentials
    from models import Patient  # imported here to avoid circular import

    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = decode_access_token(token)
        if payload.get("type") is not None:
            raise credentials_exception
        patient_id: str = payload.get("sub")
        if patient_id is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception

    patient = db.query(Patient).filter(Patient.id == int(patient_id)).first()
    if patient is None:
        raise credentials_exception
    return patient

def get_current_doctor_session(credentials: HTTPAuthorizationCredentials = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    from models import Patient

    token = credentials.credentials
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or expired doctor session",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = decode_access_token(token)
        if payload.get("type") != "doctor_session":
            raise credentials_exception
        patient_id: str = payload.get("sub")
        if patient_id is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception

    patient = db.query(Patient).filter(Patient.id == int(patient_id)).first()
    if patient is None:
        raise credentials_exception
    return patient

DOCTOR_ACCOUNT_HOURS = 8

def create_doctor_account_token(doctor_id: int) -> str:
    payload = {"sub": str(doctor_id), "type": "doctor_account",
               "exp": datetime.utcnow() + timedelta(hours=DOCTOR_ACCOUNT_HOURS)}
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)

def create_doctor_session_token(patient_id: int, minutes: int) -> str:
    payload = {"sub": str(patient_id), "type": "doctor_session",
               "exp": datetime.utcnow() + timedelta(minutes=minutes)}
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)

def get_current_doctor_account(credentials: HTTPAuthorizationCredentials = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    from models import Doctor
    exc = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or expired doctor login",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = decode_access_token(credentials.credentials)
        if payload.get("type") != "doctor_account" or payload.get("sub") is None:
            raise exc
    except JWTError:
        raise exc
    doctor = db.query(Doctor).filter(Doctor.id == int(payload["sub"])).first()
    if doctor is None:
        raise exc
    return doctor