// Mock payments: no Stripe account or network calls. Upgrading just marks the
// team as subscribed to the chosen plan, except for the staged bug below.
import { redirect } from 'next/navigation';
import { Team } from '@/lib/db/schema';
import { getUser, updateTeamSubscription } from '@/lib/db/queries';

export const MOCK_PLANS = [
  { productId: 'prod_mock_base', priceId: 'price_mock_base', name: 'Base', description: 'Base subscription plan', unitAmount: 800 },
  { productId: 'prod_mock_plus', priceId: 'price_mock_plus', name: 'Plus', description: 'Plus subscription plan', unitAmount: 1200 }
];

export type UpgradeResult =
  | { ok: true; plan: string; price: number }
  | { ok: false; plan: string; code: number; step: string };

// Called by POST /api/upgrade. STAGED BUG for the demo: upgrading to Plus
// always fails at the payment step with a 500.
export async function upgradeTeam(
  team: Team,
  priceId: string
): Promise<UpgradeResult | null> {
  const plan = MOCK_PLANS.find((p) => p.priceId === priceId);
  if (!plan) return null;

  if (plan.name === 'Plus') {
    return { ok: false, plan: plan.name, code: 500, step: 'payment' };
  }

  await updateTeamSubscription(team.id, {
    stripeSubscriptionId: `sub_mock_${team.id}`,
    stripeProductId: plan.productId,
    planName: plan.name,
    subscriptionStatus: 'trialing'
  });
  return { ok: true, plan: plan.name, price: plan.unitAmount / 100 };
}

// Used after sign-in or sign-up that started from a pricing button. Upgrades
// happen only from the pricing page (so the upgrade events are tracked), so a
// signed-in user is sent back there to pick the plan again.
export async function createCheckoutSession({
  team,
  priceId
}: {
  team: Team | null;
  priceId: string;
}) {
  const user = await getUser();

  if (!team || !user) {
    redirect(`/sign-up?redirect=checkout&priceId=${priceId}`);
  }

  redirect('/pricing');
}

export async function createCustomerPortalSession(team: Team) {
  if (!team.stripeProductId) {
    redirect('/pricing');
  }
  // No real billing portal in mock mode; send the user to the pricing page
  // to switch plans.
  return { url: '/pricing' };
}

export async function getStripePrices() {
  return MOCK_PLANS.map((p) => ({
    id: p.priceId,
    productId: p.productId,
    unitAmount: p.unitAmount,
    currency: 'usd',
    interval: 'month' as const,
    trialPeriodDays: 7
  }));
}

export async function getStripeProducts() {
  return MOCK_PLANS.map((p) => ({
    id: p.productId,
    name: p.name,
    description: p.description,
    defaultPriceId: p.priceId
  }));
}
