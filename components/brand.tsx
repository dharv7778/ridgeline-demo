// App name and logo, in one place so a rename is a one-line change.

export const APP_NAME = 'Ridgeline';

// Cream peaks on a forest circle, with a trail-orange path.
export function Logo({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={className}>
      <circle cx="16" cy="16" r="16" className="fill-forest-800" />
      <path d="M5 23 12.5 11.5 17 18 20.5 13.5 27 23Z" className="fill-cream-100" />
      <path
        d="M9 23c3-2.5 5-1.5 7-3.5s4-2.5 6.5-5"
        fill="none"
        strokeWidth="1.8"
        strokeLinecap="round"
        className="stroke-trail-500"
      />
    </svg>
  );
}
