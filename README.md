# MediVault — AI-Powered Temporal Patient Health Portal

Final Year Project — Department of Computer Science, UBIT, University of Karachi

## Team
- Muhammad Sufiyan Siddiqui
- Syed Mustafa Ali
- Rameen Farhan
- Shafaq Zehra

**Supervisors:** Dr. Nadeem Mahmood, Mr. Mukesh Kumar Rathi

## Overview
MediVault is a CNIC-based digital health portal that lets patients manage their medical records,
track health trends over time, and securely share access with doctors. See `Proposal.pdf` for
full project details.

## Tech Stack
| Layer | Technology |
|---|---|
| Mobile App | React Native (Expo, TypeScript) |
| Doctor Dashboard | Next.js 14 (TypeScript) |
| Backend | FastAPI (Python) |
| Database | PostgreSQL (Supabase) |
| File Storage | Firebase Storage |
| OCR | Google Vision API |
| Auth | JWT + Mock OTP (demo) |
| AI Module | Rule-based THII prototype (swappable for XGBoost later) |

## Project Structure

MediVault/
├── backend/            # FastAPI backend
├── mobile-app/         # React Native (Expo) patient app
├── doctor-dashboard/    # Next.js doctor web dashboard
└── README.md

## Prerequisites
- Node.js v22+
- Python 3.13+
- Git
- Expo Go app (Android/iOS) for mobile testing

## Backend Setup
```bash
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1      # Windows
pip install -r requirements.txt
uvicorn main:app --reload
```
Server runs at `http://127.0.0.1:8000` — API docs at `http://127.0.0.1:8000/docs`

## Status
🚧 Under active development — 7-day MVP sprint ahead of internal assessment.

### Scope Notes
- **THII risk score:** implemented as a rule-based prototype for this phase (thresholds on
  health parameters), designed with a swappable interface so it can later be replaced by the
  proposed XGBoost model without changing the rest of the app.
- **OTP verification:** implemented as a mock flow (backend generates and logs a 6-digit code)
  to avoid third-party SMS integration delays. Verification and 25-minute session timeout logic
  work exactly as they would with real SMS delivery.