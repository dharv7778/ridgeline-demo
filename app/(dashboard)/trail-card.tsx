import { Mountain, Footprints, Clock } from 'lucide-react';

// Static sample trail shown on the homepage. Display only.
export function TrailCard() {
  return (
    <div className="w-full rounded-lg shadow-lg overflow-hidden bg-white border border-cream-200">
      <div className="h-40 bg-forest-800 relative">
        <svg
          viewBox="0 0 400 160"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="absolute inset-0 h-full w-full"
        >
          <path d="M0 160 90 60 150 110 230 30 320 100 400 50V160Z" className="fill-forest-600" />
          <path d="M0 160 70 110 160 140 260 90 340 130 400 110V160Z" className="fill-forest-500" />
          <path
            d="M20 150C90 130 120 140 170 115S260 70 300 60"
            fill="none"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray="2 10"
            className="stroke-trail-400"
          />
        </svg>
      </div>
      <div className="p-5">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-forest-900">Cedar Ridge Loop</h3>
          <span className="text-xs font-medium rounded-full px-2.5 py-1 bg-trail-100 text-trail-700">
            Moderate
          </span>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-3 text-sm text-gray-600">
          <div className="flex items-center gap-1.5">
            <Footprints className="h-4 w-4 text-forest-600" /> 6.2 mi
          </div>
          <div className="flex items-center gap-1.5">
            <Mountain className="h-4 w-4 text-forest-600" /> 1,450 ft
          </div>
          <div className="flex items-center gap-1.5">
            <Clock className="h-4 w-4 text-forest-600" /> 3h 10m
          </div>
        </div>
      </div>
    </div>
  );
}
