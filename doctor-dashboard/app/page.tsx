'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import api from '@/lib/api';

export default function LoginPage() {
  const [cnic, setCnic] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!cnic || !otpCode) {
      setError('Please enter both CNIC and OTP code.');
      return;
    }

    setLoading(true);
    try {
      const response = await api.post('/doctor-access/login', {
        cnic,
        otp_code: otpCode,
      });

      const { session_token, patient_name, expires_in_minutes } = response.data;

      sessionStorage.setItem('doctor_session_token', session_token);
      sessionStorage.setItem('patient_name', patient_name);
      sessionStorage.setItem(
        'session_expires_at',
        String(Date.now() + expires_in_minutes * 60 * 1000)
      );

      router.push('/patient-view');
    } catch (err) {
      const message =
        err && typeof err === 'object' && 'response' in err
          ? (err as { response?: { data?: { detail?: string } } }).response?.data?.detail
          : undefined;
      setError(message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="bg-white rounded-2xl shadow-md p-8 w-full max-w-md">
        <h1 className="text-2xl font-bold text-blue-600 text-center mb-1">MediVault</h1>
        <p className="text-gray-500 text-center mb-6">Doctor Access Portal</p>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Patient CNIC
            </label>
            <input
              type="text"
              value={cnic}
              onChange={(e) => setCnic(e.target.value)}
              placeholder="e.g. 4210112345671"
              className="w-full border border-gray-300 rounded-lg px-4 py-2 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              OTP Code (provided by patient)
            </label>
            <input
              type="text"
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value)}
              placeholder="6-digit code"
              maxLength={6}
              className="w-full border border-gray-300 rounded-lg px-4 py-2 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {error && <p className="text-red-600 text-sm">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white rounded-lg py-2.5 font-semibold hover:bg-blue-700 transition disabled:opacity-50"
          >
            {loading ? 'Verifying...' : 'Access Patient Records'}
          </button>
        </form>

        <p className="text-xs text-gray-400 text-center mt-6">
          Access expires 25 minutes after login, as per patient consent policy.
        </p>
      </div>
    </div>
  );
}