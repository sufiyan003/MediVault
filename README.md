# MediVault

**A Digital Patient Health Portal with Secure Medical Record Management and Health Trend Analysis**

Final Year Project, Department of Computer Science, UBIT, University of Karachi

MediVault is a CNIC-based health portal where patients keep their own medical records on their phone, track health values over time, and share them with a doctor through a secure, time-limited code. Doctors get temporary access only when the patient allows it.

> This is an academic prototype. It does not diagnose any condition and is not a clinically validated product.

## Team

| Name | Role |
|---|---|
| Muhammad Sufiyan Siddiqui | Backend, mobile app, doctor dashboard, deployment |
| Syed Mustafa Ali | Team member |
| Rameen Farhan | Team member |
| Shafaq Zehra | Team member |

**Supervisors:** Dr. Nadeem Mahmood, Mr. Mukesh Kumar Rathi

## Problem

In many healthcare settings in Pakistan, patient records still live on paper or in separate systems. Patients carry folders between doctors, repeat tests, and doctors often decide without a full history. MediVault gives the patient one portable digital record, identified by CNIC, that they control.

## Features (FYP-1)

**Patient mobile app**
- CNIC and PIN registration and login (bcrypt-hashed PINs, JWT sessions)
- Health logs for medicines and appointments (add, edit, delete)
- Upload reports from camera, gallery or PDF in 7 categories: Lab Report, Prescription, X-Ray, MRI, CT Scan, Ultrasound, Other
- OCR with automatic detection of parameter, value and unit from lab reports (45+ parameters across diabetes, lipid, CBC, kidney, liver, thyroid and vitamins)
- Manual review step: the patient confirms or corrects every extracted value before it is saved
- Trend charts per parameter: bar chart for 2 to 5 readings, line chart for 6+, latest reading highlighted
- Rule-based health insights with Low, Normal, High and Critical levels
- Delete a single reading or a whole parameter trend
- My Reports screen (all uploads) and My Prescriptions screen (read-only)
- Doctor Access screen to generate a one-time code

**Doctor web dashboard**
- Login with patient CNIC and one-time code
- 25-minute session with a live countdown and automatic logout
- View patient profile, health logs and trend charts
- Create digital prescriptions that appear in the patient's app

**Backend**
- Single FastAPI REST API for both clients
- Separate JWT token types for patients and doctors, so one can never be used as the other
- Every patient query is scoped to the logged-in patient only
- Deployed on Render using Docker

## Health Insights (rule-based, no ML, no diagnosis)

The insights module reads verified readings and produces plain observations:

| Readings | Output |
|---|---|
| 1 | Not enough historical data |
| 2 | Percentage change versus the previous reading |
| 3 or more | Increasing, decreasing or fluctuating pattern with overall percentage change |

Each latest reading is also classified against a parameter-specific range:

| Level | Meaning (example: Fasting Blood Glucose, mg/dL) |
|---|---|
| Low | below 70 |
| Normal | 70 to 99 |
| High | 100 to 125 |
| Critical | 126 and above |

Every message ends with: *"This is not a medical diagnosis. Consult a healthcare professional."* Adding a new parameter only needs one entry in `insight_utils.py`.

## Doctor Access Flow

1. Patient taps **Generate Access Code** in the app and gets a 6-digit, single-use code.
2. Patient shares the code with the doctor.
3. Doctor enters the patient's CNIC and the code on the dashboard.
4. Backend checks the code (correct, unused, not expired) and issues a 25-minute doctor session token.
5. Doctor views the record and can issue a prescription.
6. Access ends automatically when the timer reaches zero. The backend also rejects the expired token on its own, independent of the browser.

## Tech Stack

| Layer | Technology |
|---|---|
| Mobile app | React Native (Expo SDK 54), TypeScript |
| Doctor dashboard | Next.js, TypeScript, Tailwind CSS, Recharts |
| Backend | FastAPI (Python), SQLAlchemy |
| Database | PostgreSQL (Supabase) |
| File storage | Supabase Storage |
| OCR | Tesseract, Poppler (PDF to image) |
| Auth | JWT (python-jose), bcrypt (Passlib) |
| Charts (mobile) | react-native-chart-kit |
| Deployment | Docker, Render |

## Technology Substitutions

| Originally proposed | Used instead | Reason |
|---|---|---|
| Firebase Storage | Supabase Storage | Firebase required a billing upgrade, and Supabase was already used for the database |
| Google Vision API | Tesseract OCR | Avoids a cloud billing requirement. OCR sits behind one function so it can be swapped later |
| Twilio SMS OTP | In-app OTP delivery | OTP generation, single use and expiry are fully real, only the SMS transport is skipped |
| THII (ML risk score) | Rule-based insights | Scope was narrowed to trend observation with no prediction or diagnosis |

