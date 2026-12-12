'use client';

// The only path for custom events. Sends each event to Fullstory.
// Properties must be plan names, prices, error codes or step names: never
// card data, passwords, tokens or free text.
import { Fullstory, isInitialized } from '@fullstory/browser';
import type { EventName } from '@/lib/support';

export type { EventName };

export type EventProperties = Record<string, string | number | boolean>;

export function track(name: EventName, properties: EventProperties = {}) {
  if (isInitialized()) {
    Fullstory('trackEvent', { name, properties });
  }
}
