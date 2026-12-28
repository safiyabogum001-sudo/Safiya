import { useEffect, useState } from 'react';
import { BookOpen, ExternalLink, Loader2, Search } from 'lucide-react';
import { buildDirectSearchLinks } from '../utils/browser';
import { SiteLogo } from './SiteLogo';

interface WikiSearchItem {
  pageid: number;
  title: string;
  snippet: string;
}

interface SearchResultsViewProps {
  query: string;
  onOpenArticle: (url: string, title: string) => void;
  onBackHome: () => void;
}

function stripHtmlTags(raw: string): string {
  return raw
    .replace(/<[^>]*>/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&#039;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

export function SearchResultsView({
  query,
  onOpenArticle,
  onBackHome,
}: SearchResultsViewProps) {
  const [results, setResults] = useState<WikiSearchItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const links = buildDirectSearchLinks(query);

  useEffect(() => {
    const clean = query.trim();
    if (!clean) return;
    let active = true;
    const controller = new AbortController();

    setLoading(true);
    setError(null);

    const apiUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&format=json&origin=*&srlimit=10&srsearch=${encodeURIComponent(
      clean
    )}`;

    fetch(apiUrl, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error('Search failed');
        const json = (await res.json()) as {
          query?: { search?: WikiSearchItem[] };
        };
        if (!active) return;
        setResults(json.query?.search || []);
      })
      .catch((err) => {
        if (!active || (err instanceof Error && err.name === 'AbortError')) return;
        setError('Live preview search is unavailable offline — use quick search buttons above.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [query]);

  const engines = [
    { label: 'Google', url: links.google },
    { label: 'Brave', url: links.brave },
    { label: 'YouTube', url: links.youtube },
    { label: 'DuckDuckGo', url: links.duckduckgo },
  ];

  return (
    <section aria-label="In-app search results" className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h1 className="font-display flex items-center gap-2 text-xl font-bold text-[#06223b] sm:text-2xl dark:text-[#eaf6ff]">
            <Search className="h-5 w-5 shrink-0 text-[#082947] dark:text-[#55b9f3]" aria-hidden="true" />
            <span className="truncate">Results for &ldquo;{query}&rdquo;</span>
          </h1>
          <p className="mt-0.5 text-xs font-medium text-[#0c3b61] dark:text-[#9bc4e2]">
            Open full web results on Google/Brave or read instant articles right inside Alosh Web
          </p>
        </div>
        <button
          type="button"
          onClick={onBackHome}
          className="btn-3d btn-3d-surface min-h-[36px] shrink-0 cursor-pointer rounded-xl px-3.5 text-xs font-bold"
        >
          Home
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {engines.map((engine) => (
          <a
            key={engine.label}
            href={engine.url}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="btn-3d btn-3d-surface flex min-h-[44px] items-center justify-between gap-2 rounded-xl px-3 text-xs font-bold"
          >
            <span className="flex items-center gap-2 truncate">
              <SiteLogo url={engine.url} label={engine.label} size="sm" />
              <span className="truncate">{engine.label}</span>
            </span>
            <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-75" aria-hidden="true" />
          </a>
        ))}
      </div>

      <div className="border-t border-[#06223b]/15 pt-4 dark:border-[#eaf6ff]/12">
        <div className="mb-3 flex items-center gap-2 text-xs font-bold text-[#06223b] dark:text-[#eaf6ff]">
          <BookOpen className="h-4 w-4 text-[#082947] dark:text-[#55b9f3]" aria-hidden="true" />
          <span>Read Directly Inside Alosh Web</span>
        </div>

        {loading ? (
          <div className="flex items-center gap-2 py-8 text-xs font-semibold text-[#0c3b61] dark:text-[#9bc4e2]">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>Searching live articles...</span>
          </div>
        ) : error ? (
          <p className="py-4 text-xs font-semibold text-[#0c3b61] dark:text-[#9bc4e2]">
            {error}
          </p>
        ) : results.length === 0 ? (
          <p className="py-4 text-xs font-semibold text-[#0c3b61] dark:text-[#9bc4e2]">
            No instant articles found — tap Google, Brave, or YouTube above to search the full web.
          </p>
        ) : (
          <ul className="divide-y divide-[#06223b]/15 border-t border-b border-[#06223b]/15 dark:divide-[#eaf6ff]/12 dark:border-[#eaf6ff]/12">
            {results.map((item) => {
              const articleUrl = `https://en.m.wikipedia.org/wiki/${encodeURIComponent(
                item.title.replace(/ /g, '_')
              )}`;
              return (
                <li key={item.pageid} className="py-3">
                  <button
                    type="button"
                    onClick={() => onOpenArticle(articleUrl, item.title)}
                    className="block w-full cursor-pointer text-left"
                  >
                    <div className="text-sm font-bold text-[#06223b] hover:underline dark:text-[#eaf6ff]">
                      {item.title}
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed font-medium text-[#0c3b61] dark:text-[#9bc4e2]">
                      {stripHtmlTags(item.snippet)}...
                    </p>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
