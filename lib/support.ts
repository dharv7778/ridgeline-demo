// Shared by the support form (client) and /api/support-ticket (server),
// so both validate against the same lists.

export const SUPPORT_CATEGORIES = [
  'Billing / upgrade',
  "Something isn't working",
  'Account / sign-in',
  'Other'
] as const;

export type SupportCategory = (typeof SUPPORT_CATEGORIES)[number];

export const MAX_DESCRIPTION_LENGTH = 2000;

// The custom events lib/track.ts may send.
export const EVENT_NAMES = [
  'Pricing Viewed',
  'Plan Selected',
  'Upgrade Started',
  'Upgrade Completed',
  'Upgrade Failed',
  'Team Invite Sent'
] as const;

export type EventName = (typeof EVENT_NAMES)[number];
