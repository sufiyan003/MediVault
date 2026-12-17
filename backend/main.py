from fastapi import FastAPI, Depends, HTTPException, UploadFile, File, Form
from storage_utils import upload_file_to_storage
from sqlalchemy import text, func
from sqlalchemy.orm import Session
from database import engine, Base, get_db
import models
import schemas
from auth_utils import hash_pin, verify_pin, create_access_token, get_current_patient, get_current_doctor_session, get_current_doctor_account, create_doctor_session_token, create_doctor_account_token
from ocr_utils import extract_text_from_file
from collections import defaultdict
from fastapi.middleware.cors import CORSMiddleware
import random
import string
from datetime import datetime, timedelta, timezone
from insight_utils import analyze_parameter_trend, DISCLAIMER
from prediction_utils import build_prediction
from report_parser import parse_ocr_text
from typing import List
from health_parameters import HEALTH_PARAMETERS
from typing import Optional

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

@app.api_route("/test-db", methods=["GET", "HEAD"])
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
    report_category: str = Form("Lab Report"),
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
        report_category=report_category,
    )
    db.add(new_report)
    db.commit()
    db.refresh(new_report)
    return new_report

@app.post("/reports/{report_id}/process-ocr", response_model=List[schemas.MedicalReportResponse])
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

    # Determine content type from original filename extension
    ext = report.original_filename.split(".")[-1].lower()

    content_type_map = {
        "pdf": "application/pdf",
        "png": "image/png",
        "jpg": "image/jpeg",
        "jpeg": "image/jpeg",
    }

    content_type = content_type_map.get(ext, "image/jpeg")

    result_reports = []

    try:
        # Extract text using OCR
        raw_text = extract_text_from_file(report.file_url, content_type)

        report.ocr_raw_text = raw_text
        report.ocr_status = "processed"

        # Auto extract ALL parameters found in the report
        suggestions = parse_ocr_text(raw_text)  # now returns a list

        if suggestions:
            # First detected parameter goes on the original report row
            first = suggestions[0]
            report.parameter_name = first.get("parameter_name")
            report.extracted_value = first.get("extracted_value")
            report.extracted_unit = first.get("extracted_unit")
            if first.get("recorded_date"):
                report.recorded_date = first["recorded_date"]

            result_reports.append(report)

            # Any additional detected parameters get their own new report rows,
            # linked to the same uploaded file, so each can be reviewed/verified separately.
            for suggestion in suggestions[1:]:
                extra_report = models.MedicalReport(
                    patient_id=current_patient.id,
                    file_url=report.file_url,
                    original_filename=report.original_filename,
                    ocr_status="processed",
                    ocr_raw_text=raw_text,
                    parameter_name=suggestion.get("parameter_name"),
                    extracted_value=suggestion.get("extracted_value"),
                    extracted_unit=suggestion.get("extracted_unit"),
                    recorded_date=suggestion.get("recorded_date"),
                )
                db.add(extra_report)
                result_reports.append(extra_report)
        else:
            # Nothing detected — still return the original report so the
            # frontend can show raw OCR text for manual entry.
            result_reports.append(report)

    except Exception as e:
        report.ocr_status = "failed"
        report.ocr_raw_text = f"OCR failed: {str(e)}"
        result_reports.append(report)

    db.commit()

    for r in result_reports:
        db.refresh(r)

    return result_reports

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

