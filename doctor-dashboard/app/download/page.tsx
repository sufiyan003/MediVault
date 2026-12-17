import Image from 'next/image';

// When a new APK or release is ready, change only this link.
const APK_URL =
  'https://expo.dev/accounts/sufiyan003/projects/mobile-app/builds/142e8e69-0efa-4784-b57e-4f32a9b98793';

export const metadata = {
  title: 'Download MediVault',
};

export default function DownloadPage() {
  return (
    <div className="min-h-screen bg-[#F7F9FC] flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-[0_4px_20px_rgba(15,42,92,0.06)] p-8 text-center">
        <div className="flex justify-center mb-4">
          <Image src="/logo.png" alt="MediVault" width={96} height={96} />
        </div>
        <h1 className="text-2xl font-bold text-[#0F1B2E]">MediVault</h1>
        <p className="text-sm text-[#5A6B7D] mt-2">
          Keep your health reports and readings in one place, track your trends, and share them with
          your doctor only with your permission.
        </p>

        <a
          href={APK_URL}
          className="block w-full mt-6 bg-[#14B8B0] text-white font-bold rounded-2xl py-3"
        >
          Download for Android
        </a>

        <div className="text-left mt-6 text-sm text-[#0F1B2E] space-y-2">
          <p className="font-bold">How to install</p>
          <p>1. Tap the button above and choose Install or Download.</p>
          <p>2. If your phone asks, allow &quot;Install unknown apps&quot; for your browser.</p>
          <p>3. Open MediVault and create your account.</p>
        </div>

        <p className="text-xs text-[#A0AAB8] mt-6">
          MediVault is a student health-records project (UBIT, University of Karachi). It does not
          provide medical diagnosis. It only shows trends and general precautions.
        </p>
      </div>
    </div>
  );
}