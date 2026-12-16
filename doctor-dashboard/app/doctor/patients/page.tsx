'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import api from '@/lib/api';

type LinkedPatient = {
  patient_id: number;
  full_name: string;
  cnic: string;
  gender?: string | null;
  date_of_birth?: string | null;
};

const errorText = (err: unknown, fallback: string) => {
  const detail =
    err && typeof err === 'object' && 'response' in err
      ? (err as { response?: { data?: { detail?: string } } }).response?.data?.detail
      : undefined;
  return detail || fallback;
};

const DOMAIN_LABEL: Record<string, string> = {
  cardiac: 'Cardiac / Diabetes',
  gynae: 'Gynaecology',
};

export default function DoctorPatientsPage() {
  const router = useRouter();
  const [patients, setPatients] = useState<LinkedPatient[]>([]);
  const [doctorName, setDoctorName] = useState('');
  const [domain, setDomain] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cnic, setCnic] = useState('');
  const [otp, setOtp] = useState('');
  const [linking, setLinking] = useState(false);
  const [search, setSearch] = useState('');

  const authHeader = (token: string) => ({ headers: { Authorization: `Bearer ${token}` } });

  const logout = () => {
    sessionStorage.clear();
    router.push('/doctor');
  };

  const loadPatients = async (token: string) => {
    try {
      const res = await api.get('/doctor/patients', authHeader(token));
      setPatients(res.data);
    } catch (err) {
      const status = (err as { response?: { status?: number } }).response?.status;
      if (status === 401) {
        logout();
        return;
      }
      setError(errorText(err, 'Could not load patients. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const token = sessionStorage.getItem('doctor_account_token');
    if (!token) {
      router.push('/doctor');
      return;
    }
    setDoctorName(sessionStorage.getItem('doctor_name') || '');
    setDomain(sessionStorage.getItem('doctor_domain') || '');
    loadPatients(token);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const token = sessionStorage.getItem('doctor_account_token');
    if (!token) {
      router.push('/doctor');
      return;
    }
    if (!cnic || !otp) {
      setError('Enter the patient CNIC and the one-time code.');
      return;
    }
    setLinking(true);
    try {
      await api.post('/doctor/patients/link', { cnic, otp_code: otp }, authHeader(token));
      setCnic('');
      setOtp('');
      await loadPatients(token);
    } catch (err) {
      setError(errorText(err, 'Could not add the patient.'));
    } finally {
      setLinking(false);
    }
  };

  const openPatient = async (p: LinkedPatient) => {
    setError('');
    const token = sessionStorage.getItem('doctor_account_token');
    if (!token) {
      router.push('/doctor');
      return;
    }
    try {
      const res = await api.post(`/doctor/patients/${p.patient_id}/open`, {}, authHeader(token));
      const { session_token, patient_name, expires_in_minutes } = res.data;
      sessionStorage.setItem('doctor_session_token', session_token);
      sessionStorage.setItem('patient_name', patient_name);
      sessionStorage.setItem('session_expires_at', String(Date.now() + expires_in_minutes * 60 * 1000));
      router.push('/patient-view');
    } catch (err) {
      setError(errorText(err, 'Could not open this patient.'));
    }
  };

  const shown = patients.filter(
    (p) =>
      p.full_name.toLowerCase().includes(search.toLowerCase()) || p.cnic.includes(search)
  );

  return (
    <div className="min-h-screen bg-[#F7F9FC] p-6">
      <div className="max-w-3xl mx-auto">
        <div className="flex justify-between items-center mb-6 bg-white rounded-2xl shadow-[0_4px_20px_rgba(15,42,92,0.06)] p-5">
          <div className="flex items-center gap-3">
            <Image src="/logo.png" alt="MediVault" width={44} height={44} />
            <div>
              <h1 className="text-lg font-bold text-[#0F1B2E]">{doctorName || 'Doctor'}</h1>
              <p className="text-xs text-[#5A6B7D]">{DOMAIN_LABEL[domain] || domain}</p>
            </div>
          </div>
          <button
            onClick={logout}
            className="text-sm font-bold text-[#C62828] border-[1.5px] border-[#F0C4C4] rounded-xl px-4 py-2 hover:bg-[#FDF3F3] transition"
          >
            Log out
          </button>
        </div>

        <div className="bg-white rounded-2xl shadow-[0_4px_20px_rgba(15,42,92,0.06)] p-5 mb-6">
          <h2 className="text-base font-bold text-[#0F1B2E] mb-1">Add a patient</h2>
          <p className="text-xs text-[#5A6B7D] mb-4">
            Ask the patient to generate a code in the MediVault app (Doctor Access), then enter their CNIC and
            code here. This is needed only once per patient.
          </p>
          <form onSubmit={handleLink} className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={cnic}
              onChange={(e) => setCnic(e.target.value)}
              placeholder="Patient CNIC"
              className="flex-1 border-[1.5px] border-[#E2E8F0] bg-[#F7F9FC] rounded-2xl px-4 py-3 text-[#0F1B2E] placeholder-[#A0AAB8] focus:outline-none focus:ring-2 focus:ring-[#14B8B0] focus:border-transparent transition"
            />
            <input
              type="text"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder="6-digit code"
              maxLength={6}
              className="sm:w-40 border-[1.5px] border-[#E2E8F0] bg-[#F7F9FC] rounded-2xl px-4 py-3 text-[#0F1B2E] placeholder-[#A0AAB8] tracking-[0.2em] font-semibold focus:outline-none focus:ring-2 focus:ring-[#14B8B0] focus:border-transparent transition"
            />
            <button
              type="submit"
              disabled={linking}
              className="bg-[#0F2A5C] hover:bg-[#0C2249] text-white rounded-2xl px-6 py-3 font-bold transition disabled:opacity-60"
            >
              {linking ? 'Adding...' : 'Add'}
            </button>
          </form>
        </div>

        {error && (
          <div className="bg-[#FDECEA] rounded-xl px-4 py-3 mb-6">
            <p className="text-[#B71C1C] text-sm font-medium">{error}</p>
          </div>
        )}

        <div className="bg-white rounded-2xl shadow-[0_4px_20px_rgba(15,42,92,0.06)] p-5">
          <div className="flex items-center justify-between mb-4 gap-3">
            <h2 className="text-base font-bold text-[#0F1B2E]">My Patients ({patients.length})</h2>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or CNIC"
              className="w-56 border-[1.5px] border-[#E2E8F0] bg-[#F7F9FC] rounded-xl px-3 py-2 text-sm text-[#0F1B2E] placeholder-[#A0AAB8] focus:outline-none focus:ring-2 focus:ring-[#14B8B0] transition"
            />
          </div>

          {loading ? (
            <p className="text-sm text-[#5A6B7D]">Loading patients...</p>
          ) : shown.length === 0 ? (
            <p className="text-sm text-[#5A6B7D]">No patients yet. Add one using the form above.</p>
          ) : (
            <div className="space-y-3">
              {shown.map((p) => (
                <div
                  key={p.patient_id}
                  className="flex items-center justify-between border border-[#E2E8F0] rounded-xl p-4"
                >
                  <div>
                    <p className="font-semibold text-[#0F1B2E] text-sm">{p.full_name}</p>
                    <p className="text-xs text-[#5A6B7D]">
                      CNIC: {p.cnic}
                      {p.gender ? ` | ${p.gender}` : ''}
                      {p.date_of_birth ? ` | DOB: ${p.date_of_birth}` : ''}
                    </p>
                  </div>
                  <button
                    onClick={() => openPatient(p)}
                    className="bg-[#14B8B0] hover:bg-[#0E9E97] text-white rounded-xl px-4 py-2 text-sm font-bold transition"
                  >
                    Open
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}