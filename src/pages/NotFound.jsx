// NotFound.jsx: Friendly 404 page for unknown URLs.
import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
      <div className="bg-white rounded-2xl border border-[#DCE4F0] p-8 space-y-4">
        <p className="text-sm font-bold text-[#1D4ED8]">404</p>
        <h1 className="text-2xl font-bold text-[#0B1B33]">Page not found</h1>
        <p className="text-sm text-[#4A5B78]">
          The page you are looking for does not exist or has moved.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            to="/"
            className="min-h-[44px] inline-flex items-center px-5 py-2 rounded-xl border border-[#DCE4F0] text-sm font-semibold text-[#0B1B33] hover:bg-[#F6F8FC]"
          >
            Go home
          </Link>
          <Link
            to="/app"
            className="min-h-[44px] inline-flex items-center px-5 py-2 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-blue-800"
          >
            Explore the map
          </Link>
        </div>
      </div>
    </div>
  );
}
