// SetupNeeded.jsx: Friendly full-screen setup guide shown when Supabase keys are missing.
import { MapPin, KeyRound } from 'lucide-react';

export default function SetupNeeded() {
  return (
    <div className="min-h-screen bg-[#F6F8FC] text-[#0B1B33] flex items-center justify-center px-4 py-12">
      <div className="max-w-lg w-full bg-white rounded-2xl border border-[#DCE4F0] p-6 sm:p-8 shadow-xs space-y-6">
        <div className="flex items-center gap-3">
          <span className="w-11 h-11 rounded-xl bg-[#1D4ED8] text-white flex items-center justify-center shrink-0">
            <MapPin className="w-5 h-5" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-xl font-bold text-[#0B1B33]">Setup needed</h1>
            <p className="text-xs text-[#4A5B78]">Civic Tracker India</p>
          </div>
        </div>

        <p className="text-sm text-[#4A5B78] leading-relaxed">
          Connect your Supabase project to start loading live Indian cities, reports, and
          authentication.
        </p>

        <div className="rounded-xl bg-[#F6F8FC] border border-[#DCE4F0] p-4 space-y-3 text-xs text-[#0B1B33]">
          <div className="flex items-center gap-2 font-semibold">
            <KeyRound className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
            <span>Where to add your keys</span>
          </div>
          <ol className="list-decimal pl-5 space-y-2 text-[#4A5B78]">
            <li>
              Copy <code className="font-mono text-[#0B1B33]">.env.example</code> to{' '}
              <code className="font-mono text-[#0B1B33]">.env</code> in the project root.
            </li>
            <li>
              In Supabase Dashboard, open{' '}
              <strong className="text-[#0B1B33]">Project Settings → API</strong> and copy
              your <strong className="text-[#0B1B33]">Project URL</strong> and{' '}
              <strong className="text-[#0B1B33]">anon public</strong> key.
            </li>
            <li>
              Set <code className="font-mono text-[#0B1B33]">VITE_SUPABASE_URL</code> and{' '}
              <code className="font-mono text-[#0B1B33]">VITE_SUPABASE_ANON_KEY</code> in{' '}
              <code className="font-mono text-[#0B1B33]">.env</code> (and in Vercel
              Environment Variables when publishing), then restart the dev server.
            </li>
          </ol>
        </div>
      </div>
    </div>
  );
}