@app.delete("/reports/{report_id}")
def delete_report_datapoint(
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

    db.delete(report)
    db.commit()
    return {"detail": "Data point deleted"}

@app.get("/reports", response_model=List[schemas.ReportListItem])
def list_reports(
    category: str = None,
    db: Session = Depends(get_db),
    current_patient: models.Patient = Depends(get_current_patient),
):
    query = db.query(models.MedicalReport).filter(
        models.MedicalReport.patient_id == current_patient.id
    )

    query = query.filter(models.MedicalReport.file_url != "manual")
    
    first_ids = [
        row[0]
        for row in db.query(func.min(models.MedicalReport.id))
        .filter(
            models.MedicalReport.patient_id == current_patient.id,
            models.MedicalReport.file_url != "manual",
        )
        .group_by(models.MedicalReport.file_url)
        .all()
    ]
    query = query.filter(models.MedicalReport.id.in_(first_ids))

    if category:
        query = query.filter(models.MedicalReport.report_category == category)
    return query.order_by(models.MedicalReport.created_at.desc()).all()

@app.delete("/health-trends/{parameter_name}")
def delete_parameter_trend(
    parameter_name: str,
    db: Session = Depends(get_db),
    current_patient: models.Patient = Depends(get_current_patient),
):
    reports = db.query(models.MedicalReport).filter(
        models.MedicalReport.patient_id == current_patient.id,
        models.MedicalReport.parameter_name == parameter_name,
        models.MedicalReport.is_verified == 1,
    ).all()

    if not reports:
        raise HTTPException(status_code=404, detail="No trend data found for this parameter")

    count = len(reports)
    for report in reports:
        db.delete(report)
    db.commit()

    return {"detail": f"Deleted {count} data point(s) for '{parameter_name}'"}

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

@app.post("/doctor-access/generate-otp", response_model=schemas.OTPGenerateResponse)
def generate_otp(
    db: Session = Depends(get_db),
    current_patient: models.Patient = Depends(get_current_patient),
):
    otp_code = ''.join(random.choices(string.digits, k=6))
    expires_at = datetime.now(timezone.utc) + timedelta(minutes=10)  # OTP itself valid 10 min to be entered

    session = models.DoctorAccessSession(
        patient_id=current_patient.id,
        otp_code=otp_code,
        expires_at=expires_at,
    )
    db.add(session)
    db.commit()

    # Mock "SMS" — in a real system this would be sent via Twilio. For our demo, we log it server-side.
    print(f"[MOCK OTP] Patient {current_patient.full_name} (CNIC {current_patient.cnic}) generated OTP: {otp_code}")

    return {"otp_code": otp_code, "expires_in_minutes": 10}

DOCTOR_SESSION_MINUTES = 25

@app.post("/doctor-access/login", response_model=schemas.DoctorSessionResponse)
def doctor_login(data: schemas.DoctorLoginRequest, db: Session = Depends(get_db)):
    patient = db.query(models.Patient).filter(models.Patient.cnic == data.cnic).first()
    if not patient:
        raise HTTPException(status_code=404, detail="No patient found with this CNIC")

    otp_session = db.query(models.DoctorAccessSession).filter(
        models.DoctorAccessSession.patient_id == patient.id,
        models.DoctorAccessSession.otp_code == data.otp_code,
        models.DoctorAccessSession.is_used == 0,
    ).order_by(models.DoctorAccessSession.created_at.desc()).first()

    if not otp_session:
        raise HTTPException(status_code=401, detail="Invalid OTP code")

    if otp_session.expires_at < datetime.now(timezone.utc):
        raise HTTPException(status_code=401, detail="OTP code has expired")

    # Mark OTP as used, issue a session token valid for 25 minutes
    otp_session.is_used = 1
    session_token = create_access_token(
        data={"sub": str(patient.id), "type": "doctor_session"},
    )
    # Override expiry specifically for doctor sessions (25 min, not the 7-day patient token expiry)
    from jose import jwt
    import os
    payload = {
        "sub": str(patient.id),
        "type": "doctor_session",
        "exp": datetime.utcnow() + timedelta(minutes=DOCTOR_SESSION_MINUTES),
    }
    session_token = jwt.encode(payload, os.getenv("JWT_SECRET_KEY"), algorithm="HS256")

    otp_session.session_token = session_token
    db.commit()

    return {
        "session_token": session_token,
        "patient_name": patient.full_name,
        "expires_in_minutes": DOCTOR_SESSION_MINUTES,
    }

@app.get("/doctor-access/patient-data", response_model=schemas.DoctorPatientView)
def get_patient_data_for_doctor(
    db: Session = Depends(get_db),
    patient: models.Patient = Depends(get_current_doctor_session),
):
    logs = db.query(models.HealthLog).filter(
        models.HealthLog.patient_id == patient.id
    ).order_by(models.HealthLog.created_at.desc()).all()

    verified_reports = db.query(models.MedicalReport).filter(
        models.MedicalReport.patient_id == patient.id,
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
    trends = [
        schemas.TrendGroup(parameter_name=name, data_points=points)
        for name, points in grouped.items()
    ]

    insights = []
    for g in trends:
        item = analyze_parameter_trend(g.parameter_name, g.data_points)
        item["forecast"], item["precaution"] = build_prediction(g.parameter_name, g.data_points, item["observation_level"])
        insights.append(item)

    return {
        "patient_name": patient.full_name,
        "cnic": patient.cnic,
        "date_of_birth": patient.date_of_birth,
        "gender": patient.gender,
        "health_logs": logs,
        "health_trends": trends,
        "insights": insights,
        "pregnancy": _pregnancy_info(
            db.query(models.PregnancyProfile).filter(models.PregnancyProfile.patient_id == patient.id).first()
        ),
    }

@app.get("/health-insights", response_model=schemas.HealthInsightsResponse)
def get_health_insights(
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

    insights = []
    for name, points in grouped.items():
        item = analyze_parameter_trend(name, points)
        item["forecast"], item["precaution"] = build_prediction(name, points, item["observation_level"])
        insights.append(item)
    return {"insights": insights, "disclaimer": DISCLAIMER}

@app.post("/prescriptions", response_model=schemas.PrescriptionResponse)
def create_prescription(
    data: schemas.PrescriptionCreate,
    db: Session = Depends(get_db),
    patient: models.Patient = Depends(get_current_doctor_session),
):
    new_prescription = models.Prescription(
        patient_id=patient.id,
        doctor_name=data.doctor_name,
        medicines=data.medicines,
        dosage=data.dosage,
        instructions=data.instructions,
        notes=data.notes,
        prescription_date=data.prescription_date,
    )
    db.add(new_prescription)
    db.commit()
    db.refresh(new_prescription)
    return new_prescription


@app.get("/prescriptions", response_model=List[schemas.PrescriptionResponse])
def list_prescriptions(
    db: Session = Depends(get_db),
    current_patient: models.Patient = Depends(get_current_patient),
):
    return db.query(models.Prescription).filter(
        models.Prescription.patient_id == current_patient.id
    ).order_by(models.Prescription.created_at.desc()).all()

@app.post("/doctor/login", response_model=schemas.DoctorAccountToken)
def doctor_account_login(data: schemas.DoctorAccountLogin, db: Session = Depends(get_db)):
    doctor = db.query(models.Doctor).filter(models.Doctor.username == data.username.strip().lower()).first()
    if not doctor or not verify_pin(data.pin, doctor.pin_hash):
        raise HTTPException(status_code=401, detail="Invalid username or PIN")
    return {
        "access_token": create_doctor_account_token(doctor.id),
        "full_name": doctor.full_name,
        "domain": doctor.domain,
    }

def _linked_patient_dict(p: models.Patient):
    return {"patient_id": p.id, "full_name": p.full_name, "cnic": p.cnic,
            "gender": p.gender, "date_of_birth": p.date_of_birth}

@app.get("/doctor/patients", response_model=List[schemas.LinkedPatient])
def doctor_list_patients(
    db: Session = Depends(get_db),
    doctor: models.Doctor = Depends(get_current_doctor_account),
):
    rows = db.query(models.Patient).join(
        models.DoctorPatient, models.DoctorPatient.patient_id == models.Patient.id
    ).filter(models.DoctorPatient.doctor_id == doctor.id).order_by(models.Patient.full_name).all()
    return [_linked_patient_dict(p) for p in rows]

@app.post("/doctor/patients/link", response_model=schemas.LinkedPatient)
def doctor_link_patient(
    data: schemas.DoctorLinkRequest,
    db: Session = Depends(get_db),
    doctor: models.Doctor = Depends(get_current_doctor_account),
):
    patient = db.query(models.Patient).filter(models.Patient.cnic == data.cnic).first()
    if not patient:
        raise HTTPException(status_code=404, detail="No patient found with this CNIC")

    otp_session = db.query(models.DoctorAccessSession).filter(
        models.DoctorAccessSession.patient_id == patient.id,
        models.DoctorAccessSession.otp_code == data.otp_code,
        models.DoctorAccessSession.is_used == 0,
    ).order_by(models.DoctorAccessSession.created_at.desc()).first()
    if not otp_session:
        raise HTTPException(status_code=401, detail="Invalid OTP code")
    if otp_session.expires_at < datetime.now(timezone.utc):
        raise HTTPException(status_code=401, detail="OTP code has expired")

    otp_session.is_used = 1
    exists = db.query(models.DoctorPatient).filter(
        models.DoctorPatient.doctor_id == doctor.id,
        models.DoctorPatient.patient_id == patient.id,
    ).first()
    if not exists:
        db.add(models.DoctorPatient(doctor_id=doctor.id, patient_id=patient.id))
    db.commit()
    return _linked_patient_dict(patient)

@app.post("/doctor/patients/{patient_id}/open", response_model=schemas.DoctorSessionResponse)
def doctor_open_patient(
    patient_id: int,
    db: Session = Depends(get_db),
    doctor: models.Doctor = Depends(get_current_doctor_account),
):
    link = db.query(models.DoctorPatient).filter(
        models.DoctorPatient.doctor_id == doctor.id,
        models.DoctorPatient.patient_id == patient_id,
    ).first()
    patient = db.query(models.Patient).filter(models.Patient.id == patient_id).first()
    if not link or not patient:
        raise HTTPException(status_code=403, detail="This patient has not granted you access")
    return {
        "session_token": create_doctor_session_token(patient.id, DOCTOR_SESSION_MINUTES),
        "patient_name": patient.full_name,
        "expires_in_minutes": DOCTOR_SESSION_MINUTES,
    }

@app.get("/my-doctors", response_model=List[schemas.MyDoctor])
def list_my_doctors(
    db: Session = Depends(get_db),
    current_patient: models.Patient = Depends(get_current_patient),
):
    rows = db.query(models.DoctorPatient, models.Doctor).join(
        models.Doctor, models.Doctor.id == models.DoctorPatient.doctor_id
    ).filter(models.DoctorPatient.patient_id == current_patient.id).all()
    return [{"link_id": link.id, "full_name": doc.full_name, "domain": doc.domain} for link, doc in rows]

@app.delete("/my-doctors/{link_id}")
def revoke_doctor_access(
    link_id: int,
    db: Session = Depends(get_db),
    current_patient: models.Patient = Depends(get_current_patient),
):
    link = db.query(models.DoctorPatient).filter(
        models.DoctorPatient.id == link_id,
        models.DoctorPatient.patient_id == current_patient.id,
    ).first()
    if not link:
        raise HTTPException(status_code=404, detail="Doctor link not found")
    db.delete(link)
    db.commit()
    return {"message": "Doctor access removed"}

@app.post("/readings")
def add_manual_readings(
    data: schemas.ReadingsCreate,
    db: Session = Depends(get_db),
    current_patient: models.Patient = Depends(get_current_patient),
):
    units = {p["name"]: p["unit"] for p in HEALTH_PARAMETERS}
    today_limit = (datetime.now(timezone.utc) + timedelta(days=1)).date()
    rows = []
    for r in data.readings:
        if r.parameter_name not in units:
            raise HTTPException(status_code=400, detail=f"Unknown parameter: {r.parameter_name}")
        try:
            value = float(r.extracted_value)
        except ValueError:
            raise HTTPException(status_code=400, detail=f"Invalid value for {r.parameter_name}")
        if value <= 0 or value > 100000:
            raise HTTPException(status_code=400, detail=f"Value out of range for {r.parameter_name}")
        try:
            d = datetime.strptime(r.recorded_date, "%Y-%m-%d").date()
        except ValueError:
            raise HTTPException(status_code=400, detail="Date must be in YYYY-MM-DD format")
        if d > today_limit:
            raise HTTPException(status_code=400, detail="Date cannot be in the future")
        rows.append(models.MedicalReport(
            patient_id=current_patient.id,
            file_url="manual",
            original_filename="Manual entry",
            ocr_status="processed",
            extracted_value=r.extracted_value.strip(),
            extracted_unit=units[r.parameter_name],
            parameter_name=r.parameter_name,
            recorded_date=r.recorded_date,
            is_verified=1,
            report_category="Manual Entry",
        ))
    db.add_all(rows)
    db.commit()
    return {"detail": f"Saved {len(rows)} reading(s)"}

def _pregnancy_info(profile):
    if not profile:
        return None
    lmp = datetime.strptime(profile.lmp, "%Y-%m-%d").date()
    today = datetime.now(timezone.utc).date()
    weeks, days = divmod(max((today - lmp).days, 0), 7)
    trimester = 1 if weeks < 14 else (2 if weeks < 28 else 3)
    return {
        "lmp": profile.lmp,
        "edd": (lmp + timedelta(days=280)).isoformat(),
        "weeks": weeks,
        "days": days,
        "trimester": trimester,
    }

@app.get("/pregnancy", response_model=Optional[schemas.PregnancyInfo])
def get_pregnancy(
    db: Session = Depends(get_db),
    current_patient: models.Patient = Depends(get_current_patient),
):
    profile = db.query(models.PregnancyProfile).filter(
        models.PregnancyProfile.patient_id == current_patient.id
    ).first()
    return _pregnancy_info(profile)

@app.put("/pregnancy", response_model=schemas.PregnancyInfo)
def set_pregnancy(
    data: schemas.PregnancyIn,
    db: Session = Depends(get_db),
    current_patient: models.Patient = Depends(get_current_patient),
):
    try:
        lmp = datetime.strptime(data.lmp, "%Y-%m-%d").date()
    except ValueError:
        raise HTTPException(status_code=400, detail="Date must be in YYYY-MM-DD format")
    today = datetime.now(timezone.utc).date()
    if lmp > today:
        raise HTTPException(status_code=400, detail="Date cannot be in the future")
    if (today - lmp).days > 300:
        raise HTTPException(status_code=400, detail="This date is more than 43 weeks ago. Please check it.")
    profile = db.query(models.PregnancyProfile).filter(
        models.PregnancyProfile.patient_id == current_patient.id
    ).first()
    if profile:
        profile.lmp = data.lmp
    else:
        profile = models.PregnancyProfile(patient_id=current_patient.id, lmp=data.lmp)
        db.add(profile)
    db.commit()
    db.refresh(profile)
    return _pregnancy_info(profile)

@app.delete("/pregnancy")
def delete_pregnancy(
    db: Session = Depends(get_db),
    current_patient: models.Patient = Depends(get_current_patient),
):
    profile = db.query(models.PregnancyProfile).filter(
        models.PregnancyProfile.patient_id == current_patient.id
    ).first()
    if profile:
        db.delete(profile)
        db.commit()
    return {"detail": "Pregnancy profile removed"}