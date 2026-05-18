'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ResultCardRenderer } from '@/components/cards/ResultCardRenderer';
import { SearchBar } from '@/components/search/SearchBar';
import type { ParsedQuery } from '@/lib/parser/schema';
import type { ResultCard } from '@/types/resultCard';

interface SearchResponse {
  query: string;
  source: 'local' | 'gemini' | 'cache';
  parsed: ParsedQuery;
  card: ResultCard;
  savedSearchId: string | null;
}

interface SearchPageClientProps {
  initialQuery: string;
}

const examples = [
  'LeBron James points per game this season',
  'Jokic last 10 games',
  'who leads the NBA in assists',
  'games where Embiid scored 40+ points',
];

export function SearchPageClient({ initialQuery }: SearchPageClientProps) {
  const router = useRouter();
  const [result, setResult] = useState<SearchResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const query = initialQuery.trim();
    if (!query) {
      setResult(null);
      setError(null);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setError(null);

    fetch('/api/search', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ query }),
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error(`Search failed (${response.status})`);
        return (await response.json()) as SearchResponse;
      })
      .then(setResult)
      .catch((err) => {
        if ((err as Error).name !== 'AbortError') {
          setError((err as Error).message);
          setResult(null);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [initialQuery]);

  return (
    <main className="min-h-screen bg-neutral-950">
      <section className="border-b border-neutral-900 bg-neutral-950">
        <div className="mx-auto flex max-w-5xl flex-col gap-5 px-5 py-6 sm:px-6">
          <a href="/" className="w-fit text-xl font-bold tracking-normal text-neutral-100">
            Just<span className="text-league-accent">Stats</span>
          </a>
          <SearchBar
            initialValue={initialQuery}
            autoFocus={!initialQuery}
            onSearch={(query) => router.push(`/search?q=${encodeURIComponent(query)}`)}
          />
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-5 py-8 sm:px-6">
        {!initialQuery && (
          <div className="grid gap-3 sm:grid-cols-2">
            {examples.map((example) => (
              <button
                key={example}
                type="button"
                onClick={() => router.push(`/search?q=${encodeURIComponent(example)}`)}
                className="rounded-md border border-neutral-800 bg-neutral-950 p-4 text-left text-sm text-neutral-300 transition hover:border-neutral-700 hover:bg-neutral-900"
              >
                {example}
              </button>
            ))}
          </div>
        )}

        {loading && (
          <div className="h-44 animate-pulse rounded-md border border-neutral-800 bg-neutral-900" />
        )}

        {error && (
          <section className="rounded-md border border-red-950 bg-red-950/30 p-5">
            <p className="text-sm font-medium text-red-100">{error}</p>
          </section>
        )}

        {!loading && result && (
          <div className="space-y-4">
            <ResultCardRenderer card={result.card} />
            <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-600">
              <span>source: {result.source}</span>
              <span>intent: {result.parsed.intent}</span>
              {result.savedSearchId && <span>saved</span>}
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
