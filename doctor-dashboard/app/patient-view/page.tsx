'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import api from '@/lib/api';
import {
  LineChart, Line, BarChart, Bar, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';

type HealthLog = {
  id: number;
  log_type: string;
  medicine_name?: string;
  dosage?: string;
  doctor_name?: string;
  appointment_date?: string;
  notes?: string;
  created_at: string;
};

type TrendPoint = {
  value: string;
  unit?: string;
  recorded_date: string;
};

type TrendGroup = {
  parameter_name: string;
  data_points: TrendPoint[];
};

type HealthInsight = {
  parameter_name: string;
  observation_level: string;
  message: string;
  forecast?: string | null;
  precaution?: string | null;
};

type PregnancyInfo = {
  lmp: string;
  edd: string;
  weeks: number;
  days: number;
  trimester: number;
};

type PatientData = {
  patient_name: string;
  cnic: string;
  date_of_birth?: string;
  gender?: string;
  health_logs: HealthLog[];
  health_trends: TrendGroup[];
  insights?: HealthInsight[];
  pregnancy?: PregnancyInfo | null;
};

const LATEST_COLOR = '#0F2A5C';
const PREVIOUS_COLOR = '#A8C9E8';

const LEVEL_COLORS: Record<string, { bg: string; text: string }> = {
  Low: { bg: '#E3F2FD', text: '#1565C0' },
  Normal: { bg: '#E0F7F5', text: '#0E7A73' },
  High: { bg: '#FFF3E0', text: '#E65100' },
  Critical: { bg: '#FDECEA', text: '#B71C1C' },
};

type DotRenderProps = {
  cx?: number;
  cy?: number;
  index?: number;
};

export default function PatientViewPage() {
  const [data, setData] = useState<PatientData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const router = useRouter();

  const [showPrescriptionForm, setShowPrescriptionForm] = useState(false);
  const [rxDoctorName, setRxDoctorName] = useState('');
  const [rxMedicines, setRxMedicines] = useState('');
  const [rxDosage, setRxDosage] = useState('');
  const [rxInstructions, setRxInstructions] = useState('');
  const [rxNotes, setRxNotes] = useState('');
  const [rxDate, setRxDate] = useState('');
  const [rxSaving, setRxSaving] = useState(false);

  const endPatientSession = () => {
  const account = sessionStorage.getItem('doctor_account_token');
  const name = sessionStorage.getItem('doctor_name');
  const docDomain = sessionStorage.getItem('doctor_domain');
  sessionStorage.clear();
  if (account) {
    sessionStorage.setItem('doctor_account_token', account);
    if (name) sessionStorage.setItem('doctor_name', name);
    if (docDomain) sessionStorage.setItem('doctor_domain', docDomain);
    router.push('/doctor/patients');
  } else {
    router.push('/');
  }
  };

  const handleSessionExpired = () => {
    alert('Your 25-minute access session has expired.');
    endPatientSession();
  };

  const fetchPatientData = async (token: string) => {
    try {
      const response = await api.get('/doctor-access/patient-data', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setData(response.data);
    } catch (err) {
      setError('Session invalid or expired. Please log in again.');
      setTimeout(() => endPatientSession(), 2000);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const token = sessionStorage.getItem('doctor_session_token');
    const expiresAt = sessionStorage.getItem('session_expires_at');

    if (!token || !expiresAt) {
      router.push('/');
      return;
    }

    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchPatientData(token);

    const interval = setInterval(() => {
      const remaining = Number(expiresAt) - Date.now();
      if (remaining <= 0) {
        clearInterval(interval);
        handleSessionExpired();
      } else {
        setTimeLeft(remaining);
      }
    }, 1000);

    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleLogout = () => {
    endPatientSession();
  };

  const formatTime = (ms: number) => {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const handleCreatePrescription = async () => {
    const token = sessionStorage.getItem('doctor_session_token');
    if (!rxDoctorName || !rxMedicines || !rxDate) {
      alert('Doctor name, medicines, and date are required.');
      return;
    }
    setRxSaving(true);
    try {
      await api.post(
        '/prescriptions',
        {
          doctor_name: rxDoctorName,
          medicines: rxMedicines,
          dosage: rxDosage,
          instructions: rxInstructions,
          notes: rxNotes,
          prescription_date: rxDate,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert('Prescription saved successfully.');
      setShowPrescriptionForm(false);
      setRxDoctorName('');
      setRxMedicines('');
      setRxDosage('');
      setRxInstructions('');
      setRxNotes('');
      setRxDate('');
    } catch (err) {
      alert('Could not save prescription. Please try again.');
    } finally {
      setRxSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F9FC]">
        <p className="text-[#5A6B7D] font-medium">Loading patient data...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F9FC]">
        <p className="text-[#B71C1C] font-medium">{error}</p>
      </div>
    );
  }

  if (!data) return null;

  const urgentTime = timeLeft < 60000;

  return (
    <div className="min-h-screen bg-[#F7F9FC] p-6">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-6 bg-white rounded-2xl shadow-[0_4px_20px_rgba(15,42,92,0.06)] p-5">
          <div className="flex items-center gap-3">
            <Image src="/logo.png" alt="MediVault" width={44} height={44} />
            <div>
              <h1 className="text-lg font-bold text-[#0F1B2E]">{data.patient_name}</h1>
              <p className="text-xs text-[#5A6B7D]">
                CNIC: {data.cnic} {data.gender ? `· ${data.gender}` : ''} {data.date_of_birth ? `· DOB: ${data.date_of_birth}` : ''}
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs text-[#A0AAB8] mb-1">Session expires in</p>
            <p className={`text-lg font-mono font-bold ${urgentTime ? 'text-[#B71C1C]' : 'text-[#0F2A5C]'}`}>
              {formatTime(timeLeft)}
            </p>
          </div>
        </div>
        
        {data.pregnancy && (
          <div className="bg-white rounded-2xl shadow-[0_4px_20px_rgba(15,42,92,0.06)] p-5 mb-6 border-l-4 border-[#14B8B0]">
            <h2 className="text-base font-bold text-[#0F1B2E] mb-1">Pregnancy</h2>
            <p className="text-sm font-semibold text-[#0F1B2E]">
              Week {data.pregnancy.weeks} + {data.pregnancy.days} days | Trimester {data.pregnancy.trimester}
            </p>
            <p className="text-sm text-[#5A6B7D]">
              LMP {data.pregnancy.lmp} | Estimated due date {data.pregnancy.edd}
            </p>
          </div>
        )}

                {/* Clinical Summary */}
        {data.insights && data.insights.length > 0 && (
          <div className="bg-white rounded-2xl shadow-[0_4px_20px_rgba(15,42,92,0.06)] p-5 mb-6">
            <h2 className="text-base font-bold text-[#0F1B2E] mb-4">Clinical Summary</h2>
            <div className="space-y-3">
              {data.insights.map((ins) => {
                const c = LEVEL_COLORS[ins.observation_level] ?? LEVEL_COLORS.Normal;
                return (
                  <div key={ins.parameter_name} className="rounded-xl p-4" style={{ backgroundColor: c.bg }}>
                    <div className="flex items-center justify-between mb-1">
                      <p className="font-semibold text-sm text-[#0F1B2E]">{ins.parameter_name}</p>
                      <span className="text-xs font-bold text-white px-3 py-1 rounded-full" style={{ backgroundColor: c.text }}>
                        {ins.observation_level}
                      </span>
                    </div>
                    <p className="text-sm" style={{ color: c.text }}>{ins.message}</p>
                    {ins.forecast && (
                      <p className="text-sm text-[#0F1B2E] mt-2 pl-3 border-l-4 border-[#14B8B0]">
                        <span className="font-bold text-[#0E7A73] text-xs">PREDICTION </span>{ins.forecast}
                      </p>
                    )}
                    {ins.precaution && (
                      <p className="text-sm text-[#0F1B2E] mt-2 pl-3 border-l-4 border-[#E65100]">
                        <span className="font-bold text-[#E65100] text-xs">PRECAUTION </span>{ins.precaution}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
            <p className="text-xs italic text-[#A0AAB8] mt-3">Automated trend observations, not a diagnosis.</p>
          </div>
        )}

        {/* Health Trends */}
        <div className="bg-white rounded-2xl shadow-[0_4px_20px_rgba(15,42,92,0.06)] p-5 mb-6">
          <h2 className="text-base font-bold text-[#0F1B2E] mb-4">📈 Health Trends</h2>
          {data.health_trends.length === 0 ? (
            <p className="text-[#A0AAB8] text-sm">No verified health data yet.</p>
          ) : (
            data.health_trends.map((trend) => {
              const chartData = trend.data_points.map((point) => ({
                date: point.recorded_date,
                value: Number(point.value),
                unit: point.unit || '',
              }));
              const lastIndex = chartData.length - 1;

              return (
                <div key={trend.parameter_name} className="mb-8 last:mb-0">
                  <div className="flex items-center justify-between mb-3">
                    <p className="font-semibold text-[#0F1B2E] text-sm">
                      {trend.parameter_name}{' '}
                      {chartData[0]?.unit ? (
                        <span className="text-[#8792A2] font-normal">
                          · {chartData[0].unit.replace(/(.+)\1+/, '$1')}
                        </span>
                      ) : null}
                    </p>
                    {chartData.length >= 2 && (
                      <div className="flex items-center gap-3 text-xs text-[#8792A2]">
                        <span className="flex items-center gap-1.5">
                          <span className="inline-block w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: PREVIOUS_COLOR }} />
                          Previous
                        </span>
                        <span className="flex items-center gap-1.5">
                          <span className="inline-block w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: LATEST_COLOR }} />
                          Latest
                        </span>
                      </div>
                    )}
                  </div>

                  {chartData.length === 1 ? (
                    <span className="inline-block bg-[#EAF1FB] text-[#0F2A5C] text-sm font-semibold px-3 py-1.5 rounded-full">
                      {chartData[0].date}: {chartData[0].value} {chartData[0].unit}
                    </span>
                  ) : chartData.length <= 5 ? (
                    <ResponsiveContainer width="100%" height={220}>
                      <BarChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#F0F3F8" />
                        <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#8792A2' }} />
                        <YAxis tick={{ fontSize: 12, fill: '#8792A2' }} domain={[0, 'dataMax + 20']} />
                        <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #E2E8F0' }} />
                        <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                          {chartData.map((_entry, index) => (
                            <Cell key={index} fill={index === lastIndex ? LATEST_COLOR : PREVIOUS_COLOR} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <ResponsiveContainer width="100%" height={220}>
                      <LineChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#F0F3F8" />
                        <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#8792A2' }} />
                        <YAxis tick={{ fontSize: 12, fill: '#8792A2' }} domain={['dataMin - 10', 'dataMax + 10']} />
                        <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #E2E8F0' }} />
                        <Line
                          type="monotone"
                          dataKey="value"
                          stroke={LATEST_COLOR}
                          strokeWidth={2}
                          dot={(props: DotRenderProps) => {
                            const { cx, cy, index } = props;
                            const isLatest = index === lastIndex;
                            return (
                              <circle
                                key={`dot-${index}`}
                                cx={cx}
                                cy={cy}
                                r={isLatest ? 6 : 4}
                                fill={isLatest ? LATEST_COLOR : PREVIOUS_COLOR}
                                stroke={isLatest ? '#0C2249' : LATEST_COLOR}
                                strokeWidth={1}
                              />
                            );
                          }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Health Logs */}
        <div className="bg-white rounded-2xl shadow-[0_4px_20px_rgba(15,42,92,0.06)] p-5 mb-6">
          <h2 className="text-base font-bold text-[#0F1B2E] mb-4">📋 Health Logs</h2>
          {data.health_logs.length === 0 ? (
            <p className="text-[#A0AAB8] text-sm">No health logs recorded.</p>
          ) : (
            <div className="space-y-3">
              {data.health_logs.map((log) => (
                <div key={log.id} className="border border-[#F0F3F8] rounded-xl p-3.5">
                  <p className="text-xs font-bold text-[#14B8B0] mb-1 uppercase tracking-wide">
                    {log.log_type === 'medication' ? '💊 Medication' : '📅 Appointment'}
                  </p>
                  {log.log_type === 'medication' ? (
                    <>
                      <p className="font-semibold text-[#0F1B2E] text-sm">{log.medicine_name}</p>
                      <p className="text-sm text-[#5A6B7D]">{log.dosage}</p>
                    </>
                  ) : (
                    <>
                      <p className="font-semibold text-[#0F1B2E] text-sm">Dr. {log.doctor_name}</p>
                      <p className="text-sm text-[#5A6B7D]">{log.appointment_date}</p>
                    </>
                  )}
                  {log.notes && <p className="text-xs text-[#A0AAB8] mt-1 italic">{log.notes}</p>}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Create Prescription */}
        <div className="bg-white rounded-2xl shadow-[0_4px_20px_rgba(15,42,92,0.06)] p-5 mb-6">
          <div className="flex justify-between items-center mb-1">
            <h2 className="text-base font-bold text-[#0F1B2E]">💊 Create Prescription</h2>
            <button
              onClick={() => setShowPrescriptionForm(!showPrescriptionForm)}
              className="text-sm text-[#14B8B0] font-bold"
            >
              {showPrescriptionForm ? 'Cancel' : '+ New'}
            </button>
          </div>

          {showPrescriptionForm && (
            <div className="space-y-3 mt-4">
              <input
                className="w-full border-[1.5px] border-[#E2E8F0] bg-[#F7F9FC] rounded-xl px-3.5 py-2.5 text-sm text-[#0F1B2E] placeholder-[#A0AAB8] focus:outline-none focus:ring-2 focus:ring-[#14B8B0] focus:border-transparent transition"
                placeholder="Doctor Name"
                value={rxDoctorName}
                onChange={(e) => setRxDoctorName(e.target.value)}
              />
              <textarea
                className="w-full border-[1.5px] border-[#E2E8F0] bg-[#F7F9FC] rounded-xl px-3.5 py-2.5 text-sm text-[#0F1B2E] placeholder-[#A0AAB8] focus:outline-none focus:ring-2 focus:ring-[#14B8B0] focus:border-transparent transition"
                placeholder="Medicines (one per line)"
                rows={3}
                value={rxMedicines}
                onChange={(e) => setRxMedicines(e.target.value)}
              />
              <input
                className="w-full border-[1.5px] border-[#E2E8F0] bg-[#F7F9FC] rounded-xl px-3.5 py-2.5 text-sm text-[#0F1B2E] placeholder-[#A0AAB8] focus:outline-none focus:ring-2 focus:ring-[#14B8B0] focus:border-transparent transition"
                placeholder="Dosage"
                value={rxDosage}
                onChange={(e) => setRxDosage(e.target.value)}
              />
              <textarea
                className="w-full border-[1.5px] border-[#E2E8F0] bg-[#F7F9FC] rounded-xl px-3.5 py-2.5 text-sm text-[#0F1B2E] placeholder-[#A0AAB8] focus:outline-none focus:ring-2 focus:ring-[#14B8B0] focus:border-transparent transition"
                placeholder="Instructions"
                rows={2}
                value={rxInstructions}
                onChange={(e) => setRxInstructions(e.target.value)}
              />
              <textarea
                className="w-full border-[1.5px] border-[#E2E8F0] bg-[#F7F9FC] rounded-xl px-3.5 py-2.5 text-sm text-[#0F1B2E] placeholder-[#A0AAB8] focus:outline-none focus:ring-2 focus:ring-[#14B8B0] focus:border-transparent transition"
                placeholder="Notes (optional)"
                rows={2}
                value={rxNotes}
                onChange={(e) => setRxNotes(e.target.value)}
              />
              <input
                type="date"
                className="w-full border-[1.5px] border-[#E2E8F0] bg-[#F7F9FC] rounded-xl px-3.5 py-2.5 text-sm text-[#0F1B2E] focus:outline-none focus:ring-2 focus:ring-[#14B8B0] focus:border-transparent transition"
                value={rxDate}
                onChange={(e) => setRxDate(e.target.value)}
              />
              <button
                onClick={handleCreatePrescription}
                disabled={rxSaving}
                className="w-full bg-[#0F2A5C] hover:bg-[#0C2249] text-white rounded-xl py-3 font-bold shadow-[0_6px_16px_rgba(15,42,92,0.2)] transition disabled:opacity-60"
              >
                {rxSaving ? 'Saving...' : 'Save Prescription'}
              </button>
            </div>
          )}
        </div>

        {/* End Session */}
        <button
          onClick={handleLogout}
          className="w-full bg-white border-[1.5px] border-[#F0C4C4] text-[#C62828] rounded-2xl py-3.5 font-bold hover:bg-[#FDF3F3] transition"
        >
          End Session
        </button>
      </div>
    </div>
  );
}