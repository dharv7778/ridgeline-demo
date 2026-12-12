'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { mutate } from 'swr';
import { ArrowRight, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { track } from '@/lib/track';
import { setFullstoryUserPlan } from '@/app/fullstory-init';

export function UpgradeButton({
  plan,
  price,
  priceId
}: {
  plan: string;
  price: number; // dollars per month
  priceId: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    setPending(true);
    setError(null);
    track('Plan Selected', { plan, price });
    track('Upgrade Started', { plan });

    let res: Response;
    try {
      res = await fetch('/api/upgrade', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ priceId })
      });
    } catch {
      track('Upgrade Failed', { plan, code: 0, step: 'network' });
      setError('Something went wrong. Please try again.');
      setPending(false);
      return;
    }

    if (res.status === 401) {
      router.push(`/sign-up?redirect=checkout&priceId=${priceId}`);
      return;
    }

    if (res.ok) {
      track('Upgrade Completed', { plan, price });
      // Send the plan the server now has for the team, not the one clicked.
      const body = await res.json().catch(() => ({}));
      if (typeof body.currentPlan === 'string') {
        setFullstoryUserPlan(body.currentPlan);
      }
      await mutate('/api/team');
      router.push('/dashboard');
      return;
    }

    const body = await res.json().catch(() => ({}));
    track('Upgrade Failed', {
      plan,
      code: res.status,
      step: typeof body.step === 'string' ? body.step : 'unknown'
    });
    // Show customers a generic message; the details are recorded in the
    // Upgrade Failed event.
    setError('Something went wrong. Please try again.');
    setPending(false);
  }

  return (
    <div>
      <Button
        type="button"
        onClick={handleClick}
        disabled={pending}
        variant="outline"
        className="w-full rounded-full"
      >
        {pending ? (
          <>
            <Loader2 className="animate-spin mr-2 h-4 w-4" />
            Loading...
          </>
        ) : (
          <>
            Get Started
            <ArrowRight className="ml-2 h-4 w-4" />
          </>
        )}
      </Button>
      {error && (
        <p role="alert" className="mt-3 text-sm text-red-600 text-center">
          {error}
        </p>
      )}
    </div>
  );
}