## Project Structure

```
MediVault/
├── backend/
│   ├── main.py              # All API routes
│   ├── models.py            # SQLAlchemy models
│   ├── schemas.py           # Pydantic schemas
│   ├── database.py          # DB connection
│   ├── auth_utils.py        # PIN hashing, JWT, auth dependencies
│   ├── storage_utils.py     # Supabase Storage upload
│   ├── ocr_utils.py         # Tesseract OCR (swappable)
│   ├── report_parser.py     # Parameter, value and unit detection from OCR text
│   ├── health_parameters.py # Parameter list with aliases
│   ├── insight_utils.py     # Rule-based trend insights
│   └── Dockerfile
├── mobile-app/
│   ├── screens/             # Login, Register, Home, HealthLogs, UploadReport,
│   │                        # Trends, MyReports, MyPrescriptions, DoctorAccess
│   ├── services/            # api.ts, healthParameters.ts
│   └── assets/logo.png
├── doctor-dashboard/
│   ├── app/page.tsx                 # Doctor login (CNIC + code)
│   ├── app/patient-view/page.tsx    # Patient data, charts, prescriptions
│   └── lib/api.ts
└── README.md
```

## API Overview

| Method and path | Auth | Purpose |
|---|---|---|
| POST `/register` | none | Create patient account |
| POST `/login` | none | CNIC and PIN, returns JWT |
| GET `/me` | patient | Current profile |
| POST, GET `/health-logs` | patient | Create and list logs |
| PUT, DELETE `/health-logs/{id}` | patient | Edit and delete a log |
| POST `/reports/upload` | patient | Upload a file with category |
| GET `/reports` | patient | List all uploads |
| POST `/reports/{id}/process-ocr` | patient | Run OCR and auto-detect values |
| PUT `/reports/{id}/verify` | patient | Save confirmed values |
| DELETE `/reports/{id}` | patient | Delete one reading |
| GET `/health-trends` | patient | Grouped trend data |
| DELETE `/health-trends/{parameter}` | patient | Delete a whole trend |
| GET `/health-insights` | patient | Rule-based observations |
| POST `/doctor-access/generate-otp` | patient | Generate one-time code |
| POST `/doctor-access/login` | code | Doctor login, 25-minute session |
| GET `/doctor-access/patient-data` | doctor | Logs and trends for the dashboard |
| POST `/prescriptions` | doctor | Create a prescription |
| GET `/prescriptions` | patient | List own prescriptions |

Interactive docs are available at `/docs` on the running backend.

## Setup

### Prerequisites
- Node.js 22+
- Python 3.13
- Tesseract OCR and Poppler installed (Windows: UB-Mannheim Tesseract build)
- Expo Go on an Android or iOS phone (SDK 54)

### Backend

```bash
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1        # Windows
pip install -r requirements.txt
```

Create `backend/.env`:

```
DATABASE_URL=postgresql://...            # Supabase session pooler string
JWT_SECRET_KEY=<random hex string>
SUPABASE_URL=https://<project>.supabase.co
SUPABASE_SERVICE_KEY=<service_role JWT key>
TESSERACT_CMD=tesseract                  # full path on Windows
POPPLER_PATH=                            # leave empty on Linux
```

Run:

```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

Tables are created automatically on startup. If you add a column to an existing table, run the `ALTER TABLE` in the Supabase SQL editor.

### Mobile app

```bash
cd mobile-app
npm install
npx expo start
```

Set the backend URL in `mobile-app/services/api.ts`. Scan the QR code with Expo Go.

### Doctor dashboard

```bash
cd doctor-dashboard
npm install
npm run dev
```

Set the backend URL in `doctor-dashboard/lib/api.ts`, then open `http://localhost:3000`.

## Known Limitations

- Doctor codes are shown in the patient app instead of being sent by SMS
- CORS is open (`*`) and patient tokens last 7 days, both for development convenience
- OCR detects one parameter per report
- Render free tier sleeps after idle time, so the first request can take up to a minute
- No automated test suite yet, testing so far has been manual end to end

## Planned for FYP-2

- Real SMS OTP delivery
- Multi-parameter OCR extraction and date auto-detection
- ML-based anomaly detection per patient (non-diagnostic)
- Reminders, PDF health summary, family profiles
- Automated tests and security hardening

## Disclaimer

MediVault is a university project. Health observations are simple pattern descriptions and are not medical advice or diagnosis. Always consult a qualified healthcare professional.
