'use client';

export interface AutocompleteSuggestion {
  type: 'player' | 'team';
  label: string;
  slug: string;
  league: string;
  imageUrl: string | null;
  detail: string | null;
}

interface AutocompleteDropdownProps {
  suggestions: AutocompleteSuggestion[];
  activeIndex: number;
  onSelect: (suggestion: AutocompleteSuggestion) => void;
}

export function AutocompleteDropdown({
  suggestions,
  activeIndex,
  onSelect,
}: AutocompleteDropdownProps) {
  if (suggestions.length === 0) return null;

  return (
    <div className="absolute left-0 right-0 top-full z-20 mt-2 overflow-hidden rounded-md border border-neutral-800 bg-neutral-950 shadow-2xl shadow-black/40">
      <ul className="max-h-80 overflow-auto py-1">
        {suggestions.map((suggestion, index) => (
          <li key={`${suggestion.type}:${suggestion.slug}`}>
            <button
              type="button"
              onMouseDown={(event) => {
                event.preventDefault();
                onSelect(suggestion);
              }}
              className={`flex h-14 w-full items-center gap-3 px-3 text-left transition ${
                index === activeIndex ? 'bg-neutral-800' : 'hover:bg-neutral-900'
              }`}
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded border border-neutral-800 bg-neutral-900 text-xs font-semibold text-neutral-400">
                {suggestion.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={suggestion.imageUrl} alt="" className="h-full w-full object-contain" />
                ) : (
                  (suggestion.detail ?? suggestion.label.slice(0, 2).toUpperCase())
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-neutral-100">
                  {suggestion.label}
                </span>
                <span className="block truncate text-xs uppercase tracking-normal text-neutral-500">
                  {suggestion.type} {suggestion.detail ? `/ ${suggestion.detail}` : ''}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
