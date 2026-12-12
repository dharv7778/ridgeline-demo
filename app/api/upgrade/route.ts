import { getTeamForUser } from '@/lib/db/queries';
import { upgradeTeam } from '@/lib/payments/stripe';

// POST { priceId } -> 200 { plan, price, currentPlan } | 401 | 400 | 500 { step }
// The user and team come from the session cookie, never from the body.
export async function POST(request: Request) {
  const team = await getTeamForUser();
  if (!team) {
    return Response.json({ error: 'Not signed in' }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const priceId = typeof body?.priceId === 'string' ? body.priceId : '';

  const result = await upgradeTeam(team, priceId);
  if (!result) {
    return Response.json({ error: 'Unknown plan' }, { status: 400 });
  }

  if (!result.ok) {
    // Vague on purpose: the customer only sees that something went wrong.
    return Response.json(
      { error: 'Something went wrong', step: result.step },
      { status: result.code }
    );
  }

  // The team's plan as stored on the server after the upgrade. The client
  // sends this to Fullstory, never the plan the user clicked.
  const updatedTeam = await getTeamForUser();
  return Response.json({
    plan: result.plan,
    price: result.price,
    currentPlan: updatedTeam?.planName ?? null
  });
}
