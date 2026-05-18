'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AutocompleteDropdown,
  type AutocompleteSuggestion,
} from '@/components/search/AutocompleteDropdown';

interface SearchBarProps {
  initialValue?: string;
  autoFocus?: boolean;
  onSearch?: (query: string) => void;
}

export function SearchBar({ initialValue = '', autoFocus, onSearch }: SearchBarProps) {
  const router = useRouter();
  const [query, setQuery] = useState(initialValue);
  const [suggestions, setSuggestions] = useState<AutocompleteSuggestion[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [focused, setFocused] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    setQuery(initialValue);
  }, [initialValue]);

  useEffect(() => {
    const q = query.trim();
    abortRef.current?.abort();
    setActiveIndex(-1);

    if (q.length < 2 || !focused) {
      setSuggestions([]);
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(`/api/autocomplete?q=${encodeURIComponent(q)}`, {
          signal: controller.signal,
        });
        if (!response.ok) return;
        const data = (await response.json()) as { suggestions?: AutocompleteSuggestion[] };
        setSuggestions(data.suggestions ?? []);
      } catch (error) {
        if ((error as Error).name !== 'AbortError') {
          setSuggestions([]);
        }
      }
    }, 200);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [focused, query]);

  const canSubmit = useMemo(() => query.trim().length > 0, [query]);

  function submit(nextQuery = query) {
    const q = nextQuery.trim();
    if (!q) return;
    setSuggestions([]);
    if (onSearch) {
      onSearch(q);
    } else {
      router.push(`/search?q=${encodeURIComponent(q)}`);
    }
  }

  function selectSuggestion(suggestion: AutocompleteSuggestion) {
    const path =
      suggestion.type === 'player'
        ? `/player/${suggestion.league}/${suggestion.slug}`
        : `/team/${suggestion.league}/${suggestion.slug}`;
    router.push(path);
  }

  return (
    <form
      className="relative w-full"
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        if (activeIndex >= 0 && suggestions[activeIndex]) {
          selectSuggestion(suggestions[activeIndex]);
          return;
        }
        submit();
      }}
    >
      <div className="flex h-14 items-center rounded-md border border-neutral-700 bg-neutral-950 shadow-lg shadow-black/20 focus-within:border-league-accent">
        <input
          value={query}
          autoFocus={autoFocus}
          onFocus={() => setFocused(true)}
          onBlur={() => window.setTimeout(() => setFocused(false), 120)}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown') {
              event.preventDefault();
              setActiveIndex((current) =>
                suggestions.length === 0 ? -1 : Math.min(current + 1, suggestions.length - 1),
              );
            }
            if (event.key === 'ArrowUp') {
              event.preventDefault();
              setActiveIndex((current) => Math.max(current - 1, -1));
            }
            if (event.key === 'Escape') {
              setSuggestions([]);
              setActiveIndex(-1);
            }
          }}
          placeholder="LeBron points per game this season"
          className="h-full min-w-0 flex-1 bg-transparent px-4 text-base text-neutral-100 outline-none placeholder:text-neutral-500"
          aria-label="Search NBA stats"
        />
        <button
          type="submit"
          disabled={!canSubmit}
          className="mr-2 h-10 rounded bg-league-accent px-4 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-neutral-800 disabled:text-neutral-500"
        >
          Search
        </button>
      </div>

      {focused && (
        <AutocompleteDropdown
          suggestions={suggestions}
          activeIndex={activeIndex}
          onSelect={selectSuggestion}
        />
      )}
    </form>
  );
}
