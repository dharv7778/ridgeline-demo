import { store } from './mock-store';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth/session';
import type { PublicUser } from './schema';

export async function getUser() {
  const sessionCookie = (await cookies()).get('session');
  if (!sessionCookie || !sessionCookie.value) {
    return null;
  }

  const sessionData = await verifyToken(sessionCookie.value).catch(
    () => null
  );
  if (
    !sessionData ||
    !sessionData.user ||
    typeof sessionData.user.id !== 'number'
  ) {
    return null;
  }

  if (new Date(sessionData.expires) < new Date()) {
    return null;
  }

  const user = store.users.find(
    (u) => u.id === sessionData.user.id && !u.deletedAt
  );
  return user ?? null;
}

// The signed-in user with only the fields the browser needs. Use this for
// anything sent to the client; never send getUser() (it has the password hash).
export async function getPublicUser(): Promise<PublicUser | null> {
  const user = await getUser();
  if (!user) return null;
  const { id, name, email, role } = user;
  return { id, name, email, role };
}

export async function getTeamByStripeCustomerId(customerId: string) {
  return store.teams.find((t) => t.stripeCustomerId === customerId) ?? null;
}

export async function updateTeamSubscription(
  teamId: number,
  subscriptionData: {
    stripeSubscriptionId: string | null;
    stripeProductId: string | null;
    planName: string | null;
    subscriptionStatus: string;
  }
) {
  const team = store.teams.find((t) => t.id === teamId);
  if (team) {
    Object.assign(team, subscriptionData, { updatedAt: new Date() });
  }
}

export async function getUserWithTeam(userId: number) {
  const user = store.users.find((u) => u.id === userId);
  if (!user) return undefined;
  const membership = store.teamMembers.find((m) => m.userId === userId);
  return { user, teamId: membership?.teamId ?? null };
}

export async function getActivityLogs() {
  const user = await getUser();
  if (!user) {
    throw new Error('User not authenticated');
  }

  return store.activityLogs
    .filter((log) => log.userId === user.id)
    .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
    .slice(0, 10)
    .map((log) => ({
      id: log.id,
      action: log.action,
      timestamp: log.timestamp,
      ipAddress: log.ipAddress,
      userName: user.name
    }));
}

export async function getTeamForUser() {
  const user = await getUser();
  if (!user) {
    return null;
  }

  const membership = store.teamMembers.find((m) => m.userId === user.id);
  const team = membership && store.teams.find((t) => t.id === membership.teamId);
  if (!team) {
    return null;
  }

  return {
    ...team,
    teamMembers: store.teamMembers
      .filter((m) => m.teamId === team.id)
      .map((m) => {
        const u = store.users.find((x) => x.id === m.userId)!;
        return { ...m, user: { id: u.id, name: u.name, email: u.email } };
      })
  };
}
