// In-memory stand-in for the Postgres database. Data lives in the server
// process and resets when the dev server restarts. The demo users below are
// recreated on every start, with the same IDs, so they survive restarts.
import { hashSync } from 'bcryptjs';
import type {
  User,
  Team,
  TeamMember,
  ActivityLog,
  Invitation
} from './schema';

type Store = {
  users: User[];
  teams: Team[];
  teamMembers: TeamMember[];
  activityLogs: ActivityLog[];
  invitations: Invitation[];
  nextId: number;
};

// All demo users share this password.
const DEMO_PASSWORD = 'admin123';

type PlanName = 'Base' | 'Plus';

const DEMO_ACCOUNTS: {
  name: string | null;
  email: string;
  teamName: string;
  plan: PlanName | null;
}[] = [
  { name: null, email: 'test@test.com', teamName: 'Test Team', plan: null },
  { name: 'Dana', email: 'dana@example.com', teamName: "Dana's Team", plan: 'Base' },
  { name: 'Sam', email: 'sam@example.com', teamName: "Sam's Team", plan: null },
  { name: 'Priya', email: 'priya@example.com', teamName: "Priya's Team", plan: 'Plus' }
];

function createStore(): Store {
  const now = new Date();
  const passwordHash = hashSync(DEMO_PASSWORD, 10);
  const store: Store = {
    users: [],
    teams: [],
    teamMembers: [],
    activityLogs: [],
    invitations: [],
    nextId: 1
  };

  // Account i gets user, team and membership ID i + 1, so IDs never change.
  DEMO_ACCOUNTS.forEach((account, i) => {
    const id = i + 1;
    store.users.push({
      id,
      name: account.name,
      email: account.email,
      passwordHash,
      role: 'owner',
      createdAt: now,
      updatedAt: now,
      deletedAt: null
    });
    store.teams.push({
      id,
      name: account.teamName,
      createdAt: now,
      updatedAt: now,
      stripeCustomerId: null,
      stripeSubscriptionId: account.plan ? `sub_mock_${id}` : null,
      stripeProductId: account.plan
        ? `prod_mock_${account.plan.toLowerCase()}`
        : null,
      planName: account.plan,
      subscriptionStatus: account.plan ? 'active' : null
    });
    store.teamMembers.push({
      id,
      userId: id,
      teamId: id,
      role: 'owner',
      joinedAt: now
    });
  });

  store.nextId = DEMO_ACCOUNTS.length + 1;
  return store;
}

// Kept on globalThis so every server bundle and hot reload shares one store.
// Bump SEED_VERSION when the demo accounts change, so a hot reload picks up
// the new seed without a server restart.
const SEED_VERSION = 3;
const g = globalThis as typeof globalThis & {
  __mockStore?: Store;
  __mockStoreVersion?: number;
};
if (!g.__mockStore || g.__mockStoreVersion !== SEED_VERSION) {
  g.__mockStore = createStore();
  g.__mockStoreVersion = SEED_VERSION;
}
export const store: Store = g.__mockStore;

export function nextId() {
  return store.nextId++;
}
