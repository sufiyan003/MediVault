'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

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

type PatientData = {
  patient_name: string;
  cnic: string;
  date_of_birth?: string;
  gender?: string;
  health_logs: HealthLog[];
  health_trends: TrendGroup[];
};

export default function PatientViewPage() {
  const [data, setData] = useState<PatientData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const router = useRouter();

  const handleSessionExpired = () => {
    sessionStorage.clear();
    alert('Your 25-minute access session has expired.');
    router.push('/');
  };

  const fetchPatientData = async (token: string) => {
    try {
      const response = await api.get('/doctor-access/patient-data', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setData(response.data);
    } catch (err) {
      setError('Session invalid or expired. Please log in again.');
      setTimeout(() => router.push('/'), 2000);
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
    sessionStorage.clear();
    router.push('/');
  };

  const formatTime = (ms: number) => {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-gray-500">Loading patient data...</div>;
  }

  if (error) {
    return <div className="min-h-screen flex items-center justify-center text-red-600">{error}</div>;
  }

  if (!data) return null;

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-3xl mx-auto">
        <div className="flex justify-between items-center mb-6 bg-white rounded-xl shadow-sm p-4">
          <div>
            <h1 className="text-xl font-bold text-gray-800">{data.patient_name}</h1>
            <p className="text-sm text-gray-500">
              CNIC: {data.cnic} {data.gender ? `• ${data.gender}` : ''} {data.date_of_birth ? `• DOB: ${data.date_of_birth}` : ''}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-gray-400">Session expires in</p>
            <p className={`text-lg font-mono font-bold ${timeLeft < 60000 ? 'text-red-600' : 'text-blue-600'}`}>
              {formatTime(timeLeft)}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-5 mb-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-3">📈 Health Trends</h2>
          {data.health_trends.length === 0 ? (
            <p className="text-gray-400 text-sm">No verified health data yet.</p>
          ) : (
            data.health_trends.map((trend) => {
              const chartData = trend.data_points.map((point) => ({
                date: point.recorded_date,
                value: Number(point.value),
                unit: point.unit || '',
              }));

              return (
                <div key={trend.parameter_name} className="mb-8 last:mb-0">
                  <p className="font-medium text-gray-700 mb-2">
                    {trend.parameter_name} {chartData[0]?.unit ? `(${chartData[0].unit.replace(/(.+)\1+/, '$1')})` : ''}
                  </p>

                  {chartData.length === 1 ? (
                    // Only one data point — chart needs 2+, show it as a single badge instead
                    <span className="bg-blue-50 text-blue-700 text-sm px-3 py-1 rounded-full">
                      {chartData[0].date}: {chartData[0].value} {chartData[0].unit}
                    </span>
                  ) : (
                    <ResponsiveContainer width="100%" height={220}>
                      <LineChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                        <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                        <YAxis
                        tick={{ fontSize: 12 }}
                        domain={['dataMin - 10', 'dataMax + 10']}
                        />
                        <Tooltip />
                        <Line
                          type="monotone"
                          dataKey="value"
                          stroke="#1a73e8"
                          strokeWidth={2}
                          dot={{ r: 4 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  )}
                </div>
              );
            })
          )}
        </div>

        <div className="bg-white rounded-xl shadow-sm p-5 mb-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-3">📋 Health Logs</h2>
          {data.health_logs.length === 0 ? (
            <p className="text-gray-400 text-sm">No health logs recorded.</p>
          ) : (
            <div className="space-y-3">
              {data.health_logs.map((log) => (
                <div key={log.id} className="border border-gray-100 rounded-lg p-3">
                  <p className="text-xs font-semibold text-blue-600 mb-1">
                    {log.log_type === 'medication' ? '💊 Medication' : '📅 Appointment'}
                  </p>
                  {log.log_type === 'medication' ? (
                    <>
                      <p className="font-medium text-gray-800">{log.medicine_name}</p>
                      <p className="text-sm text-gray-500">{log.dosage}</p>
                    </>
                  ) : (
                    <>
                      <p className="font-medium text-gray-800">Dr. {log.doctor_name}</p>
                      <p className="text-sm text-gray-500">{log.appointment_date}</p>
                    </>
                  )}
                  {log.notes && <p className="text-xs text-gray-400 mt-1 italic">{log.notes}</p>}
                </div>
              ))}
            </div>
          )}
        </div>

        <button
          onClick={handleLogout}
          className="w-full bg-white border border-red-500 text-red-600 rounded-lg py-2.5 font-semibold hover:bg-red-50 transition"
        >
          End Session
        </button>
      </div>
    </div>
  );
}