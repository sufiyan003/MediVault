'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import api from '@/lib/api';

export default function DoctorLoginPage() {
  const [username, setUsername] = useState('');
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!username || !pin) {
      setError('Please enter your username and PIN.');
      return;
    }
    setLoading(true);
    try {
      const res = await api.post('/doctor/login', { username, pin });
      sessionStorage.setItem('doctor_account_token', res.data.access_token);
      sessionStorage.setItem('doctor_name', res.data.full_name);
      sessionStorage.setItem('doctor_domain', res.data.domain);
      router.push('/doctor/patients');
    } catch (err) {
      const detail =
        err && typeof err === 'object' && 'response' in err
          ? (err as { response?: { data?: { detail?: string } } }).response?.data?.detail
          : undefined;
      setError(detail || 'Login failed. Please try again.');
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
          <h1 className="text-2xl font-bold text-[#0F1B2E] text-center mb-1">Doctor Login</h1>
          <p className="text-[#5A6B7D] text-center text-sm mb-7">
            Sign in to see the patients who have shared their records with you.
          </p>
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-[#3A4A5E] mb-2">Username</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full border-[1.5px] border-[#E2E8F0] bg-[#F7F9FC] rounded-2xl px-4 py-3 text-[#0F1B2E] focus:outline-none focus:ring-2 focus:ring-[#14B8B0] focus:border-transparent transition"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#3A4A5E] mb-2">PIN</label>
              <input
                type="password"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                className="w-full border-[1.5px] border-[#E2E8F0] bg-[#F7F9FC] rounded-2xl px-4 py-3 text-[#0F1B2E] focus:outline-none focus:ring-2 focus:ring-[#14B8B0] focus:border-transparent transition"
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
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}