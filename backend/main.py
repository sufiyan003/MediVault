from fastapi import FastAPI, Depends, HTTPException
from sqlalchemy import text
from sqlalchemy.orm import Session
from database import engine, Base, get_db
import models
import schemas
from auth_utils import hash_pin, verify_pin, create_access_token, get_current_patient
Base.metadata.create_all(bind=engine)

app = FastAPI(title="MediVault API")

@app.get("/")
def read_root():
    return {"status": "MediVault backend is running"}

@app.get("/test-db")
def test_db():
    with engine.connect() as connection:
        result = connection.execute(text("SELECT 1"))
        return {"db_connection": "success", "result": result.fetchone()[0]}

@app.post("/register", response_model=schemas.PatientResponse)
def register_patient(patient: schemas.PatientRegister, db: Session = Depends(get_db)):
    existing = db.query(models.Patient).filter(models.Patient.cnic == patient.cnic).first()
    if existing:
        raise HTTPException(status_code=400, detail="CNIC already registered")

    new_patient = models.Patient(
        cnic=patient.cnic,
        full_name=patient.full_name,
        pin_hash=hash_pin(patient.pin),
        phone_number=patient.phone_number,
        date_of_birth=patient.date_of_birth,
        gender=patient.gender,
    )
    db.add(new_patient)
    db.commit()
    db.refresh(new_patient)
    return new_patient

@app.post("/login", response_model=schemas.TokenResponse)
def login_patient(credentials: schemas.PatientLogin, db: Session = Depends(get_db)):
    patient = db.query(models.Patient).filter(models.Patient.cnic == credentials.cnic).first()
    if not patient or not verify_pin(credentials.pin, patient.pin_hash):
        raise HTTPException(status_code=401, detail="Invalid CNIC or PIN")

    token = create_access_token(data={"sub": str(patient.id), "cnic": patient.cnic})
    return {"access_token": token, "token_type": "bearer"}

@app.get("/me", response_model=schemas.PatientResponse)
def read_current_patient(current_patient: models.Patient = Depends(get_current_patient)):
    return current_patient