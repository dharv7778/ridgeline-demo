'use client';

import { useEffect, useRef } from 'react';
import { track } from '@/lib/track';

// Fires "Pricing Viewed" once per visit to the pricing page. The ref stops
// React Strict Mode's double effect run from sending it twice.
export function PricingViewed() {
  const sent = useRef(false);
  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    track('Pricing Viewed');
  }, []);
  return null;
}
