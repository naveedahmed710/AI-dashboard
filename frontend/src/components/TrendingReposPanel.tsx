import { useEffect, useState, useCallback } from 'react';
import { Star, GitFork, ExternalLink, RefreshCw, GitBranch } from 'lucide-react';
import { fetchTrendingRepos } from '../api/client';
import type { TrendingRepo } from '../types';

const LANGUAGE_COLORS: Record<string, string> = {
  Python: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  TypeScript: 'bg-sky-500/20 text-sky-300 border-sky-500/30',
  JavaScript: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
  Rust: 'bg-orange-500/20 text-orange-300 border-orange-500/30',
  Go: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
  C: 'bg-zinc-500/20 text-zinc-300 border-zinc-500/30',
  'C++': 'bg-pink-500/20 text-pink-300 border-pink-500/30',
  Julia: 'bg-violet-500/20 text-violet-300 border-violet-500/30',
  Jupyter: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
};

function formatStars(n: number | null): string {
  if (n === null) return '?';
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

function parseTopics(raw: string | null): string[] {
  if (!raw) return [];
  try {
    return JSON.parse(raw) as string[];
  } catch {
    return [];
  }
}

export default function TrendingReposPanel() {
  const [repos, setRepos] = useState<TrendingRepo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchTrendingRepos(30, signal);
      setRepos(data);
    } catch (err) {
      if (signal?.aborted) return;
      setError('Failed to load trending repos.');
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadData(controller.signal);
    const interval = setInterval(() => loadData(), 6 * 60 * 60 * 1000);
    return () => {
      controller.abort();
      clearInterval(interval);
    };
  }, [loadData]);

  if (error) {
    return (
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-8 text-center">
        <GitBranch className="w-12 h-12 text-zinc-600 mx-auto mb-3" />
        <p className="text-zinc-400 mb-4">{error}</p>
        <button
          onClick={() => loadData()}
          className="inline-flex items-center gap-2 px-4 py-2 bg-violet-600 hover:bg-violet-500 rounded-lg text-sm font-medium transition-colors"
        >
          <RefreshCw className="w-4 h-4" /> Retry
        </button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {Array.from({ length: 9 }).map((_, i) => (
          <div key={i} className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 animate-pulse">
            <div className="h-4 bg-zinc-800 rounded w-2/3 mb-2" />
            <div className="h-3 bg-zinc-800 rounded w-full mb-3" />
            <div className="h-3 bg-zinc-800 rounded w-1/2" />
          </div>
        ))}
      </div>
    );
  }

  if (repos.length === 0) {
    return (
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-8 text-center">
        <GitBranch className="w-12 h-12 text-zinc-600 mx-auto mb-3" />
        <p className="text-zinc-400">No trending repos yet. Data will appear after the first fetch.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
      {repos.map((repo, idx) => {
        const langStyle = LANGUAGE_COLORS[repo.language || ''] || 'bg-zinc-500/20 text-zinc-300 border-zinc-500/30';
        const topics = parseTopics(repo.topics).slice(0, 3);
        return (
          <a
            key={repo.id}
            href={repo.url || '#'}
            target="_blank"
            rel="noopener noreferrer"
            className="group bg-zinc-900 border border-zinc-800 rounded-xl p-4 hover:border-zinc-700 hover:bg-zinc-900/80 transition-all flex flex-col gap-2.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-xs font-mono text-zinc-600 flex-shrink-0 w-5 text-right">{idx + 1}</span>
                <div className="min-w-0">
                  <p className="text-xs text-zinc-500 truncate">{repo.owner}</p>
                  <h3 className="text-sm font-semibold text-zinc-100 group-hover:text-violet-300 transition-colors truncate">
                    {repo.name}
                  </h3>
                </div>
              </div>
              <ExternalLink className="w-3.5 h-3.5 text-zinc-600 group-hover:text-violet-400 flex-shrink-0 mt-1 transition-colors" />
            </div>

            {repo.description && (
              <p className="text-xs text-zinc-500 line-clamp-2 leading-relaxed">
                {repo.description}
              </p>
            )}

            <div className="flex items-center gap-3 flex-wrap mt-auto">
              <span className="flex items-center gap-1 text-xs text-zinc-400">
                <Star className="w-3.5 h-3.5 text-yellow-400" />
                {formatStars(repo.stars)}
              </span>
              <span className="flex items-center gap-1 text-xs text-zinc-500">
                <GitFork className="w-3.5 h-3.5" />
                {formatStars(repo.forks)}
              </span>
              {repo.language && (
                <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium border ${langStyle}`}>
                  {repo.language}
                </span>
              )}
              {topics.map((t) => (
                <span key={t} className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] text-zinc-500 border border-zinc-700/50 bg-zinc-800/50">
                  {t}
                </span>
              ))}
            </div>
          </a>
        );
      })}
    </div>
  );
}
