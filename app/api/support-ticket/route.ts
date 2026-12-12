import { getTeamForUser, getUser } from '@/lib/db/queries';
import { createServiceRequest } from '@/lib/jira';
import {
  MAX_DESCRIPTION_LENGTH,
  SUPPORT_CATEGORIES,
  type SupportCategory
} from '@/lib/support';

// Replay links must point at Fullstory itself (NA or EU host).
const FULLSTORY_HOSTS = new Set(['app.fullstory.com', 'app.eu1.fullstory.com']);

function cleanReplayUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && FULLSTORY_HOSTS.has(url.hostname)
      ? url.toString()
      : null;
  } catch {
    return null;
  }
}

// Rate limit: 5 tickets per user per 10 minutes. In memory, so it resets on
// restart and isn't shared between servers; production would use a shared store.
const RATE_LIMIT = 5;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const g = globalThis as unknown as { __ticketTimes?: Map<number, number[]> };
const ticketTimes = (g.__ticketTimes ??= new Map<number, number[]>());

function allowTicket(userId: number): boolean {
  const now = Date.now();
  const recent = (ticketTimes.get(userId) ?? []).filter(
    (t) => now - t < RATE_WINDOW_MS
  );
  if (recent.length >= RATE_LIMIT) {
    ticketTimes.set(userId, recent);
    return false;
  }
  recent.push(now);
  ticketTimes.set(userId, recent);
  return true;
}

// Jira wiki markup: escape characters that format text or build links.
function plain(value: unknown): string {
  return String(value ?? '?').replace(/[\\{}[\]|*_^~!+#?-]/g, '\\$&');
}

// Ticket description: customer, plan, replay link, category, and the
// customer's own words.
function buildDescription(args: {
  name: string | null;
  email: string;
  plan: string | null;
  category: SupportCategory;
  description: string;
  replayUrl: string | null;
}): string {
  const who = args.name
    ? `${plain(args.name)} (${plain(args.email)})`
    : plain(args.email);
  // {noformat} shows the customer's text exactly as typed: no formatting or links.
  const text = args.description.replace(/\{noformat\}/gi, '');

  return [
    `Customer: ${who} · Plan: ${plain(args.plan ?? 'none')}`,
    args.replayUrl
      ? `Fullstory replay at the moment they asked for help: ${args.replayUrl}`
      : 'Replay not available',
    `Category: ${plain(args.category)}`,
    '',
    "Customer's description:",
    '{noformat}',
    text,
    '{noformat}'
  ].join('\n');
}

// POST { category, description, replayUrl? } -> 200 { key }
//   | 401 | 400 | 429 | 502
// Identity comes from the session cookie; any user fields in the body are ignored.
export async function POST(request: Request) {
  const user = await getUser();
  if (!user) {
    return Response.json({ error: 'Not signed in' }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') {
    return Response.json({ error: 'Invalid request' }, { status: 400 });
  }

  const category = body.category;
  if (!SUPPORT_CATEGORIES.includes(category as SupportCategory)) {
    return Response.json({ error: 'Invalid category' }, { status: 400 });
  }

  const description =
    typeof body.description === 'string' ? body.description.trim() : '';
  if (!description || description.length > MAX_DESCRIPTION_LENGTH) {
    return Response.json({ error: 'Invalid description' }, { status: 400 });
  }

  // An invalid or missing replay link is dropped, not rejected: the ticket
  // still matters without it.
  const replayUrl = cleanReplayUrl(body.replayUrl);

  if (!allowTicket(user.id)) {
    return Response.json(
      { error: 'Too many requests. Please try again later.' },
      { status: 429 }
    );
  }

  const team = await getTeamForUser();
  const ticket = await createServiceRequest(
    `${category} – ${user.name ?? user.email}`,
    buildDescription({
      name: user.name,
      email: user.email,
      plan: team?.planName ?? null,
      category: category as SupportCategory,
      description,
      replayUrl
    })
  );

  if (!ticket.ok) {
    return Response.json({ error: 'Could not create ticket' }, { status: 502 });
  }

  return Response.json({ key: ticket.key });
}
