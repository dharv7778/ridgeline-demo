'use client';

import { useEffect } from 'react';
import useSWR, { mutate } from 'swr';
import { init, Fullstory } from '@fullstory/browser';
import type { PublicUser, TeamDataWithMembers } from '@/lib/db/schema';

const orgId = process.env.NEXT_PUBLIC_FULLSTORY_ORG_ID;

// Module-level flag so React Strict Mode's double effect run doesn't
// initialize Fullstory twice.
let initialized = false;

// What this page session last sent to Fullstory. Reset on sign-out.
// lastSentPlan: undefined = not sent yet, null = sent with no plan.
let lastIdentifiedUid: string | null = null;
let lastSentPlan: string | null | undefined = undefined;

export function FullstoryInit() {
  useEffect(() => {
    if (initialized || !orgId) return;
    initialized = true;
    init({ orgId });
  }, []);

  return null;
}

// Call client-side when the user signs out.
export function clearFullstoryIdentity() {
  if (!initialized) return;
  lastIdentifiedUid = null;
  lastSentPlan = undefined;
  Fullstory('setIdentity', { anonymous: true });
}

// Call only after a successful upgrade, with the plan the server reports for
// the team (the upgrade response's currentPlan), never the plan the user
// clicked.
export function setFullstoryUserPlan(serverPlan: string) {
  if (!initialized) return;
  lastSentPlan = serverPlan;
  Fullstory('setProperties', { type: 'user', properties: { plan: serverPlan } });
}

const fetcher = (url: string) => fetch(url).then((res) => res.json());

// Sign-in and sign-up are server actions that redirect to /dashboard on
// success, so the login form never receives a success response. Instead,
// identify whenever the signed-in user differs from the last one identified,
// and send the plan again whenever the team's plan on the server differs
// from the last plan sent (this also corrects stale values in Fullstory).
export function FullstoryIdentify() {
  const { data: user } = useSWR<PublicUser | null>('/api/user', fetcher);
  const { data: team } = useSWR<TeamDataWithMembers | null>(
    '/api/team',
    fetcher
  );
  const userId = user?.id;

  // The cached team can belong to the previous user (sign-out only refreshes
  // /api/user) or be the signed-out null. Refetch it whenever the user changes.
  useEffect(() => {
    if (userId !== undefined) mutate('/api/team');
  }, [userId]);

  useEffect(() => {
    if (!initialized || !user) return;
    const uid = String(user.id); // stable internal ID, not the email

    // Only trust a team that lists this user as a member. Otherwise the plan
    // is unknown for now; the refetch above will bring the right team.
    const teamIsUsers =
      !!team && team.teamMembers?.some((m) => m.userId === user.id);
    const plan = teamIsUsers ? (team.planName ?? null) : undefined;

    const uidChanged = uid !== lastIdentifiedUid;
    // A new user starts with nothing sent, so a previous user's plan can't
    // make this user's plan look already sent.
    if (uidChanged) lastSentPlan = undefined;
    const planChanged = plan !== undefined && plan !== lastSentPlan;
    if (!uidChanged && !planChanged) return;

    lastIdentifiedUid = uid;
    if (plan !== undefined) lastSentPlan = plan;
    Fullstory('setIdentity', {
      uid,
      properties: {
        displayName: user.name,
        email: user.email,
        ...(plan ? { plan } : {})
      }
    });
  }, [user, team]);

  return null;
}
