import Image from 'next/image';

// Jab naya APK ya GitHub release ho, sirf ye ek link badlo.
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
          Apni health reports aur readings ek jagah rakhein, trends dekhein, aur apne doctor ke saath
          sirf apni ijazat se share karein.
        </p>

        <a
          href={APK_URL}
          className="block w-full mt-6 bg-[#14B8B0] text-white font-bold rounded-2xl py-3"
        >
          Download for Android
        </a>

        <div className="text-left mt-6 text-sm text-[#0F1B2E] space-y-2">
          <p className="font-bold">Install kaise karein</p>
          <p>1. Button dabayen aur Install ya Download chunein.</p>
          <p>2. Agar phone poochhe, to &quot;Install unknown apps&quot; ki ijazat dein.</p>
          <p>3. MediVault kholein aur account banayein.</p>
        </div>

        <p className="text-xs text-[#A0AAB8] mt-6">
          MediVault ek student health-records project hai (UBIT, University of Karachi). Ye medical
          diagnosis nahi deta. Sirf trends aur general precautions dikhata hai.
        </p>
      </div>
    </div>
  );
}