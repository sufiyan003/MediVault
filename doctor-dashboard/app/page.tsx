'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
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
    <div className="min-h-screen flex items-center justify-center bg-[#F7F9FC] px-4">
      <div className="w-full max-w-md">
        <div className="flex justify-center mb-6">
          <Image src="/logo.png" alt="MediVault" width={140} height={140} priority />
        </div>

        <div className="bg-white rounded-3xl shadow-[0_8px_30px_rgba(15,42,92,0.08)] p-8">
          <h1 className="text-2xl font-bold text-[#0F1B2E] text-center mb-1">
            Doctor Access Portal
          </h1>
          <p className="text-[#5A6B7D] text-center text-sm mb-7">
            Enter the patient&apos;s CNIC and the one-time code they shared with you.
          </p>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-[#3A4A5E] mb-2">
                Patient CNIC
              </label>
              <input
                type="text"
                value={cnic}
                onChange={(e) => setCnic(e.target.value)}
                placeholder="e.g. 4210112345671"
                className="w-full border-[1.5px] border-[#E2E8F0] bg-[#F7F9FC] rounded-2xl px-4 py-3 text-[#0F1B2E] placeholder-[#A0AAB8] focus:outline-none focus:ring-2 focus:ring-[#14B8B0] focus:border-transparent transition"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#3A4A5E] mb-2">
                One-Time Code
              </label>
              <input
                type="text"
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                placeholder="6-digit code"
                maxLength={6}
                className="w-full border-[1.5px] border-[#E2E8F0] bg-[#F7F9FC] rounded-2xl px-4 py-3 text-[#0F1B2E] placeholder-[#A0AAB8] tracking-[0.3em] font-semibold focus:outline-none focus:ring-2 focus:ring-[#14B8B0] focus:border-transparent transition"
              />
            </div>

            {error && (
              <div className="bg-[#FDECEA] rounded-xl px-4 py-3">
                <p className="text-[#B71C1C] text-sm font-medium">{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#0F2A5C] hover:bg-[#0C2249] text-white rounded-2xl py-3.5 font-bold shadow-[0_6px_16px_rgba(15,42,92,0.25)] transition disabled:opacity-60"
            >
              {loading ? 'Verifying...' : 'Access Patient Records'}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-[#F0F3F8]">
            <p className="text-xs text-[#A0AAB8] text-center leading-relaxed">
              Access expires 25 minutes after login, in accordance with the patient&apos;s consent.
            </p>
            <button
              type="button"
              onClick={() => router.push('/doctor')}
              className="w-full mt-4 text-sm font-bold text-[#0F2A5C] hover:underline"
            >
              Doctor account login
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}