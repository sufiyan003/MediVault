from fastapi import FastAPI, Depends, HTTPException, UploadFile, File
from storage_utils import upload_file_to_storage
from sqlalchemy import text
from sqlalchemy.orm import Session
from database import engine, Base, get_db
import models
import schemas
from auth_utils import hash_pin, verify_pin, create_access_token, get_current_patient
from ocr_utils import extract_text_from_file
from collections import defaultdict
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="MediVault API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # relaxed for development; fine for our 7-day MVP scope
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

Base.metadata.create_all(bind=engine)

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

from typing import List

@app.post("/health-logs", response_model=schemas.HealthLogResponse)
def create_health_log(
    log: schemas.HealthLogCreate,
    db: Session = Depends(get_db),
    current_patient: models.Patient = Depends(get_current_patient),
):
    new_log = models.HealthLog(patient_id=current_patient.id, **log.dict())
    db.add(new_log)
    db.commit()
    db.refresh(new_log)
    return new_log

@app.get("/health-logs", response_model=List[schemas.HealthLogResponse])
def get_health_logs(
    db: Session = Depends(get_db),
    current_patient: models.Patient = Depends(get_current_patient),
):
    return db.query(models.HealthLog).filter(
        models.HealthLog.patient_id == current_patient.id
    ).order_by(models.HealthLog.created_at.desc()).all()

@app.put("/health-logs/{log_id}", response_model=schemas.HealthLogResponse)
def update_health_log(
    log_id: int,
    log: schemas.HealthLogCreate,
    db: Session = Depends(get_db),
    current_patient: models.Patient = Depends(get_current_patient),
):
    existing = db.query(models.HealthLog).filter(
        models.HealthLog.id == log_id,
        models.HealthLog.patient_id == current_patient.id,
    ).first()
    if not existing:
        raise HTTPException(status_code=404, detail="Health log not found")

    for key, value in log.dict().items():
        setattr(existing, key, value)
    db.commit()
    db.refresh(existing)
    return existing

@app.delete("/health-logs/{log_id}")
def delete_health_log(
    log_id: int,
    db: Session = Depends(get_db),
    current_patient: models.Patient = Depends(get_current_patient),
):
    existing = db.query(models.HealthLog).filter(
        models.HealthLog.id == log_id,
        models.HealthLog.patient_id == current_patient.id,
    ).first()
    if not existing:
        raise HTTPException(status_code=404, detail="Health log not found")

    db.delete(existing)
    db.commit()
    return {"detail": "Health log deleted"}

ALLOWED_TYPES = {"application/pdf", "image/jpeg", "image/png", "image/jpg"}
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB, matches our Supabase bucket limit

@app.post("/reports/upload", response_model=schemas.MedicalReportResponse)
async def upload_report(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_patient: models.Patient = Depends(get_current_patient),
):
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(status_code=400, detail="File type not allowed. Use PDF, JPG, or PNG.")

    file_bytes = await file.read()
    if len(file_bytes) > MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail="File too large. Max size is 10MB.")

    file_url = upload_file_to_storage(file_bytes, file.filename, file.content_type)

    new_report = models.MedicalReport(
        patient_id=current_patient.id,
        file_url=file_url,
        original_filename=file.filename,
        ocr_status="pending",
    )
    db.add(new_report)
    db.commit()
    db.refresh(new_report)
    return new_report

@app.post("/reports/{report_id}/process-ocr", response_model=schemas.MedicalReportResponse)
def process_report_ocr(
    report_id: int,
    db: Session = Depends(get_db),
    current_patient: models.Patient = Depends(get_current_patient),
):
    report = db.query(models.MedicalReport).filter(
        models.MedicalReport.id == report_id,
        models.MedicalReport.patient_id == current_patient.id,
    ).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")

    # Determine content type from the original filename extension
    ext = report.original_filename.split(".")[-1].lower()
    content_type_map = {
        "pdf": "application/pdf",
        "png": "image/png",
        "jpg": "image/jpeg",
        "jpeg": "image/jpeg",
    }
    content_type = content_type_map.get(ext, "image/jpeg")

    try:
        raw_text = extract_text_from_file(report.file_url, content_type)
        report.ocr_raw_text = raw_text
        report.ocr_status = "processed"
    except Exception as e:
        report.ocr_status = "failed"
        report.ocr_raw_text = f"OCR failed: {str(e)}"

    db.commit()
    db.refresh(report)
    return report

@app.put("/reports/{report_id}/verify", response_model=schemas.MedicalReportResponse)
def verify_report(
    report_id: int,
    data: schemas.ReportVerify,
    db: Session = Depends(get_db),
    current_patient: models.Patient = Depends(get_current_patient),
):
    report = db.query(models.MedicalReport).filter(
        models.MedicalReport.id == report_id,
        models.MedicalReport.patient_id == current_patient.id,
    ).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")

    report.parameter_name = data.parameter_name
    report.extracted_value = data.extracted_value
    report.extracted_unit = data.extracted_unit
    report.recorded_date = data.recorded_date
    report.is_verified = 1

    db.commit()
    db.refresh(report)
    return report

@app.get("/health-trends", response_model=List[schemas.TrendGroup])
def get_health_trends(
    db: Session = Depends(get_db),
    current_patient: models.Patient = Depends(get_current_patient),
):
    verified_reports = db.query(models.MedicalReport).filter(
        models.MedicalReport.patient_id == current_patient.id,
        models.MedicalReport.is_verified == 1,
    ).order_by(models.MedicalReport.recorded_date.asc()).all()

    grouped = defaultdict(list)
    for report in verified_reports:
        grouped[report.parameter_name].append(
            schemas.TrendPoint(
                value=report.extracted_value,
                unit=report.extracted_unit,
                recorded_date=report.recorded_date,
                report_id=report.id,
            )
        )

    return [
        schemas.TrendGroup(parameter_name=name, data_points=points)
        for name, points in grouped.items()
    ]