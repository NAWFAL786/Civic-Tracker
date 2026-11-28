// Landing.jsx: Public landing page at "/" matching the design canvas layout and palette.
import { Link } from 'react-router-dom';
import {
  MapPin,
  Camera,
  ArrowUp,
  Activity,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Construction,
  Lightbulb,
  CloudRain,
  TrafficCone,
} from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';

export default function Landing() {
  const { t } = useApp();

  const steps = [
    {
      num: '01',
      title: 'Pin it',
      body: 'Tap the exact spot on the India map or use GPS so crews know where to look.',
      Icon: MapPin,
    },
    {
      num: '02',
      title: 'Show proof',
      body: 'Attach a compressed photo from your phone. No photo, no unverified spam.',
      Icon: Camera,
    },
    {
      num: '03',
      title: 'Upvote',
      body: 'Neighbours add one vote each so high-impact commuter hazards rise to the top.',
      Icon: ArrowUp,
    },
    {
      num: '04',
      title: 'Track it',
      body: 'Follow every public status change from Reported to In Progress to Resolved.',
      Icon: Activity,
    },
  ];

  const departments = [
    {
      title: 'Pothole',
      dept: 'Roads',
      desc: 'Damaged asphalt, cratered junctions, and broken service lanes.',
      Icon: Construction,
    },
    {
      title: 'Streetlight',
      dept: 'Streetlight Cell',
      desc: 'Dark stretches, flickering poles, and unlit flyover approaches.',
      Icon: Lightbulb,
    },
    {
      title: 'Waterlogging',
      dept: 'Storm Water Drains',
      desc: 'Blocked drains, flooded underpasses, and stagnant road water.',
      Icon: CloudRain,
    },
    {
      title: 'Traffic',
      dept: 'Traffic Police',
      desc: 'Broken signals, recurring bottlenecks, and unsafe intersections.',
      Icon: TrafficCone,
    },
  ];

  const trustPoints = [
    'Photo evidence is required on every new report.',
    'Login required with one upvote per citizen to prevent ballot stuffing.',
    'Automatic duplicate warning checks nearby open reports before you submit.',
    'Officers and verified admins update status to Verified or Resolved.',
    'Built-in Report Abuse button lets any logged-in resident flag bad posts.',
  ];

  return (
    <div className="bg-[#F6F8FC] text-[#0B1B33]">
      {/* Hero section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-10 pb-14 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#DCE4F0] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1D4ED8]">
              <span className="w-2 h-2 rounded-full bg-[#1D4ED8]" aria-hidden="true" />
              Bengaluru first. Built for every town in India.
            </span>

            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-[#0B1B33] leading-[1.1]">
              See it. Pin it.{' '}
              <span className="text-[#1D4ED8]">Get it fixed.</span>
            </h1>

            <p className="text-base sm:text-lg text-[#4A5B78] leading-relaxed max-w-xl">
              Report potholes, broken streetlights, waterlogging and traffic bottlenecks on
              a map, add photo proof, and watch the status move from Reported to Resolved.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <Link
                to="/report"
                className="min-h-[48px] px-6 py-3 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-blue-800 inline-flex items-center justify-center"
              >
                {t.reportIssue}
              </Link>
              <Link
                to="/app"
                className="min-h-[48px] px-6 py-3 rounded-xl border border-[#DCE4F0] bg-white text-[#0B1B33] text-sm font-semibold hover:border-[#1D4ED8] hover:text-[#1D4ED8] inline-flex items-center justify-center"
              >
                {t.exploreMap}
              </Link>
            </div>

            <p className="text-xs text-[#4A5B78]">
              Free to use. Works in your phone browser.
            </p>
          </div>

          {/* Right side: decorative map card with colored pins + floating sample issue card */}
          <div className="lg:col-span-6">
            <div className="relative rounded-2xl border border-[#DCE4F0] bg-white p-5 sm:p-6 shadow-sm overflow-hidden">
              <div
                className="h-72 sm:h-80 rounded-xl border border-[#DCE4F0] bg-[#EEF3FB] relative overflow-hidden"
                aria-hidden="true"
              >
                {/* Decorative road grid */}
                <div
                  className="absolute inset-0 opacity-60"
                  style={{
                    backgroundImage:
                      'linear-gradient(to right, #DCE4F0 1px, transparent 1px), linear-gradient(to bottom, #DCE4F0 1px, transparent 1px)',
                    backgroundSize: '40px 40px',
                  }}
                />
                <div className="absolute top-12 left-0 right-0 h-3 bg-white/80 rotate-6" />
                <div className="absolute top-0 bottom-0 left-1/3 w-3 bg-white/80 -rotate-12" />

                {/* Colored status pins */}
                <span className="absolute top-16 left-1/4 w-5 h-5 rounded-full bg-[#D92D20] border-2 border-white shadow-md" />
                <span className="absolute top-28 right-1/4 w-5 h-5 rounded-full bg-[#F79009] border-2 border-white shadow-md" />
                <span className="absolute bottom-24 left-1/2 w-5 h-5 rounded-full bg-[#12B76A] border-2 border-white shadow-md" />
                <span className="absolute top-10 right-12 w-4 h-4 rounded-full bg-[#D92D20] border-2 border-white shadow-md" />
              </div>

              {/* Floating sample issue card */}
              <div className="mt-4 sm:mt-0 sm:absolute sm:bottom-8 sm:left-8 sm:right-8 bg-white rounded-2xl border border-[#DCE4F0] p-4 shadow-md flex items-center justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center rounded-md bg-[#FDECEA] text-[#B42318] px-2 py-0.5 text-[11px] font-semibold">
                      Reported
                    </span>
                    <span className="text-xs text-[#4A5B78] truncate">
                      Pothole - Indiranagar, Karnataka
                    </span>
                  </div>
                  <p className="text-sm font-bold text-[#0B1B33] truncate">
                    Deep crater near 100 Feet Road junction
                  </p>
                </div>
                <div className="shrink-0 rounded-xl bg-[#1D4ED8] text-white px-3 py-2 text-xs font-semibold flex items-center gap-1">
                  <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>24</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Four steps, one transparent record */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="space-y-2 mb-8">
          <h2 className="text-2xl sm:text-3xl font-bold text-[#0B1B33]">
            Four steps, one transparent record
          </h2>
          <p className="text-sm sm:text-base text-[#4A5B78]">
            From spotting a hazard on your commute to verified public repair.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {steps.map(({ num, title, body, Icon }) => (
            <div
              key={num}
              className="bg-white rounded-2xl border border-[#DCE4F0] p-5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="w-10 h-10 rounded-xl bg-[#F6F8FC] border border-[#DCE4F0] text-[#1D4ED8] flex items-center justify-center">
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </span>
                <span className="text-xs font-bold text-[#4A5B78]">{num}</span>
              </div>
              <h3 className="text-lg font-bold text-[#0B1B33]">{title}</h3>
              <p className="text-sm text-[#4A5B78] leading-relaxed">{body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Dark navy section: Every status change is public */}
      <section className="bg-[#0B1B33] text-white py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="space-y-2 max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-bold">
              Every status change is public
            </h2>
            <p className="text-sm sm:text-base text-slate-300">
              Every issue keeps an open timeline so residents see when a problem is logged,
              assigned to a crew, and repaired.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-2xl bg-white/5 border border-white/10 p-5 space-y-2.5">
              <span className="inline-block rounded-lg bg-[#FDECEA] text-[#B42318] px-2.5 py-1 text-xs font-semibold">
                Reported
              </span>
              <h3 className="text-lg font-bold">Logged with photo proof</h3>
              <p className="text-sm text-slate-300">
                Pinned inside India and routed automatically to the nearest local body or
                city department.
              </p>
            </div>

            <div className="rounded-2xl bg-white/5 border border-white/10 p-5 space-y-2.5">
              <span className="inline-block rounded-lg bg-[#FEF0C7] text-[#93370D] px-2.5 py-1 text-xs font-semibold">
                In Progress
              </span>
              <h3 className="text-lg font-bold">Crew or expert engaged</h3>
              <p className="text-sm text-slate-300">
                Officers update the live status and the original reporter receives an instant
                notification.
              </p>
            </div>

            <div className="rounded-2xl bg-white/5 border border-white/10 p-5 space-y-2.5">
              <span className="inline-block rounded-lg bg-[#D1FADF] text-[#05603A] px-2.5 py-1 text-xs font-semibold">
                Resolved
              </span>
              <h3 className="text-lg font-bold">Timestamped completion</h3>
              <p className="text-sm text-slate-300">
                Marked resolved with a permanent timestamp on the issue’s public timeline.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Routed to the right department */}
      <section id="issue-types" className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="space-y-2 mb-8">
          <h2 className="text-2xl sm:text-3xl font-bold text-[#0B1B33]">
            Routed to the right department
          </h2>
          <p className="text-sm sm:text-base text-[#4A5B78]">
            Choose a category and the database routes your report automatically.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {departments.map(({ title, dept, desc, Icon }) => (
            <div
              key={title}
              className="bg-white rounded-2xl border border-[#DCE4F0] p-5 space-y-3"
            >
              <span className="w-10 h-10 rounded-xl bg-[#F6F8FC] border border-[#DCE4F0] text-[#1D4ED8] flex items-center justify-center">
                <Icon className="w-5 h-5" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-lg font-bold text-[#0B1B33]">{title}</h3>
                <p className="text-xs font-semibold text-[#1D4ED8] mt-0.5">{dept}</p>
              </div>
              <p className="text-sm text-[#4A5B78] leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Trust is built in */}
      <section id="trust" className="max-w-7xl mx-auto px-4 sm:px-6 pb-12">
        <div className="bg-white rounded-2xl border border-[#DCE4F0] p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-5 space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#D1FADF] text-[#05603A] px-2.5 py-1 text-xs font-semibold">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              Trust is built in
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0B1B33]">
              Built to stay accurate, fair, and spam-free
            </h2>
            <p className="text-sm text-[#4A5B78]">
              Database rules protect votes, photos, and status updates so every badge on
              the map reflects real community and officer checks.
            </p>
          </div>

          <ul className="lg:col-span-7 space-y-3">
            {trustPoints.map((point) => (
              <li
                key={point}
                className="flex items-start gap-3 rounded-xl bg-[#F6F8FC] border border-[#DCE4F0] px-4 py-3 text-sm text-[#0B1B33]"
              >
                <CheckCircle2
                  className="w-4 h-4 text-[#05603A] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Blue CTA band */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-14">
        <div className="rounded-2xl bg-[#1D4ED8] text-white p-6 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <h2 className="text-2xl sm:text-3xl font-bold">
              Spotted a problem on your street? Put it on the map.
            </h2>
            <p className="text-sm text-blue-100 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Takes under a minute from your phone browser.</span>
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            <Link
              to="/report"
              className="min-h-[48px] px-6 py-3 rounded-xl bg-white text-[#1D4ED8] text-sm font-semibold hover:bg-blue-50 inline-flex items-center justify-center"
            >
              {t.reportIssue}
            </Link>
            <Link
              to="/app"
              className="min-h-[48px] px-6 py-3 rounded-xl border border-white/40 text-white text-sm font-semibold hover:bg-white/10 inline-flex items-center justify-center"
            >
              {t.exploreMap}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
