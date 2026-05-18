import { ThresholdTool } from '@/components/tools/ThresholdTool';

interface ThresholdPageProps {
  searchParams: {
    player?: string;
  };
}

export default function ThresholdPage({ searchParams }: ThresholdPageProps) {
  return (
    <main className="min-h-screen bg-neutral-950">
      <div className="mx-auto max-w-5xl px-5 py-6 sm:px-6">
        <a href="/" className="text-xl font-bold tracking-normal text-neutral-100">
          Just<span className="text-league-accent">Stats</span>
        </a>
        <div className="mt-6">
          <ThresholdTool initialPlayer={searchParams.player ?? ''} />
        </div>
      </div>
    </main>
  );
}
