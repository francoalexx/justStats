import { SearchBar } from '@/components/search/SearchBar';

export default function HomePage() {
  return (
    <main className="min-h-screen bg-neutral-950">
      <section className="mx-auto flex min-h-screen max-w-5xl flex-col justify-center px-5 py-10 sm:px-6">
        <div className="max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-normal text-league-accent">
            NBA stats search
          </p>
          <h1 className="mt-3 text-5xl font-bold tracking-normal text-neutral-50 sm:text-6xl">
            Just<span className="text-league-accent">Stats</span>
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-neutral-400">
            Free natural-language NBA research with stat cards, game logs, leaders, and threshold
            splits.
          </p>
        </div>

        <div className="mt-8 max-w-3xl">
          <SearchBar autoFocus />
        </div>

        <div className="mt-5 flex flex-wrap gap-2 text-sm">
          {[
            'LeBron James points per game this season',
            'Jokic last 10 games',
            'games where Embiid scored 40+ points',
          ].map((query) => (
            <a
              key={query}
              href={`/search?q=${encodeURIComponent(query)}`}
              className="rounded border border-neutral-800 bg-neutral-950 px-3 py-2 text-neutral-300 transition hover:border-neutral-700 hover:bg-neutral-900"
            >
              {query}
            </a>
          ))}
        </div>
      </section>
    </main>
  );
}
