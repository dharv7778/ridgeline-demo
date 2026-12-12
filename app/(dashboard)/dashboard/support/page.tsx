'use client';

import { useState } from 'react';
import { Fullstory, isInitialized } from '@fullstory/browser';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { MAX_DESCRIPTION_LENGTH, SUPPORT_CATEGORIES } from '@/lib/support';

const fieldClass =
  'border-input w-full rounded-md border bg-transparent px-3 py-2 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] md:text-sm';

// Replay link at this exact moment. Resolves to null if capture hasn't
// started or is blocked, so the ticket can still be sent without it.
async function getReplayUrl(): Promise<string | null> {
  if (!isInitialized()) return null;
  const timeout = new Promise<null>((resolve) =>
    setTimeout(() => resolve(null), 3000)
  );
  try {
    const url = await Promise.race([
      Fullstory('getSessionAsync', { format: 'url.now' }),
      timeout
    ]);
    return url || null;
  } catch {
    return null;
  }
}

type Result = { ok: true; key: string } | { ok: false; error: string };

export default function SupportPage() {
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<Result | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    setPending(true);
    setResult(null);

    const replayUrl = await getReplayUrl();

    try {
      const res = await fetch('/api/support-ticket', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: data.get('category'),
          description: data.get('description'),
          replayUrl
        })
      });
      const body = await res.json().catch(() => ({}));
      if (res.ok && typeof body.key === 'string') {
        setResult({ ok: true, key: body.key });
        form.reset();
      } else if (res.status === 429) {
        setResult({
          ok: false,
          error: "You've sent several requests recently. Please try again in a few minutes."
        });
      } else {
        setResult({ ok: false, error: 'Something went wrong. Please try again.' });
      }
    } catch {
      setResult({ ok: false, error: 'Something went wrong. Please try again.' });
    }
    setPending(false);
  }

  return (
    <section className="flex-1 p-4 lg:p-8">
      <h1 className="text-lg lg:text-2xl font-medium text-gray-900 mb-6">
        Support
      </h1>

      <Card>
        <CardHeader>
          <CardTitle>Contact support</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={handleSubmit}>
            <div>
              <Label htmlFor="category" className="mb-2">
                Category
              </Label>
              <select
                id="category"
                name="category"
                required
                defaultValue=""
                className={`${fieldClass} h-9 py-1`}
              >
                <option value="" disabled>
                  Choose a category
                </option>
                {SUPPORT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="description" className="mb-2">
                What happened?
              </Label>
              {/* fs-mask: Fullstory sees the field was filled, not the text. */}
              <textarea
                id="description"
                name="description"
                required
                rows={5}
                maxLength={MAX_DESCRIPTION_LENGTH}
                placeholder="Describe the problem"
                className={`${fieldClass} fs-mask`}
              />
            </div>

            {result?.ok && (
              <p className="text-green-600 text-sm">
                Thanks, we got your request. Your ticket number is{' '}
                <span className="font-medium">{result.key}</span>.
              </p>
            )}
            {result && !result.ok && (
              <p role="alert" className="text-red-600 text-sm">
                {result.error}
              </p>
            )}

            <Button
              type="submit"
              className="bg-trail-500 hover:bg-trail-600 text-white"
              disabled={pending}
            >
              {pending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Sending...
                </>
              ) : (
                'Send to support'
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </section>
  );
}
