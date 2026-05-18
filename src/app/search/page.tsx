import { SearchPageClient } from '@/components/search/SearchPageClient';

interface SearchPageProps {
  searchParams: { q?: string };
}

export default function SearchPage({ searchParams }: SearchPageProps) {
  return <SearchPageClient initialQuery={searchParams.q ?? ''} />;
}
